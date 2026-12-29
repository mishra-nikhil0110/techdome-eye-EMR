import {
  ageOn,
  createVisitResultSchema,
  doctorListSchema,
  hospitalDate,
  overviewSchema,
  patientListSchema,
  queueSchema,
  registrationResultSchema,
} from '@eye-emr/shared';
import { auditLogs, visits } from '../../src/database/schema';
import { createTestApp } from './test-app';
import type { TestApp } from './test-app';

const ajay = {
  firstName: 'Ajay',
  lastName: 'Kumar',
  gender: 'MALE',
  dateOfBirth: '1968-03-14',
  mobile: '9000000001',
};

describe('front office', () => {
  let app: TestApp;
  let desk: Awaited<ReturnType<TestApp['signIn']>>;

  beforeAll(async () => {
    app = await createTestApp();
    desk = await app.signIn('frontoffice');
  });

  afterAll(async () => {
    await app.close();
  });

  const register = async (details: object) => {
    const response = await desk.post('/api/patients').send(details).expect(200);
    const result = registrationResultSchema.parse(response.body);
    if (result.status !== 'REGISTERED') {
      throw new Error('Expected a new patient');
    }
    return result.patient;
  };

  const findDoctorId = async () => {
    const response = await desk.get('/api/doctors').expect(200);
    const doctor = doctorListSchema
      .parse(response.body)
      .find((candidate) => candidate.displayName === 'Dr. Arjun Rao');
    return doctor?.id ?? '';
  };

  it('registers Ajay and warns before registering him again', async () => {
    const patient = await register(ajay);
    expect(patient.uhid).toMatch(/^\d{6}$/);
    expect(patient.ageYears).toBe(ageOn('1968-03-14', hospitalDate(new Date())));
    const again = await desk.post('/api/patients').send({ ...ajay, firstName: 'AJAY' });
    expect(registrationResultSchema.parse(again.body).status).toBe('POSSIBLE_DUPLICATE');
  });

  it('works out the birth date from an age', async () => {
    const patient = await register({
      ...ajay,
      firstName: 'Lakshmi',
      dateOfBirth: undefined,
      ageYears: 40,
    });
    expect(patient).toMatchObject({ ageYears: 40, isBirthDateEstimated: true });
  });

  it('rejects a bad mobile number and a future birth date', async () => {
    const badMobile = await desk.post('/api/patients').send({ ...ajay, mobile: '12345' });
    expect(badMobile.status).toBe(422);
    const future = await desk.post('/api/patients').send({ ...ajay, dateOfBirth: '2999-01-01' });
    expect(future.status).toBe(422);
  });

  it('treats search wildcards as plain text', async () => {
    const wildcard = await desk.post('/api/patients/search').send({ query: '%%' }).expect(200);
    expect(wildcard.body).toEqual([]);
    const byName = await desk.post('/api/patients/search').send({ query: 'ajay ku' }).expect(200);
    expect(patientListSchema.parse(byName.body)).toHaveLength(1);
  });

  it('creates one visit a day, even when two requests arrive together', async () => {
    const patient = await register({ ...ajay, firstName: 'Sameer', mobile: '9000000002' });
    const body = { patientId: patient.id, doctorId: await findDoctorId() };
    const responses = await Promise.all([
      desk.post('/api/visits').send(body),
      desk.post('/api/visits').send(body),
    ]);
    const results = responses.map((response) => createVisitResultSchema.parse(response.body));
    expect(results[0]?.visit).toEqual(results[1]?.visit);
    expect(results.filter((result) => result.isNew)).toHaveLength(1);
    await expect(app.database.db.$count(visits)).resolves.toBe(1);

    const queue = queueSchema.parse((await desk.get('/api/queue').expect(200)).body);
    expect(queue.entries).toMatchObject([{ patientName: 'Sameer Kumar', stage: 'OPTOM' }]);

    const visitId = results[0]?.visit.id ?? '';
    const overview = await desk.get(`/api/visits/${visitId}/overview`).expect(200);
    expect(overviewSchema.parse(overview.body).journey).toMatchObject([
      { stage: 'OPTOM', enteredBy: 'Ravi Teja' },
    ]);
  });

  it('audits every write', async () => {
    const entries = await app.database.db.select().from(auditLogs);
    const countOf = (action: string) => entries.filter((entry) => entry.action === action).length;
    expect(countOf('REGISTER')).toBe(3);
    expect(countOf('CREATE')).toBe(1);
  });

  it('keeps registration to the front office', async () => {
    const optometrist = await app.signIn('optometrist');
    await optometrist.post('/api/patients').send(ajay).expect(403);
    await optometrist.post('/api/visits').send({}).expect(403);
  });
});
