import {
  addDuration,
  consultationSchema,
  hospitalDate,
  namedItemSchema,
  queueSchema,
} from '@eye-emr/shared';
import type { Consultation } from '@eye-emr/shared';
import { startVisit } from './journey';
import type { StartedVisit } from './journey';
import { createTestApp } from './test-app';
import type { TestApp } from './test-app';

type Agent = Awaited<ReturnType<TestApp['signIn']>>;

const DOSE = { dose: '1 drop', frequency: 'QID', days: 7 };

describe('doctor consultation', () => {
  let app: TestApp;
  let doctor: Agent;
  let optometrist: Agent;
  let visit: StartedVisit;

  beforeAll(async () => {
    app = await createTestApp();
    visit = await startVisit(app);
    doctor = await app.signIn('arjun');
    optometrist = await app.signIn('optometrist');
  });

  afterAll(async () => {
    await app.close();
  });

  const url = (path: string) => `/api/visits/${visit.visitId}/${path}`;
  const read = async (): Promise<Consultation> =>
    consultationSchema.parse((await doctor.get(url('consultation')).expect(200)).body);
  const findId = async (list: string, q: string): Promise<string> => {
    const response = await doctor.get(`/api/masters/${list}`).query({ q }).expect(200);
    const [item] = namedItemSchema.array().parse(response.body);
    return item?.id ?? '';
  };
  const addAllergy = async (salt: string) => {
    const saltId = await findId('salts', salt);
    await optometrist
      .post(`/api/patients/${visit.patientId}/allergies`)
      .send({ saltId })
      .expect(204);
  };

  it('finds a diagnosis by ICD code, needs an eye and keeps one primary', async () => {
    const myopia = await findId('diagnoses', 'H52.1');
    const cataract = await findId('diagnoses', 'senile');
    await doctor.post(url('diagnoses')).send({ diagnosisId: myopia }).expect(422);
    await doctor.post(url('diagnoses')).send({ diagnosisId: myopia, eye: 'BE' }).expect(204);
    await doctor.post(url('diagnoses')).send({ diagnosisId: cataract, eye: 'LE' }).expect(204);
    const [first, second] = (await read()).diagnoses;
    expect([first?.isPrimary, second?.isPrimary]).toEqual([true, false]);
    await doctor.delete(url(`diagnoses/${first?.id ?? ''}`)).expect(204);
    expect((await read()).diagnoses).toMatchObject([{ eye: 'LE', isPrimary: true }]);
  });

  it('cannot sign before the optometrist sends the patient', async () => {
    await doctor.post(url('sign')).expect(409);
    await optometrist.post(url('send-to-doctor')).expect(204);
  });

  it('blocks signing on an allergy clash until an override, and again on a newer allergy', async () => {
    await addAllergy('moxifloxacin');
    const medicineId = await findId('medicines', 'moxifloxacin + dex');
    await doctor
      .post(url('medicines'))
      .send({ medicineId, eye: 'RE', ...DOSE })
      .expect(204);
    const [clash] = (await read()).medicines;
    expect(clash).toMatchObject({ clashingSalts: ['Moxifloxacin'], isBlocking: true });
    await doctor.post(url('sign')).expect(409);

    const override = url(`medicines/${clash?.id ?? ''}/allergy-override`);
    await doctor.put(override).send({ reason: ' ' }).expect(422);
    await doctor.put(override).send({ reason: 'Mild reaction, benefit is higher' }).expect(204);
    expect((await read()).medicines[0]?.isBlocking).toBe(false);

    await addAllergy('dexamethasone');
    expect((await read()).medicines[0]?.isBlocking).toBe(true);
    await doctor.post(url('sign')).expect(409);
  });

  it('replaces the clashing medicine in one step', async () => {
    const [clash] = (await read()).medicines;
    const medicineId = await findId('medicines', 'ciprofloxacin');
    await doctor
      .post(url('medicines'))
      .send({ medicineId, eye: 'RE', ...DOSE, replacesId: clash?.id })
      .expect(204);
    expect((await read()).medicines).toMatchObject([
      { name: 'Ciprofloxacin 0.3% eye drops', isBlocking: false },
    ]);
  });

  it('orders only investigations and advises only packages', async () => {
    const oct = await findId('services', 'oct');
    const mics = await findId('services', 'mics');
    const advice = { eye: 'LE', priority: 'ROUTINE' };
    await doctor.post(url('orders')).send({ serviceId: mics, eye: 'LE' }).expect(422);
    await doctor.post(url('orders')).send({ serviceId: oct, eye: 'BE' }).expect(204);
    await doctor.post(url('orders')).send({ serviceId: oct, eye: 'BE' }).expect(409);
    await doctor
      .put(url('surgery-advice'))
      .send({ ...advice, packageServiceId: oct })
      .expect(422);
    await doctor
      .put(url('surgery-advice'))
      .send({ ...advice, packageServiceId: mics })
      .expect(204);
    expect((await read()).surgeryAdvice).toMatchObject({
      packageName: 'MICS Cataract with IOL',
      advisedBy: 'Dr. Arjun Rao',
    });
  });

  it('starts the review at one week and works out the new date', async () => {
    const today = hospitalDate(new Date());
    expect((await read()).review.date).toBe(addDuration(today, { value: 1, unit: 'W' }));
    await doctor.put(url('review')).send({ value: 1, unit: 'M' }).expect(204);
    expect((await read()).review.date).toBe(addDuration(today, { value: 1, unit: 'M' }));
  });

  it('signs once, sends the patient to the counselor and locks every write', async () => {
    await optometrist.post(url('sign')).expect(403);
    const results = await Promise.all([doctor.post(url('sign')), doctor.post(url('sign'))]);
    expect(results.map((result) => result.status).toSorted((a, b) => a - b)).toEqual([204, 409]);
    const queue = queueSchema.parse((await doctor.get('/api/queue')).body);
    expect(queue.entries).toMatchObject([{ stage: 'COUNSELOR' }]);
    const consultation = await read();
    expect(consultation.signature?.signedBy).toBe('Dr. Arjun Rao');

    const medicineId = await findId('medicines', 'timolol');
    const medicine = consultation.medicines[0]?.id ?? '';
    await doctor
      .post(url('medicines'))
      .send({ medicineId, eye: 'RE', ...DOSE })
      .expect(409);
    await doctor.delete(url(`medicines/${medicine}`)).expect(409);
    await doctor.put(url('review')).send({ value: 2, unit: 'W' }).expect(409);
    await doctor.delete(url('surgery-advice')).expect(409);
  });

  it('sends a patient without surgery advice to billing', async () => {
    visit = await startVisit(app, 'Bina');
    await optometrist.post(url('send-to-doctor')).expect(204);
    await doctor.post(url('sign')).expect(204);
    const queue = queueSchema.parse((await doctor.get('/api/queue')).body);
    const entry = queue.entries.find((candidate) => candidate.visitId === visit.visitId);
    expect(entry?.stage).toBe('BILLING');
  });
});
