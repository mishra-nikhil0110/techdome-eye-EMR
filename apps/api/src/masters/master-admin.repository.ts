import type {
  AdminComplaint,
  AdminMedicine,
  AdminService,
  NamedItem,
  SaveComplaintInput,
  SaveMedicineInput,
  SaveRatesInput,
  SaveServiceInput,
} from '@eye-emr/shared';

export const MASTER_ADMIN_REPOSITORY = Symbol('MASTER_ADMIN_REPOSITORY');

export interface MasterAdminRepository {
  listComplaints(): Promise<AdminComplaint[]>;
  listMedicines(): Promise<AdminMedicine[]>;
  listServices(): Promise<AdminService[]>;
  createSalt(name: string): Promise<NamedItem>;
  createComplaint(input: SaveComplaintInput): Promise<string>;
  updateComplaint(id: string, input: SaveComplaintInput): Promise<void>;
  createMedicine(input: SaveMedicineInput): Promise<string>;
  updateMedicine(id: string, input: SaveMedicineInput): Promise<void>;
  createService(input: SaveServiceInput): Promise<string>;
  updateService(id: string, input: SaveServiceInput): Promise<void>;
  updateRates(id: string, input: SaveRatesInput): Promise<void>;
}
