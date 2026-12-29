import {
  bookingPlanSchema,
  counsellingDashboardSchema,
  doctorListSchema,
  slotListSchema,
} from '@eye-emr/shared';
import type {
  CancelBookingInput,
  ConfirmBookingInput,
  PendingBookingInput,
  PostponeBookingInput,
} from '@eye-emr/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requestJson, requestVoid } from '@/lib/api-client';

const REFRESH_MS = 5_000;

const bookingPath = (visitId: string): string => `/visits/${encodeURIComponent(visitId)}/booking`;

export const useBookingPlan = (visitId: string) =>
  useQuery({
    queryKey: ['booking', visitId],
    queryFn: ({ signal }) => requestJson(bookingPath(visitId), bookingPlanSchema, { signal }),
  });

export const useDashboard = () =>
  useQuery({
    queryKey: ['counselling-dashboard'],
    queryFn: ({ signal }) =>
      requestJson('/counselling/dashboard', counsellingDashboardSchema, { signal }),
    refetchInterval: REFRESH_MS,
  });

export const useSurgeons = () =>
  useQuery({
    queryKey: ['doctors'],
    queryFn: ({ signal }) => requestJson('/doctors', doctorListSchema, { signal }),
  });

export const useSlots = (date: string | null) =>
  useQuery({
    queryKey: ['ot-slots', date],
    queryFn: ({ signal }) =>
      requestJson(`/ot-slots?date=${date ?? ''}`, slotListSchema, { signal }),
    enabled: date !== null,
    refetchInterval: REFRESH_MS,
  });

export type BookingAction =
  | { readonly type: 'confirm'; readonly body: ConfirmBookingInput }
  | { readonly type: 'pending'; readonly body: PendingBookingInput }
  | { readonly type: 'postpone'; readonly body: PostponeBookingInput }
  | { readonly type: 'cancel'; readonly body: CancelBookingInput };

export function useBookingAction(visitId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ type, body }: BookingAction) =>
      requestVoid(`${bookingPath(visitId)}/${type}`, { method: 'POST', body }),
    onSuccess: () => queryClient.invalidateQueries(),
    onError: () => queryClient.invalidateQueries({ queryKey: ['ot-slots'] }),
  });
}
