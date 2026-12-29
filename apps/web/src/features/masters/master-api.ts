import {
  clinicalItemSchema,
  diagnosisItemSchema,
  formatPaise,
  medicineItemSchema,
  namedItemSchema,
  serviceItemSchema,
} from '@eye-emr/shared';
import type {
  ClinicalItem,
  DiagnosisItem,
  HistorySearch,
  MedicineItem,
  NamedItem,
  ServiceItem,
} from '@eye-emr/shared';
import { requestJson } from '@/lib/api-client';

export type MasterSearcher<T> = (query: string, signal: AbortSignal) => Promise<T[]>;

const withQuery = (path: string, params: Record<string, string>): string =>
  `${path}?${new URLSearchParams(params).toString()}`;

export const describeService = (service: ServiceItem): string =>
  `${service.department}, ${formatPaise(service.ratesPaise.GENERAL)}`;

export const searchComplaints: MasterSearcher<ClinicalItem> = (q, signal) =>
  requestJson(withQuery('/masters/complaints', { q }), clinicalItemSchema.array(), { signal });

export const createComplaint = (name: string): Promise<ClinicalItem> =>
  requestJson('/masters/complaints', clinicalItemSchema, {
    method: 'POST',
    body: { name, eyeRelated: true, isActive: true },
  });

export const searchSalts: MasterSearcher<NamedItem> = (q, signal) =>
  requestJson(withQuery('/masters/salts', { q }), namedItemSchema.array(), { signal });

export const searchHistory =
  (type: HistorySearch['type']): MasterSearcher<NamedItem> =>
  (q, signal) =>
    requestJson(withQuery('/masters/history-conditions', { q, type }), namedItemSchema.array(), {
      signal,
    });

export const searchDiagnoses: MasterSearcher<DiagnosisItem> = (q, signal) =>
  requestJson(withQuery('/masters/diagnoses', { q }), diagnosisItemSchema.array(), { signal });

export const searchMedicines: MasterSearcher<MedicineItem> = (q, signal) =>
  requestJson(withQuery('/masters/medicines', { q }), medicineItemSchema.array(), { signal });

export const searchServices =
  (category: ServiceItem['category']): MasterSearcher<ServiceItem> =>
  (q, signal) =>
    requestJson(withQuery('/masters/services', { q, category }), serviceItemSchema.array(), {
      signal,
    });

export const searchExtraServices: MasterSearcher<ServiceItem> = async (q, signal) => {
  const services = await requestJson(
    withQuery('/masters/services', { q }),
    serviceItemSchema.array(),
    { signal },
  );
  return services.filter((service) => service.category !== 'PACKAGE');
};
