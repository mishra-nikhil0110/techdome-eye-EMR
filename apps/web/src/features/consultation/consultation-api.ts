import { consultationSchema } from '@eye-emr/shared';
import type {
  AddDiagnosisInput,
  AddMedicineInput,
  AddOrderInput,
  Consultation,
  OverrideAllergyInput,
  ReviewInput,
  SurgeryAdviceInput,
} from '@eye-emr/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requestJson, requestVoid } from '@/lib/api-client';

const visitPath = (visitId: string, path: string): string =>
  `/visits/${encodeURIComponent(visitId)}/${path}`;

const consultationKey = (visitId: string) => ['consultation', visitId] as const;

export interface ConsultationProps {
  readonly visitId: string;
  readonly consultation: Consultation;
}

export type Prescribed = Consultation['medicines'][number];

export interface OverrideInput extends OverrideAllergyInput {
  readonly id: string;
}

export const useConsultation = (visitId: string, refetchInterval: number | false = false) =>
  useQuery({
    queryKey: consultationKey(visitId),
    queryFn: ({ signal }) =>
      requestJson(visitPath(visitId, 'consultation'), consultationSchema, { signal }),
    refetchInterval,
  });

export function useConsultationChange<T = void>(
  visitId: string,
  change: (input: T) => Promise<void>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: consultationKey(visitId) }),
  });
}

export const addDiagnosis = (visitId: string) => (input: AddDiagnosisInput) =>
  requestVoid(visitPath(visitId, 'diagnoses'), { method: 'POST', body: input });

export const addMedicine = (visitId: string) => (input: AddMedicineInput) =>
  requestVoid(visitPath(visitId, 'medicines'), { method: 'POST', body: input });

export const overrideAllergy =
  (visitId: string) =>
  ({ id, reason }: OverrideInput) =>
    requestVoid(visitPath(visitId, `medicines/${id}/allergy-override`), {
      method: 'PUT',
      body: { reason },
    });

export const addOrder = (visitId: string) => (input: AddOrderInput) =>
  requestVoid(visitPath(visitId, 'orders'), { method: 'POST', body: input });

export const removeEntry =
  (visitId: string, list: 'diagnoses' | 'medicines' | 'orders') => (id: string) =>
    requestVoid(visitPath(visitId, `${list}/${id}`), { method: 'DELETE' });

export const saveSurgeryAdvice = (visitId: string) => (input: SurgeryAdviceInput) =>
  requestVoid(visitPath(visitId, 'surgery-advice'), { method: 'PUT', body: input });

export const removeSurgeryAdvice = (visitId: string) => () =>
  requestVoid(visitPath(visitId, 'surgery-advice'), { method: 'DELETE' });

export const saveReview = (visitId: string, input: ReviewInput) =>
  requestVoid(visitPath(visitId, 'review'), { method: 'PUT', body: input });

export const signVisit = (visitId: string) => () =>
  requestVoid(visitPath(visitId, 'sign'), { method: 'POST' });
