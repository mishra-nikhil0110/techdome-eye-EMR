import {
  clinicalItemSchema,
  hospitalDate,
  namedItemSchema,
  queueSchema,
  startDateOf,
  workupSchema,
} from '@eye-emr/shared';
import { eq } from 'drizzle-orm';
import { users, visits } from '../../src/database/schema';
import { startVisit } from './journey';
import type { StartedVisit } from './journey';
import { createTestApp } from './test-app';
import type { TestApp } from './test-app';

const EMPTY_EYE = {
  sph: null,
  cyl: null,
  axis: null,
  add: null,
  nearSph: null,
  nearCyl: null,
  nearAxis: null,
};

describe('optometrist workup', () => {
  let app: TestApp;
  let optometrist: Awaited<ReturnType<TestApp['signIn']>>;
  let visit: StartedVisit;

  beforeAll(async () => {
    app = await createTestApp();
    visit = await startVisit(app);
    optometrist = await app.signIn('optometrist');
  });

  afterAll(async () => {
    await app.close();
  });

  const url = (path: string) => `/api/visits/${visit.visitId}/${path}`;
  const readWorkup = async () =>
    workupSchema.parse((await optometrist.get(url('workup')).expect(200)).body);
  const searchComplaints = async (query: string) => {
    const response = await optometrist.get('/api/masters/complaints').query({ q: query });
    return { items: clinicalItemSchema.array().parse(response.body), headers: response.headers };
  };

  it('ranks complaints and serves the second search from the cache', async () => {
    const first = await searchComplaints('vision');
    expect(first.items.map((item) => item.name)).toEqual([
      'Vision fluctuation',
      'Blurry vision for distance',
      'Blurry vision for near',
      'Diminished vision',
    ]);
    expect((await searchComplaints('red')).headers['x-cache']).toBe('HIT');
  });

  it('adds a complaint once and works out its start date', async () => {
    const [complaint] = (await searchComplaints('blurry vision for distance')).items;
    const body = {
      complaintId: complaint?.id,
      site: 'RE',
      duration: { value: 6, unit: 'M' },
    };
    await optometrist
      .post(url('complaints'))
      .send({ ...body, site: undefined })
      .expect(422);
    await optometrist.post(url('complaints')).send(body).expect(204);
    await optometrist.post(url('complaints')).send(body).expect(409);
    const { complaints } = await readWorkup();
    const startDate = startDateOf(hospitalDate(new Date()), { value: 6, unit: 'M' });
    expect(complaints).toMatchObject([{ name: 'Blurry vision for distance', startDate }]);
  });

  it('takes no eye for a headache', async () => {
    const [headache] = (await searchComplaints('headache')).items;
    const body = { complaintId: headache?.id, duration: { value: 2, unit: 'W' } };
    await optometrist
      .post(url('complaints'))
      .send({ ...body, site: 'BE' })
      .expect(422);
    await optometrist.post(url('complaints')).send(body).expect(204);
  });

  it('keeps allergies on the patient and clears "no known allergies"', async () => {
    const patientUrl = `/api/patients/${visit.patientId}`;
    await optometrist.put(`${patientUrl}/no-known-allergies`).send({ value: true }).expect(204);
    const response = await optometrist.get('/api/masters/salts').query({ q: 'moxi' });
    const [salt] = namedItemSchema.array().parse(response.body);
    await optometrist.post(`${patientUrl}/allergies`).send({ saltId: salt?.id }).expect(204);
    await optometrist.post(`${patientUrl}/allergies`).send({ saltId: salt?.id }).expect(409);
    await optometrist.put(`${patientUrl}/no-known-allergies`).send({ value: true }).expect(409);
    const workup = await readWorkup();
    expect(workup.noKnownDrugAllergies).toBe(false);
    expect(workup.allergies.map((allergy) => allergy.name)).toEqual(['Moxifloxacin']);
  });

  it('saves an out-of-range lens and rejects a stale edit', async () => {
    const rx = { re: { ...EMPTY_EYE, sph: 35 }, le: EMPTY_EYE, version: 0 };
    await optometrist.put(url('glass-rx')).send(rx).expect(200, { version: 1 });
    await optometrist.put(url('glass-rx')).send(rx).expect(409);
    await optometrist
      .put(url('glass-rx'))
      .send({ ...rx, version: 1 })
      .expect(200, { version: 2 });
    const offStep = { ...rx, re: { ...EMPTY_EYE, sph: -0.7 }, version: 2 };
    await optometrist.put(url('glass-rx')).send(offStep).expect(422);
    expect((await readWorkup()).glassRx?.re.sph).toBe(35);
  });

  it('saves each vision row on its own version', async () => {
    const row = { kind: 'BCVA', distanceRe: '6/6', distanceLe: '6/9', nearRe: 'N6', nearLe: null };
    await optometrist
      .put(url('vision'))
      .send({ ...row, version: 0 })
      .expect(200);
    await optometrist
      .put(url('vision'))
      .send({ ...row, version: 0 })
      .expect(409);
  });

  it('corrects the pressure for corneal thickness', async () => {
    const reading = { time: '09:30', method: 'NCT', re: 18, le: 22, cctRe: 585, cctLe: 505 };
    await optometrist.post(url('iop')).send(reading).expect(204);
    expect((await readWorkup()).iop).toMatchObject([{ correctedRe: 16, correctedLe: 24 }]);
  });

  it('sends the patient to the doctor and stays editable until signing', async () => {
    await optometrist.post(url('send-to-doctor')).expect(204);
    await optometrist.post(url('send-to-doctor')).expect(204);
    const queue = queueSchema.parse((await optometrist.get('/api/queue')).body);
    expect(queue.entries).toMatchObject([{ stage: 'DOCTOR' }]);
    const reading = { time: '10:00', method: 'GAT', re: 17, le: null, cctRe: null, cctLe: null };
    await optometrist.post(url('iop')).send(reading).expect(204);

    const [doctor] = await app.database.db.select().from(users).where(eq(users.username, 'arjun'));
    await app.database.db
      .update(visits)
      .set({ stage: 'BILLING', signedAt: new Date(), signedBy: doctor?.id ?? null })
      .where(eq(visits.id, visit.visitId));
    await optometrist.post(url('iop')).send(reading).expect(409);
  });

  it('lets billing read but not change the workup', async () => {
    const billing = await app.signIn('billing');
    await billing.get(url('workup')).expect(200);
    await billing.post(url('send-to-doctor')).expect(403);
  });
});
