import {
  adminComplaintSchema,
  adminMedicineSchema,
  adminServiceSchema,
  namedItemSchema,
} from '@eye-emr/shared';
import type {
  SaveComplaintInput,
  SaveMedicineInput,
  SaveRatesInput,
  SaveServiceInput,
} from '@eye-emr/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requestJson, requestVoid } from '@/lib/api-client';

export const useComplaints = () =>
  useQuery({
    queryKey: ['admin', 'complaints'],
    queryFn: ({ signal }) =>
      requestJson('/masters/complaints/all', adminComplaintSchema.array(), { signal }),
  });

export const useMedicines = () =>
  useQuery({
    queryKey: ['admin', 'medicines'],
    queryFn: ({ signal }) =>
      requestJson('/masters/medicines/all', adminMedicineSchema.array(), { signal }),
  });

export const useServices = () =>
  useQuery({
    queryKey: ['admin', 'services'],
    queryFn: ({ signal }) =>
      requestJson('/masters/services/all', adminServiceSchema.array(), { signal }),
  });

interface MasterBodies {
  readonly complaints: SaveComplaintInput;
  readonly medicines: SaveMedicineInput;
  readonly services: SaveServiceInput;
}

export function useSaveMaster<K extends keyof MasterBodies>(list: K, id: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: MasterBodies[K]) =>
      id
        ? requestVoid(`/masters/${list}/${id}`, { method: 'PUT', body })
        : requestVoid(`/masters/${list}`, { method: 'POST', body }),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useSaveRates(serviceId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: SaveRatesInput) =>
      requestVoid(`/masters/services/${serviceId}/rates`, { method: 'PUT', body }),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

export function useCreateSalt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) =>
      requestJson('/masters/salts', namedItemSchema, { method: 'POST', body: { name } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['master'] }),
  });
}
