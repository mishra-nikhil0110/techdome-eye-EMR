import { overviewSchema, patientListSchema, queueSchema, visitListSchema } from '@eye-emr/shared';
import { startCounselling, startVisit } from './journey';
import type { StartedVisit } from './journey';
import { createTestApp } from './test-app';
import type { TestApp } from './test-app';

const FIRST_DAY = new Date('2027-01-26T06:00:00Z');
const TWO_DAYS_LATER = new Date('2027-01-28T06:00:00Z');
const FORTY_DAYS_LATER = new Date('2027-03-07T06:00:00Z');

describe('visits left open on an earlier day', () => {
  let app: TestApp;
  let now = FIRST_DAY;
  let waiting: StartedVisit;
  let signed: StartedVisit;

  beforeAll(async () => {
    app = await createTestApp(() => now);
    waiting = await startVisit(app, 'Zubin');
    const optometrist = await app.signIn('optometrist');
    await optometrist.post(`/api/visits/${waiting.visitId}/send-to-doctor`).expect(204);
    signed = await startCounselling(app, 'Harish');
  });

  afterAll(async () => {
    await app.close();
  });

  const readQueue = async () => {
    const doctor = await app.signIn('arjun');
    return queueSchema.parse((await doctor.get('/api/queue').expect(200)).body).entries;
  };

  it('keeps them in the queue and lets the doctor sign them', async () => {
    now = TWO_DAYS_LATER;
    await expect(readQueue()).resolves.toMatchObject([
      { visitId: waiting.visitId, stage: 'DOCTOR', visitDate: '2027-01-26' },
      { visitId: signed.visitId, stage: 'COUNSELOR', visitDate: '2027-01-26' },
    ]);
    const doctor = await app.signIn('arjun');
    await doctor.post(`/api/visits/${waiting.visitId}/sign`).expect(204);
    const overview = await doctor.get(`/api/visits/${waiting.visitId}/overview`).expect(200);
    expect(overviewSchema.parse(overview.body).visit.stage).toBe('BILLING');
  });

  it('lets the doctor find a patient and list earlier visits', async () => {
    const doctor = await app.signIn('arjun');
    const search = await doctor.post('/api/patients/search').send({ query: 'zubin' }).expect(200);
    const [patient] = patientListSchema.parse(search.body);
    const list = await doctor.get(`/api/patients/${patient?.id ?? ''}/visits`).expect(200);
    expect(visitListSchema.parse(list.body)).toMatchObject([{ id: waiting.visitId }]);
    const optometrist = await app.signIn('optometrist');
    await optometrist.get(`/api/patients/${waiting.patientId}/visits`).expect(403);
  });

  it('drops them from the queue after 30 days', async () => {
    now = FORTY_DAYS_LATER;
    await expect(readQueue()).resolves.toEqual([]);
  });
});
