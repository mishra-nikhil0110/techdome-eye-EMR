import {
  bookingPlanSchema,
  counsellingDashboardSchema,
  queueSchema,
  slotListSchema,
} from '@eye-emr/shared';
import type { BookingPlan } from '@eye-emr/shared';
import { startCounselling } from './journey';
import { createTestApp } from './test-app';
import type { TestApp } from './test-app';

type Agent = Awaited<ReturnType<TestApp['signIn']>>;

const NOW = new Date('2027-01-25T05:00:00Z');
const SURGERY_DATE = '2027-01-27';

describe('surgery counselling', () => {
  let app: TestApp;
  let counselor: Agent;
  let ajay: string;
  let bina: string;

  beforeAll(async () => {
    app = await createTestApp(() => NOW);
    ajay = (await startCounselling(app, 'Ajay')).visitId;
    bina = (await startCounselling(app, 'Bina')).visitId;
    counselor = await app.signIn('counselor');
  });

  afterAll(async () => {
    await app.close();
  });

  const readPlan = async (visitId: string): Promise<BookingPlan> => {
    const response = await counselor.get(`/api/visits/${visitId}/booking`).expect(200);
    return bookingPlanSchema.parse(response.body);
  };
  const act = (visitId: string, action: string, body: object) =>
    counselor.post(`/api/visits/${visitId}/booking/${action}`).send(body);
  const detailsFor = async (visitId: string) => {
    const { defaults, booking } = await readPlan(visitId);
    return {
      ...defaults,
      theatre: 'OT-1',
      slotStart: '09:30',
      operationType: 'DAY_CARE',
      anaesthesia: 'TOPICAL',
      bedCategory: 'PRIVATE',
      payor: 'SELF',
      discountBps: 1_000,
      services: [],
      version: booking?.version ?? 0,
    };
  };
  const stageOf = async (visitId: string) => {
    const queue = queueSchema.parse((await counselor.get('/api/queue')).body);
    return queue.entries.find((entry) => entry.visitId === visitId)?.stage;
  };
  const readDashboard = async () =>
    counsellingDashboardSchema.parse((await counselor.get('/api/counselling/dashboard')).body);

  it('suggests the next working day, skipping the holiday', async () => {
    const plan = await readPlan(ajay);
    expect(plan.defaults).toMatchObject({ surgeryDate: SURGERY_DATE, eye: 'LE' });
    expect(plan.package.ratesPaise).toMatchObject({ GENERAL: 3_500_000, PRIVATE: 4_800_000 });
  });

  it('refuses missing fields, past dates and discounts above the limit', async () => {
    const details = await detailsFor(ajay);
    const missing = await act(ajay, 'confirm', { ...details, anaesthesia: null }).expect(422);
    expect(missing.body).toMatchObject({ error: { message: 'Missing: Anaesthesia' } });
    await act(ajay, 'confirm', { ...details, surgeryDate: '2027-01-24' }).expect(422);
    await act(ajay, 'confirm', { ...details, discountBps: 1_500 }).expect(422);
    await act(ajay, 'confirm', { ...details, slotStart: '23:00' }).expect(422);
    expect(await stageOf(ajay)).toBe('COUNSELOR');
  });

  it('keeps a pending patient with the counselor until the follow-up', async () => {
    const details = await detailsFor(ajay);
    await act(ajay, 'pending', details).expect(422);
    await act(ajay, 'pending', { ...details, followUpDate: '2027-01-25' }).expect(204);
    expect(await stageOf(ajay)).toBe('COUNSELOR');
    const dashboard = await readDashboard();
    expect(dashboard.counts).toMatchObject({ counselled: 1, pending: 1, followUpsDue: 1 });
    expect(dashboard.counsellings[0]?.netPaise).toBe(4_320_000);
    await act(ajay, 'confirm', { ...details, version: 0 }).expect(409);
  });

  it('gives the slot to exactly one of two patients confirmed together', async () => {
    const [first, second] = await Promise.all([detailsFor(ajay), detailsFor(bina)]);
    const results = await Promise.all([act(ajay, 'confirm', first), act(bina, 'confirm', second)]);
    expect(results.map((result) => result.status).toSorted((a, b) => a - b)).toEqual([204, 409]);
    const response = await counselor.get('/api/ot-slots').query({ date: SURGERY_DATE });
    const taken = slotListSchema.parse(response.body).filter((slot) => slot.isTaken);
    expect(taken).toEqual([{ theatre: 'OT-1', startTime: '09:30', isTaken: true }]);
    expect((await readDashboard()).otList).toHaveLength(1);
    const stages = await Promise.all([stageOf(ajay), stageOf(bina)]);
    expect(stages.toSorted((a, b) => String(a).localeCompare(String(b)))).toEqual([
      'BILLING',
      'COUNSELOR',
    ]);
  });

  it('frees the slot on postponing, needs a reason and never reopens a cancelled booking', async () => {
    const plan = await readPlan(ajay);
    const [booked, other] = plan.booking?.status === 'CONFIRMED' ? [ajay, bina] : [bina, ajay];
    const { version } = await detailsFor(booked);
    await act(booked, 'postpone', { version, reason: '' }).expect(422);
    await act(booked, 'postpone', { version, reason: 'Patient has a fever' }).expect(204);
    await act(other, 'confirm', await detailsFor(other)).expect(204);
    await act(booked, 'cancel', { version: version + 1, reason: 'Chose another hospital' }).expect(
      204,
    );
    await act(booked, 'confirm', await detailsFor(booked)).expect(409);
  });

  it('is closed to other roles', async () => {
    const billing = await app.signIn('billing');
    await billing.get('/api/counselling/dashboard').expect(403);
    await billing.post(`/api/visits/${ajay}/booking/cancel`).send({}).expect(403);
  });
});
