import { clinicalItemSchema, namedItemSchema } from '@eye-emr/shared';
import type { ClinicalItem, HistorySearch, NamedItem } from '@eye-emr/shared';
import { requestJson } from '@/lib/api-client';

export type MasterSearcher<T> = (query: string, signal: AbortSignal) => Promise<T[]>;

const withQuery = (path: string, params: Record<string, string>): string =>
  `${path}?${new URLSearchParams(params).toString()}`;

export const searchComplaints: MasterSearcher<ClinicalItem> = (q, signal) =>
  requestJson(withQuery('/masters/complaints', { q }), clinicalItemSchema.array(), { signal });

export const searchSalts: MasterSearcher<NamedItem> = (q, signal) =>
  requestJson(withQuery('/masters/salts', { q }), namedItemSchema.array(), { signal });

export const searchHistory =
  (type: HistorySearch['type']): MasterSearcher<NamedItem> =>
  (q, signal) =>
    requestJson(withQuery('/masters/history-conditions', { q, type }), namedItemSchema.array(), {
      signal,
    });
