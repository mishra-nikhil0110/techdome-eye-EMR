import {
  billSchema,
  pullResultSchema,
  receiptSchema,
  visitBillingSchema,
  visitListSchema,
} from '@eye-emr/shared';
import type { Bill, CreateReceiptInput, UpdateBillInput } from '@eye-emr/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requestJson, requestVoid } from '@/lib/api-client';

const REFRESH_MS = 5_000;

const billPath = (id: string): string => `/bills/${encodeURIComponent(id)}`;

export const useVisitBilling = (visitId: string) =>
  useQuery({
    queryKey: ['visit-billing', visitId],
    queryFn: ({ signal }) =>
      requestJson(`/visits/${encodeURIComponent(visitId)}/billing`, visitBillingSchema, { signal }),
    refetchInterval: REFRESH_MS,
  });

export const useBill = (id: string) =>
  useQuery({
    queryKey: ['bill', id],
    queryFn: ({ signal }) => requestJson(billPath(id), billSchema, { signal }),
  });

export const usePatientVisits = (patientId: string) =>
  useQuery({
    queryKey: ['patient-visits', patientId],
    queryFn: ({ signal }) =>
      requestJson(`/patients/${encodeURIComponent(patientId)}/visits`, visitListSchema, { signal }),
  });

export function useCreateReceipt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateReceiptInput) =>
      requestJson('/receipts', receiptSchema, { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useCreateBill(visitId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => requestJson('/bills', billSchema, { method: 'POST', body: { visitId } }),
    onSuccess: (bill) => {
      queryClient.setQueryData(['bill', bill.id], bill);
      return queryClient.invalidateQueries({ queryKey: ['visit-billing'] });
    },
  });
}

export function useDiscardBill(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => requestVoid(billPath(id), { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['visit-billing'] }),
  });
}

export type BillStep = 'draft' | 'investigations' | 'package' | 'save';

interface BillChange {
  readonly step: BillStep;
  readonly body: UpdateBillInput;
}

async function runStep(id: string, step: BillStep, draft: Bill): Promise<string | undefined> {
  if (step === 'save') {
    const body = { version: draft.version };
    await requestJson(`${billPath(id)}/save`, billSchema, { method: 'POST', body });
    return undefined;
  }
  if (step === 'draft') {
    return 'Draft saved.';
  }
  const { addedCount } = await requestJson(`${billPath(id)}/${step}`, pullResultSchema, {
    method: 'POST',
  });
  return addedCount === 0 ? 'Nothing to pull. Everything is already on a bill.' : undefined;
}

export function useBillStep(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ step, body }: BillChange) => {
      const draft = await requestJson(billPath(id), billSchema, { method: 'PUT', body });
      return runStep(id, step, draft);
    },
    onSettled: () => queryClient.invalidateQueries(),
  });
}
