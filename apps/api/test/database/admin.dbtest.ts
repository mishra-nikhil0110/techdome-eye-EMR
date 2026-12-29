import {
  adminComplaintSchema,
  adminServiceSchema,
  billSchema,
  clinicalItemSchema,
  namedItemSchema,
  overviewSchema,
  serviceItemSchema,
} from '@eye-emr/shared';
import type { AdminService } from '@eye-emr/shared';
import { startCounselling, startVisit } from './journey';
import { createTestApp } from './test-app';
import type { TestApp } from './test-app';

type Agent = Awaited<ReturnType<TestApp['signIn']>>;

describe('admin masters', () => {
  let app: TestApp;
  let admin: Agent;
  let billing: Agent;

  beforeAll(async () => {
    app = await createTestApp();
    admin = await app.signIn('admin');
    billing = await app.signIn('billing');
  });

  afterAll(async () => {
    await app.close();
  });

  const findService = async (name: string): Promise<AdminService> => {
    const response = await admin.get('/api/masters/services/all').expect(200);
    const service = adminServiceSchema
      .array()
      .parse(response.body)
      .find((item) => item.name === name);
    if (!service) {
      throw new Error(`${name} is not seeded`);
    }
    return service;
  };
  const toInput = ({ id: _id, isDefault: _isDefault, ...service }: AdminService) => service;
  const search = (list: string, q: string) => admin.get(`/api/masters/${list}`).query({ q });

  it('uses a new rate on the next bill and keeps it off saved bills', async () => {
    const oct = await findService('OCT Retina');
    const { visitId } = await startVisit(app, 'Asha');
    const billOct = async () => {
      const draft = billSchema.parse((await billing.post('/api/bills').send({ visitId })).body);
      const response = await billing
        .put(`/api/bills/${draft.id}`)
        .send({
          bedCategory: 'GENERAL',
          autoAdjustAdvance: false,
          lines: [{ serviceId: oct.id, eye: 'BE', quantity: 1, discountBps: 0 }],
          payments: [{ payMode: 'CASH', amountPaise: 250_000 }],
          version: draft.version,
        })
        .expect(200);
      return billSchema.parse(response.body);
    };
    const saved = await billOct();
    await billing.post(`/api/bills/${saved.id}/save`).expect(200);
    const ratesPaise = { ...oct.ratesPaise, GENERAL: 270_000 };
    await admin
      .put(`/api/masters/services/${oct.id}/rates`)
      .send({ ratesPaise, maxDiscountBps: oct.maxDiscountBps })
      .expect(204);
    expect((await billOct()).netPaise).toBe(270_000);
    const old = billSchema.parse((await billing.get(`/api/bills/${saved.id}`)).body);
    expect(old.netPaise).toBe(250_000);
  });

  it('blocks a duplicate code or name whatever the case and spaces', async () => {
    const oct = toInput(await findService('OCT Retina'));
    const code = `${oct.code.toLowerCase().slice(0, 1)} ${oct.code.toLowerCase().slice(1)}`;
    const byCode = await admin
      .post('/api/masters/services')
      .send({ ...oct, name: 'Something new', code })
      .expect(409);
    expect(byCode.body).toMatchObject({
      error: { fields: { code: expect.any(String) as string } },
    });
    await admin
      .post('/api/masters/services')
      .send({ ...oct, name: 'oct  RETINA', code: 'NEW1' })
      .expect(409);
  });

  it('adds a service, locks its department and hides it when inactive', async () => {
    const base = toInput(await findService('Consultation'));
    const input = { ...base, name: 'Dry eye test', code: 'DRY' };
    const created = await admin.post('/api/masters/services').send(input).expect(201);
    const { id } = namedItemSchema.parse(created.body);
    const url = `/api/masters/services/${id}`;
    await admin
      .put(url)
      .send({ ...input, department: 'Theatre' })
      .expect(422);
    await admin
      .put(url)
      .send({ ...input, isActive: false })
      .expect(204);
    const found = serviceItemSchema.array().parse((await search('services', 'dry eye')).body);
    expect(found).toEqual([]);
  });

  it('caches searches and shows a new complaint at once', async () => {
    await search('complaints', 'red');
    expect((await search('complaints', 'red')).headers['x-cache']).toBe('HIT');
    const optometrist = await app.signIn('optometrist');
    const input = { name: 'Photophobia test', eyeRelated: true, isActive: true };
    const created = await optometrist.post('/api/masters/complaints').send(input).expect(201);
    const { id } = adminComplaintSchema.parse(created.body);
    const found = async () =>
      clinicalItemSchema
        .array()
        .parse((await search('complaints', 'photophobia t')).body)
        .map((item) => item.id);
    expect(await found()).toEqual([id]);
    await admin
      .post('/api/masters/complaints')
      .send({ ...input, name: 'PHOTOPHOBIA  TEST' })
      .expect(409);
    await admin
      .put(`/api/masters/complaints/${id}`)
      .send({ ...input, isActive: false })
      .expect(204);
    expect(await found()).toEqual([]);
  });

  it('adds a medicine with a new salt', async () => {
    const response = await admin.post('/api/masters/salts').send({ name: 'Testazole' }).expect(201);
    const salt = namedItemSchema.parse(response.body);
    const medicine = {
      name: 'Testazole drops',
      eyeRelated: true,
      isActive: true,
      saltIds: [salt.id],
      defaultDose: '1 drop',
      defaultFrequency: 'BD',
      defaultDays: 5,
    };
    const created = await admin.post('/api/masters/medicines').send(medicine).expect(201);
    expect((await search('medicines', 'testazole')).body).toMatchObject([{ salts: ['Testazole'] }]);
    const { id } = namedItemSchema.parse(created.body);
    const url = `/api/masters/medicines/${id}`;
    await admin
      .put(url)
      .send({ ...medicine, defaultDays: 9 })
      .expect(204);
    expect((await search('medicines', 'testazole')).body).toMatchObject([{ defaultDays: 9 }]);
  });

  it('lets only the admin change masters', async () => {
    const oct = toInput(await findService('OCT Retina'));
    await billing.post('/api/masters/services').send(oct).expect(403);
    await billing.get('/api/masters/services/all').expect(403);
  });

  it('summarises each stage for clinical roles only', async () => {
    const { visitId } = await startCounselling(app, 'Deepa');
    const url = `/api/visits/${visitId}/overview`;
    const seen = overviewSchema.parse((await billing.get(url).expect(200)).body);
    const doctorCard = seen.summaries.find((summary) => summary.stage === 'DOCTOR');
    expect(doctorCard?.lines).toContain('Ordered OCT Retina (BE)');
    const hidden = overviewSchema.parse((await admin.get(url).expect(200)).body);
    expect(hidden.summaries).toEqual([]);
  });
});
