'use client';

import type { Workup } from '@eye-emr/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';
import { SaveCenterProvider, useSaveCenter } from '@/features/autosave/save-center';
import { SaveIndicator } from '@/features/autosave/save-indicator';
import { PatientStrip } from '@/features/patient/patient-strip';
import { sendToDoctor, useWorkup } from '@/features/workup/workup-api';
import type { WorkupProps } from '@/features/workup/workup-api';
import { WorkupSummary } from '@/features/workup/workup-summary';
import { ComplaintsSection } from './complaints-section';
import { GlassRxSection } from './glass-rx-section';
import { HistorySection } from './history-section';
import { IopSection } from './iop-section';
import { VisionSection } from './vision-section';

const SECTIONS = [
  {
    id: 'complaints',
    label: 'Complaints',
    Content: ComplaintsSection,
    isDone: (workup: Workup) => workup.complaints.length > 0,
  },
  {
    id: 'history',
    label: 'History and allergies',
    Content: HistorySection,
    isDone: (workup: Workup) => workup.noKnownDrugAllergies || workup.allergies.length > 0,
  },
  {
    id: 'vision',
    label: 'Vision',
    Content: VisionSection,
    isDone: (workup: Workup) => workup.vision.length > 0,
  },
  {
    id: 'glass-rx',
    label: 'Glass Rx',
    Content: GlassRxSection,
    isDone: (workup: Workup) => workup.glassRx !== null,
  },
  {
    id: 'iop',
    label: 'Eye pressure',
    Content: IopSection,
    isDone: (workup: Workup) => workup.iop.length > 0,
  },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

export function OptometristConsole({ visitId }: Readonly<{ visitId: string }>) {
  const workup = useWorkup(visitId);
  if (!workup.data) {
    return workup.error ? (
      <ErrorNotice error={workup.error} />
    ) : (
      <p className="text-muted">Loading the visit...</p>
    );
  }
  return (
    <SaveCenterProvider>
      <PatientStrip
        patient={workup.data.patient}
        doctorName={workup.data.visit.doctorName}
        allergies={workup.data.allergies.map((allergy) => allergy.name)}
        noKnownDrugAllergies={workup.data.noKnownDrugAllergies}
      >
        <HandOff workup={workup.data} />
      </PatientStrip>
      {workup.data.visit.signedAt ? (
        <SignedVisit workup={workup.data} />
      ) : (
        <WorkupSections workup={workup.data} />
      )}
    </SaveCenterProvider>
  );
}

function WorkupSections({ workup }: WorkupProps) {
  const [active, setActive] = useState<SectionId>('complaints');
  return (
    <div className="grid grid-cols-[11rem_minmax(0,1fr)_17rem] items-start gap-8">
      <nav aria-label="Workup sections" className="sticky top-24 flex flex-col gap-1">
        {SECTIONS.map((section) => (
          <button
            key={section.id}
            type="button"
            aria-current={section.id === active ? 'true' : undefined}
            onClick={() => {
              setActive(section.id);
            }}
            className="min-h-10 rounded-md px-3 py-1.5 text-left hover:bg-accent-soft aria-[current=true]:bg-accent-soft aria-[current=true]:font-semibold"
          >
            {section.label}
            {section.isDone(workup) && (
              <span className="block text-sm font-normal text-success">Recorded</span>
            )}
          </button>
        ))}
      </nav>
      <div>
        {SECTIONS.map(({ id, label, Content }) => (
          <section key={id} hidden={id !== active}>
            <h1 className="mb-5 text-2xl font-semibold">{label}</h1>
            <Content workup={workup} />
          </section>
        ))}
      </div>
      <WorkupSummary workup={workup} />
    </div>
  );
}

function SignedVisit({ workup }: WorkupProps) {
  return (
    <div className="max-w-xl space-y-5">
      <h1 className="text-2xl font-semibold">This visit is signed</h1>
      <p className="text-muted">The workup can be read but no longer changed.</p>
      <WorkupSummary workup={workup} />
    </div>
  );
}

function HandOff({ workup }: WorkupProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { flushAll } = useSaveCenter();
  const send = useMutation({
    mutationFn: async () => {
      if (!(await flushAll())) {
        throw new Error('Some changes are not saved yet');
      }
      await sendToDoctor(workup.visit.id)();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      router.push('/optometrist');
    },
  });
  if (workup.visit.signedAt) {
    return null;
  }
  return (
    <>
      <SaveIndicator />
      {send.error && (
        <p role="alert" className="text-sm text-allergy">
          {send.error.message}
        </p>
      )}
      {workup.visit.stage === 'OPTOM' ? (
        <Button
          disabled={send.isPending}
          onClick={() => {
            send.mutate();
          }}
        >
          Complete and send to doctor
        </Button>
      ) : (
        <p className="font-medium">With the doctor</p>
      )}
    </>
  );
}
