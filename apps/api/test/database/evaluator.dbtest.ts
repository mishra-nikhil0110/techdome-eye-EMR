import {
  adminServiceSchema,
  billSchema,
  bookingPlanSchema,
  clinicalItemSchema,
  consultationSchema,
  createVisitResultSchema,
  doctorListSchema,
  estimateBooking,
  namedItemSchema,
  pullResultSchema,
  queueSchema,
  receiptSchema,
  registrationResultSchema,
  workupSchema,
} from '@eye-emr/shared';
import type { Bill, QueueStage } from '@eye-emr/shared';
import { startCounselling, startVisit } from './journey';
import { createTestApp } from './test-app';
import type { TestApp } from './test-app';

type Agent = Awaited<ReturnType<TestApp['signIn']>>;

const EMPTY_NEAR = { nearSph: null, nearCyl: null, nearAxis: null };
const DOSE = { dose: '1 drop', frequency: 'QID', days: 7 };

describe('the evaluator script, steps 1 to 30', () => {
  let app: TestApp;
  let desk: Agent;
  let optometrist: Agent;
  let doctor: Agent;
  let counselor: Agent;
  let billing: Agent;
  let admin: Agent;
  let patientId = '';
  let visitId = '';
  let doctorId = '';
  let firstBill: Bill;

  beforeAll(async () => {
    app = await createTestApp(() => new Date('2027-01-25T05:00:00Z'));
    desk = await app.signIn('frontoffice');
    optometrist = await app.signIn('optometrist');
    doctor = await app.signIn('arjun');
    counselor = await app.signIn('counselor');
    billing = await app.signIn('billing');
    admin = await app.signIn('admin');
  });

  afterAll(async () => {
    await app.close();
  });

  const url = (path: string) => `/api/visits/${visitId}/${path}`;
  const search = async (list: string, q: string) =>
    namedItemSchema
      .array()
      .parse((await doctor.get(`/api/masters/${list}`).query({ q }).expect(200)).body);
  const findId = async (list: string, q: string) => (await search(list, q))[0]?.id ?? '';
  const expectStage = async (stage: QueueStage) => {
    const queue = queueSchema.parse((await desk.get('/api/queue')).body);
    expect(queue.entries.find((entry) => entry.visitId === visitId)?.stage).toBe(stage);
  };
  const newBill = async (id = visitId) =>
    billSchema.parse((await billing.post('/api/bills').send({ visitId: id }).expect(201)).body);
  const edit = async (bill: Bill, change: object) => {
    const { bedCategory, autoAdjustAdvance, version } = bill;
    const lines = bill.lines.map(({ serviceId, quantity, discountBps }) => ({
      serviceId,
      quantity,
      discountBps,
    }));
    const body = { bedCategory, autoAdjustAdvance, version, lines, payments: [], ...change };
    return billSchema.parse(
      (await billing.put(`/api/bills/${bill.id}`).send(body).expect(200)).body,
    );
  };
  const pull = async (bill: Bill, source: string) =>
    pullResultSchema.parse(
      (await billing.post(`/api/bills/${bill.id}/${source}`).expect(200)).body,
    );
  const save = (bill: Bill) => billing.post(`/api/bills/${bill.id}/save`);
  const consultationLine = async () => ({
    serviceId: await findId('services', 'consultation'),
    quantity: 1,
    discountBps: 0,
  });

  it('1 and 2: registers Ajay and returns the same visit twice', async () => {
    const response = await desk.post('/api/patients').send({
      firstName: 'Ajay',
      lastName: 'Kumar',
      gender: 'MALE',
      dateOfBirth: '1968-03-14',
      mobile: '9000000001',
    });
    const result = registrationResultSchema.parse(response.body);
    if (result.status !== 'REGISTERED') {
      throw new Error('Ajay was not registered');
    }
    patientId = result.patient.id;
    expect(result.patient).toMatchObject({ ageYears: 58, uhid: expect.any(String) as string });
    const doctors = doctorListSchema.parse((await desk.get('/api/doctors')).body);
    doctorId = doctors.find((item) => item.displayName === 'Dr. Arjun Rao')?.id ?? '';
    const start = async () =>
      createVisitResultSchema.parse(
        (await desk.post('/api/visits').send({ patientId, doctorId })).body,
      ).visit.id;
    visitId = await start();
    expect(await start()).toBe(visitId);
    await expectStage('OPTOM');
  });

  it('3 to 5: ranks complaints, dates them, blocks duplicates and records the allergy', async () => {
    expect((await search('complaints', 'vision')).map((item) => item.name)).toEqual([
      'Vision fluctuation',
      'Blurry vision for distance',
      'Blurry vision for near',
      'Diminished vision',
    ]);
    const complaintId = await findId('complaints', 'blurry vision for distance');
    const blurry = { complaintId, site: 'RE', duration: { value: 6, unit: 'M' } };
    await optometrist.post(url('complaints')).send(blurry).expect(204);
    await optometrist.post(url('complaints')).send(blurry).expect(409);
    const headache = {
      complaintId: await findId('complaints', 'headache'),
      duration: { value: 2, unit: 'W' },
    };
    await optometrist.post(url('complaints')).send(headache).expect(204);
    const saltId = await findId('salts', 'moxifloxacin');
    await optometrist.post(`/api/patients/${patientId}/allergies`).send({ saltId }).expect(204);
    const workup = workupSchema.parse((await optometrist.get(url('workup'))).body);
    expect(workup.complaints.map((item) => item.startDate)).toContain('2026-07-25');
    expect(workup.allergies.map((item) => item.name)).toEqual(['Moxifloxacin']);
  });

  it('6 to 8: keeps the glass prescription and pressures, then hands over', async () => {
    const rx = {
      re: { sph: -2, cyl: -0.5, axis: 180, add: 2, ...EMPTY_NEAR },
      le: { sph: 1.5, cyl: -0.75, axis: 90, add: 2, ...EMPTY_NEAR },
    };
    await optometrist
      .put(url('glass-rx'))
      .send({ ...rx, version: 0 })
      .expect(200);
    await optometrist
      .put(url('glass-rx'))
      .send({ ...rx, re: { ...rx.re, sph: 35 }, version: 1 })
      .expect(200);
    const iop = { time: '10:30', method: 'NCT', re: 18, le: 22, cctRe: 585, cctLe: 505 };
    await optometrist.post(url('iop')).send(iop).expect(204);
    await optometrist.post(url('send-to-doctor')).expect(204);
    const workup = workupSchema.parse((await optometrist.get(url('workup'))).body);
    expect(workup.iop).toMatchObject([{ correctedRe: 16, correctedLe: 24 }]);
    expect(workup.glassRx?.re.sph).toBe(35);
    await expectStage('DOCTOR');
  });

  it('9 to 12: needs an eye, blocks the allergy, signs and locks', async () => {
    const diagnosisId = await findId('diagnoses', 'myopia');
    await doctor.post(url('diagnoses')).send({ diagnosisId }).expect(422);
    const eye = 'RE';
    const moxifloxacin = await findId('medicines', 'moxifloxacin 0.5');
    await doctor
      .post(url('medicines'))
      .send({ medicineId: moxifloxacin, eye, ...DOSE })
      .expect(204);
    await doctor.post(url('sign')).expect(409);
    const before = consultationSchema.parse((await doctor.get(url('consultation'))).body);
    const replacesId = before.medicines[0]?.id;
    const medicineId = await findId('medicines', 'ciprofloxacin');
    await doctor
      .post(url('medicines'))
      .send({ medicineId, eye, ...DOSE, replacesId })
      .expect(204);
    const oct = { serviceId: await findId('services', 'oct'), eye: 'BE' };
    await doctor.post(url('orders')).send(oct).expect(204);
    const packageServiceId = await findId('services', 'mics');
    await doctor
      .put(url('surgery-advice'))
      .send({ packageServiceId, eye: 'LE', priority: 'ROUTINE' })
      .expect(204);
    await doctor.put(url('review')).send({ value: 1, unit: 'M' }).expect(204);
    await doctor.post(url('sign')).expect(204);
    await expectStage('COUNSELOR');
    await doctor
      .post(url('medicines'))
      .send({ medicineId: moxifloxacin, eye, ...DOSE })
      .expect(409);
  });

  it('13 to 17: prices the booking, checks it and protects the slot', async () => {
    const plan = bookingPlanSchema.parse((await counselor.get(url('booking'))).body);
    expect(plan.defaults).toMatchObject({ surgeryDate: '2027-01-27', eye: 'LE' });
    const net = (bed: 'GENERAL' | 'PRIVATE', discountBps: number) =>
      estimateBooking([{ ...plan.package, discountBps }], bed).netPaise;
    expect([net('GENERAL', 0), net('PRIVATE', 0), net('PRIVATE', 1_000)]).toEqual([
      3_500_000, 4_800_000, 4_320_000,
    ]);
    const booking = {
      ...plan.defaults,
      theatre: 'OT-1',
      slotStart: '09:30',
      operationType: 'DAY_CARE',
      anaesthesia: 'TOPICAL',
      bedCategory: 'PRIVATE',
      payor: 'SELF',
      discountBps: 1_000,
      services: [],
      version: 0,
    };
    const confirm = (change: object, id = visitId) =>
      counselor.post(`/api/visits/${id}/booking/confirm`).send({ ...booking, ...change });
    await confirm({ discountBps: 1_500 }).expect(422);
    await confirm({ surgeryDate: '2027-01-24' }).expect(422);
    const missing = await confirm({ anaesthesia: null }).expect(422);
    expect(JSON.stringify(missing.body)).toContain('Anaesthesia');
    await confirm({}).expect(204);
    const second = await startCounselling(app, 'Second');
    await confirm({}, second.visitId).expect(409);
    await expectStage('BILLING');
  });

  it('18 to 21: takes an advance and saves the first bill', async () => {
    const advance = { patientId, amountPaise: 1_000_000, payMode: 'CASH' };
    const receipt = await billing.post('/api/receipts').send(advance).expect(201);
    expect(receiptSchema.parse(receipt.body).number).toBe('AR/26-27/0001');
    const change = { lines: [await consultationLine()], autoAdjustAdvance: true };
    const { bill } = await pull(await edit(await newBill(), change), 'investigations');
    expect(bill).toMatchObject({
      number: null,
      netPaise: 300_000,
      adjustedPaise: 300_000,
      payablePaise: 0,
    });
    firstBill = billSchema.parse((await save(bill).expect(200)).body);
    expect(firstBill).toMatchObject({ number: 'OP/26-27/0001', depositedPaise: 700_000 });
    await save(firstBill).expect(409);
  });

  it('22 to 24: bills the package, blocks a mismatch and finishes the visit', async () => {
    const { bill } = await pull(await newBill(), 'package');
    const cash = { payMode: 'CASH', amountPaise: 2_000_000 };
    const pay = (from: Bill, upiPaise: number) =>
      edit(from, {
        autoAdjustAdvance: true,
        payments: [cash, { payMode: 'UPI', amountPaise: upiPaise }],
      });
    const short = await pay(bill, 1_600_000);
    expect(short).toMatchObject({ netPaise: 4_320_000, payablePaise: 3_620_000 });
    await save(short).expect(422);
    const saved = await save(await pay(short, 1_620_000)).expect(200);
    expect(billSchema.parse(saved.body).number).toBe('OP/26-27/0002');
    await expectStage('DONE');
    expect((await pull(await newBill(), 'investigations')).addedCount).toBe(0);
  });

  it('25 to 27: changes a rate, blocks a duplicate code and refreshes the cache', async () => {
    const all = await admin.get('/api/masters/services/all').expect(200);
    const oct = adminServiceSchema
      .array()
      .parse(all.body)
      .find((item) => item.code === 'OCT');
    const { id, isDefault, ...service } = oct ?? {};
    expect(isDefault).toBeDefined();
    const ratesPaise = { ...oct?.ratesPaise, GENERAL: 270_000 };
    await admin
      .put(`/api/masters/services/${id ?? ''}/rates`)
      .send({ ratesPaise, maxDiscountBps: oct?.maxDiscountBps })
      .expect(204);
    const lines = [{ serviceId: id, eye: 'BE', quantity: 1, discountBps: 0 }];
    const draft = await edit(await newBill(), { bedCategory: 'GENERAL', lines });
    expect(draft.netPaise).toBe(270_000);
    const old = billSchema.parse((await billing.get(`/api/bills/${firstBill.id}`)).body);
    expect(old.lines.map((line) => line.netPaise)).toContain(250_000);
    await admin
      .post('/api/masters/services')
      .send({ ...service, code: 'oct', name: 'Another scan' })
      .expect(409);
    const find = (q: string) => optometrist.get('/api/masters/complaints').query({ q });
    await find('red');
    expect((await find('red')).headers['x-cache']).toBe('HIT');
    const photophobia = { name: 'Photophobia', eyeRelated: true, isActive: true };
    await admin.post('/api/masters/complaints').send(photophobia).expect(201);
    const found = clinicalItemSchema.array().parse((await find('photo')).body);
    expect(found.map((item) => item.name)).toEqual(['Photophobia']);
  });

  it('28 and 29: never caches patient data and refuses other roles', async () => {
    const paths = [url('overview'), url('workup'), url('billing'), `/api/bills/${firstBill.id}`];
    for (const path of paths) {
      const response = await billing.get(path).expect(200);
      expect(response.headers['cache-control']).toBe('no-store');
    }
    await optometrist.post('/api/bills').send({ visitId }).expect(403);
  });

  it('30: gives ten parallel saves ten consecutive numbers', async () => {
    const lines = [await consultationLine()];
    const payments = [{ payMode: 'CASH', amountPaise: 50_000 }];
    const drafts: Bill[] = [];
    for (let index = 0; index < 10; index += 1) {
      const visit = await startVisit(app, `Patient${String(index)}`);
      drafts.push(await edit(await newBill(visit.visitId), { lines, payments }));
    }
    const responses = await Promise.all(drafts.map((draft) => save(draft)));
    const numbers = responses
      .map((response) => billSchema.parse(response.body).number)
      .toSorted((a, b) => String(a).localeCompare(String(b)));
    const expected = Array.from(
      { length: 10 },
      (_, index) => `OP/26-27/${String(index + 3).padStart(4, '0')}`,
    );
    expect(numbers).toEqual(expected);
  });
});
