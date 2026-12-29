import { savedVersionSchema, workupSchema } from '@eye-emr/shared';
import type {
  AddAllergyInput,
  AddComplaintInput,
  AddHistoryInput,
  AddIopInput,
  GlassRx,
  VisionReading,
  Workup,
} from '@eye-emr/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requestJson, requestVoid } from '@/lib/api-client';

const visitPath = (visitId: string, path: string): string =>
  `/visits/${encodeURIComponent(visitId)}/${path}`;

const workupKey = (visitId: string) => ['workup', visitId] as const;

export const useWorkup = (visitId: string, refetchInterval: number | false = false) =>
  useQuery({
    queryKey: workupKey(visitId),
    queryFn: ({ signal }) => requestJson(visitPath(visitId, 'workup'), workupSchema, { signal }),
    refetchInterval,
  });

export function useRefreshWorkup(visitId: string): () => Promise<void> {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: workupKey(visitId) });
}

export function useWorkupChange<T>(visitId: string, change: (input: T) => Promise<void>) {
  const refresh = useRefreshWorkup(visitId);
  return useMutation({ mutationFn: change, onSuccess: refresh });
}

export const addComplaint = (visitId: string) => (input: AddComplaintInput) =>
  requestVoid(visitPath(visitId, 'complaints'), { method: 'POST', body: input });

export const removeComplaint = (visitId: string) => (id: string) =>
  requestVoid(visitPath(visitId, `complaints/${id}`), { method: 'DELETE' });

export const addIop = (visitId: string) => (input: AddIopInput) =>
  requestVoid(visitPath(visitId, 'iop'), { method: 'POST', body: input });

export const removeIop = (visitId: string) => (id: string) =>
  requestVoid(visitPath(visitId, `iop/${id}`), { method: 'DELETE' });

export const sendToDoctor = (visitId: string) => () =>
  requestVoid(visitPath(visitId, 'send-to-doctor'), { method: 'POST' });

export async function saveVision(visitId: string, reading: VisionReading): Promise<number> {
  const options = { method: 'PUT', body: reading } as const;
  return (await requestJson(visitPath(visitId, 'vision'), savedVersionSchema, options)).version;
}

export async function saveGlassRx(visitId: string, rx: GlassRx): Promise<number> {
  const options = { method: 'PUT', body: rx } as const;
  return (await requestJson(visitPath(visitId, 'glass-rx'), savedVersionSchema, options)).version;
}

export const addAllergy = (patientId: string) => (input: AddAllergyInput) =>
  requestVoid(`/patients/${patientId}/allergies`, { method: 'POST', body: input });

export const removeAllergy = (patientId: string) => (id: string) =>
  requestVoid(`/patients/${patientId}/allergies/${id}`, { method: 'DELETE' });

export const setNoKnownAllergies = (patientId: string) => (value: boolean) =>
  requestVoid(`/patients/${patientId}/no-known-allergies`, { method: 'PUT', body: { value } });

export const addHistory = (patientId: string) => (input: AddHistoryInput) =>
  requestVoid(`/patients/${patientId}/history`, { method: 'POST', body: input });

export const removeHistory = (patientId: string) => (id: string) =>
  requestVoid(`/patients/${patientId}/history/${id}`, { method: 'DELETE' });

export interface WorkupProps {
  readonly workup: Workup;
}
