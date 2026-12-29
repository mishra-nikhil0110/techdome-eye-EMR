import { Inject, Injectable } from '@nestjs/common';
import { ageOn, birthDateForAge, hospitalDate } from '@eye-emr/shared';
import type {
  Patient,
  PatientSearch,
  RegisterPatientInput,
  RegistrationResult,
} from '@eye-emr/shared';
import { AUDIT_REPOSITORY } from '../audit/audit.repository';
import type { AuditRepository } from '../audit/audit.repository';
import { CLOCK } from '../common/clock';
import type { Clock } from '../common/clock';
import { AppError } from '../common/errors/app-error';
import { UNIT_OF_WORK } from '../database/unit-of-work';
import type { UnitOfWork } from '../database/unit-of-work';
import { PATIENT_REPOSITORY } from './patient.repository';
import type {
  PatientAlerts,
  PatientDetails,
  PatientRecord,
  PatientRepository,
} from './patient.repository';

const SEARCH_LIMIT = 10;

@Injectable()
export class PatientService {
  constructor(
    @Inject(PATIENT_REPOSITORY) private readonly patients: PatientRepository,
    @Inject(AUDIT_REPOSITORY) private readonly audit: AuditRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async register(input: RegisterPatientInput, authorId: string): Promise<RegistrationResult> {
    const details = toDetails(input, this.today());
    if (!input.allowDuplicate) {
      const matches = await this.patients.findLikelyDuplicates(input.mobile, input.firstName);
      if (matches.length > 0) {
        return { status: 'POSSIBLE_DUPLICATE', matches: matches.map((row) => this.withAge(row)) };
      }
    }
    const patient = await this.create(details, authorId);
    return { status: 'REGISTERED', patient: this.withAge(patient) };
  }

  async search({ query }: PatientSearch): Promise<Patient[]> {
    const rows = await this.patients.search(query, SEARCH_LIMIT);
    return rows.map((row) => this.withAge(row));
  }

  async get(id: string): Promise<Patient> {
    const patient = await this.patients.findById(id);
    if (!patient) {
      throw new AppError('NOT_FOUND', 'Patient not found');
    }
    return this.withAge(patient);
  }

  findAlerts(id: string): Promise<PatientAlerts> {
    return this.patients.findAlerts(id);
  }

  private create(details: PatientDetails, authorId: string): Promise<PatientRecord> {
    return this.unitOfWork.run(async () => {
      const patient = await this.patients.create(details, authorId);
      await this.audit.record({
        entity: 'patient',
        entityId: patient.id,
        action: 'REGISTER',
        after: patient,
        userId: authorId,
        at: this.clock.now(),
      });
      return patient;
    });
  }

  private withAge(patient: PatientRecord): Patient {
    return { ...patient, ageYears: ageOn(patient.dateOfBirth, this.today()) };
  }

  private today(): string {
    return hospitalDate(this.clock.now());
  }
}

function toDetails(input: RegisterPatientInput, today: string): PatientDetails {
  const { firstName, lastName, gender, mobile, ageYears } = input;
  const dateOfBirth = input.dateOfBirth ?? birthDateForAge(ageYears ?? 0, today);
  if (dateOfBirth > today) {
    throw new AppError('VALIDATION_FAILED', 'Check the highlighted fields', {
      dateOfBirth: 'The date of birth cannot be in the future',
    });
  }
  const isBirthDateEstimated = input.dateOfBirth === undefined;
  return { firstName, lastName, gender, mobile, dateOfBirth, isBirthDateEstimated };
}
