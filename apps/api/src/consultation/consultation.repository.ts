import type {
  AddDiagnosisInput,
  AddMedicineInput,
  AddOrderInput,
  Consultation,
  SurgeryAdviceInput,
} from '@eye-emr/shared';

export const CONSULTATION_REPOSITORY = Symbol('CONSULTATION_REPOSITORY');

export type MedicineRecord = Omit<
  Consultation['medicines'][number],
  'clashingSalts' | 'isBlocking'
> & { readonly decidedAt: Date };

export interface AllergyClash {
  readonly visitMedicineId: string;
  readonly salt: string;
  readonly recordedAt: Date;
}

export type NewMedicine = Omit<AddMedicineInput, 'replacesId'>;
export type ConsultationEntry = 'diagnosis' | 'medicine' | 'order';

export interface ConsultationRepository {
  listDiagnoses(visitId: string): Promise<Consultation['diagnoses']>;
  listMedicines(visitId: string): Promise<MedicineRecord[]>;
  listClashes(visitId: string): Promise<AllergyClash[]>;
  listOrders(visitId: string): Promise<Consultation['orders']>;
  findSurgeryAdvice(visitId: string): Promise<Consultation['surgeryAdvice']>;
  addDiagnosis(
    visitId: string,
    input: AddDiagnosisInput & { readonly isPrimary: boolean },
    authorId: string,
  ): Promise<string | undefined>;
  makePrimary(visitId: string, id: string, authorId: string): Promise<void>;
  addMedicine(visitId: string, input: NewMedicine, authorId: string): Promise<string | undefined>;
  overrideAllergy(visitId: string, id: string, reason: string, authorId: string): Promise<boolean>;
  addOrder(visitId: string, input: AddOrderInput, authorId: string): Promise<string | undefined>;
  remove(entry: ConsultationEntry, visitId: string, id: string, authorId: string): Promise<boolean>;
  saveSurgeryAdvice(visitId: string, input: SurgeryAdviceInput, authorId: string): Promise<void>;
  removeSurgeryAdvice(visitId: string, authorId: string): Promise<boolean>;
}
