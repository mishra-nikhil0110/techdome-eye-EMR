import {
  createVisitResultSchema,
  doctorListSchema,
  namedItemSchema,
  registrationResultSchema,
} from '@eye-emr/shared';
import type { TestApp } from './test-app';

export interface StartedVisit {
  readonly patientId: string;
  readonly visitId: string;
}

export async function startVisit(app: TestApp, firstName = 'Ajay'): Promise<StartedVisit> {
  const desk = await app.signIn('frontoffice');
  const registration = await desk.post('/api/patients').send({
    firstName,
    lastName: 'Kumar',
    gender: 'MALE',
    dateOfBirth: '1968-03-14',
    mobile: '9000000001',
    allowDuplicate: true,
  });
  const result = registrationResultSchema.parse(registration.body);
  if (result.status !== 'REGISTERED') {
    throw new Error('Expected a new patient');
  }
  const doctors = doctorListSchema.parse((await desk.get('/api/doctors')).body);
  const doctor = doctors.find((candidate) => candidate.displayName === 'Dr. Arjun Rao');
  const visit = await desk
    .post('/api/visits')
    .send({ patientId: result.patient.id, doctorId: doctor?.id });
  return {
    patientId: result.patient.id,
    visitId: createVisitResultSchema.parse(visit.body).visit.id,
  };
}

export async function startCounselling(app: TestApp, firstName: string): Promise<StartedVisit> {
  const visit = await startVisit(app, firstName);
  const optometrist = await app.signIn('optometrist');
  const doctor = await app.signIn('arjun');
  const url = `/api/visits/${visit.visitId}`;
  await optometrist.post(`${url}/send-to-doctor`).expect(204);
  const response = await doctor.get('/api/masters/services').query({ q: 'mics' });
  const [mics] = namedItemSchema.array().parse(response.body);
  await doctor
    .put(`${url}/surgery-advice`)
    .send({ packageServiceId: mics?.id, eye: 'LE', priority: 'ROUTINE' })
    .expect(204);
  const search = await doctor.get('/api/masters/services').query({ q: 'oct' });
  const [oct] = namedItemSchema.array().parse(search.body);
  await doctor.post(`${url}/orders`).send({ serviceId: oct?.id, eye: 'BE' }).expect(204);
  await doctor.post(`${url}/sign`).expect(204);
  return visit;
}
