import type {
  ClinicalItem,
  DiagnosisItem,
  HistorySearch,
  MedicineItem,
  NamedItem,
  ServiceItem,
} from '@eye-emr/shared';

export const MASTER_REPOSITORY = Symbol('MASTER_REPOSITORY');

export interface HistoryCondition extends NamedItem {
  readonly type: HistorySearch['type'];
}

export interface MasterRepository {
  listComplaints(): Promise<ClinicalItem[]>;
  listSalts(): Promise<NamedItem[]>;
  listHistoryConditions(): Promise<HistoryCondition[]>;
  listDiagnoses(): Promise<DiagnosisItem[]>;
  listMedicines(): Promise<MedicineItem[]>;
  listServices(): Promise<ServiceItem[]>;
}
