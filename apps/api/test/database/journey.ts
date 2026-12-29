import {
  createVisitResultSchema,
  doctorListSchema,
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
