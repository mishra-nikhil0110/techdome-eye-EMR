'use client';

import { overviewSchema } from '@eye-emr/shared';
import { useQuery } from '@tanstack/react-query';
import { ErrorNotice } from '@/components/error-notice';
import { PatientStrip } from '@/features/patient/patient-strip';
import { requestJson } from '@/lib/api-client';
import { formatDate } from '@/lib/format';
import { toJourney } from './journey';
import { JourneyTrack } from './journey-track';
import { StageCards } from './stage-cards';

const REFRESH_MS = 5_000;

export function VisitOverview({ visitId }: Readonly<{ visitId: string }>) {
  const overview = useQuery({
    queryKey: ['overview', visitId],
    queryFn: ({ signal }) =>
      requestJson(`/visits/${encodeURIComponent(visitId)}/overview`, overviewSchema, { signal }),
    refetchInterval: REFRESH_MS,
  });
  const { data } = overview;
  if (!data) {
    return overview.error ? (
      <ErrorNotice error={overview.error} />
    ) : (
      <p className="text-muted">Loading the visit...</p>
    );
  }
  return (
    <>
      <PatientStrip
        patient={data.patient}
        doctorName={data.visit.doctorName}
        allergies={data.allergies}
        noKnownDrugAllergies={data.noKnownDrugAllergies}
      />
      <h1 className="mb-6 text-2xl font-semibold">Visit on {formatDate(data.visit.visitDate)}</h1>
      <JourneyTrack steps={toJourney(data)} />
      <StageCards summaries={data.summaries} />
    </>
  );
}
