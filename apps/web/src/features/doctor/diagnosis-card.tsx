'use client';

import type { DiagnosisItem } from '@eye-emr/shared';
import { useState } from 'react';
import { EntryList } from '@/components/entry-list';
import { ErrorNotice } from '@/components/error-notice';
import { EyeTag } from '@/components/eye-tag';
import { TypeAhead } from '@/components/type-ahead';
import {
  addDiagnosis,
  removeEntry,
  useConsultationChange,
} from '@/features/consultation/consultation-api';
import type { ConsultationProps } from '@/features/consultation/consultation-api';
import { searchDiagnoses } from '@/features/masters/master-api';
import { ConsoleCard } from './console-card';
import { PickedItemForm } from './picked-item-form';

export function DiagnosisCard({ visitId, consultation }: ConsultationProps) {
  const [picked, setPicked] = useState<DiagnosisItem>();
  const add = useConsultationChange(visitId, addDiagnosis(visitId));
  const remove = useConsultationChange(visitId, removeEntry(visitId, 'diagnoses'));
  const close = () => {
    add.reset();
    setPicked(undefined);
  };
  return (
    <ConsoleCard title="Diagnosis">
      <TypeAhead
        label="Search by name or ICD code"
        searchKey="diagnoses"
        search={searchDiagnoses}
        describe={(item) => item.icdCode}
        onPick={(item) => {
          add.reset();
          setPicked(item);
        }}
      />
      {picked && (
        <PickedItemForm
          key={picked.id}
          item={picked}
          action="Add diagnosis"
          isSaving={add.isPending}
          onCancel={close}
          onSubmit={(eye) => {
            add.mutate({ diagnosisId: picked.id, ...(eye && { eye }) }, { onSuccess: close });
          }}
        />
      )}
      <ErrorNotice error={add.error ?? remove.error} />
      <EntryList
        emptyText="No diagnosis yet."
        onRemove={remove.mutate}
        entries={consultation.diagnoses.map((diagnosis) => ({
          id: diagnosis.id,
          name: diagnosis.name,
          content: (
            <>
              <span className="font-medium">{diagnosis.name}</span> <EyeTag eye={diagnosis.eye} />{' '}
              <span className="text-sm text-muted">{diagnosis.icdCode}</span>
              {diagnosis.isPrimary && (
                <span className="ml-3 rounded bg-accent-soft px-2 py-0.5 text-sm">Primary</span>
              )}
            </>
          ),
        }))}
      />
    </ConsoleCard>
  );
}
