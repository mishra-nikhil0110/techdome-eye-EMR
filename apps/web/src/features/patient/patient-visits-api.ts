import { visitListSchema } from '@eye-emr/shared';
import { useQuery } from '@tanstack/react-query';
import { requestJson } from '@/lib/api-client';

export const usePatientVisits = (patientId: string) =>
  useQuery({
    queryKey: ['patient-visits', patientId],
    queryFn: ({ signal }) =>
      requestJson(`/patients/${encodeURIComponent(patientId)}/visits`, visitListSchema, { signal }),
  });
