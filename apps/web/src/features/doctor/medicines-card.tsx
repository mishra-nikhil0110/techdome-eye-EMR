'use client';

import type { MedicineItem } from '@eye-emr/shared';
import { useState } from 'react';
import { ErrorNotice } from '@/components/error-notice';
import { TypeAhead } from '@/components/type-ahead';
import {
  addMedicine,
  overrideAllergy,
  removeEntry,
  useConsultationChange,
} from '@/features/consultation/consultation-api';
import type { ConsultationProps, Prescribed } from '@/features/consultation/consultation-api';
import { searchMedicines } from '@/features/masters/master-api';
import { ConsoleCard } from './console-card';
import { MedicineForm } from './medicine-form';
import { MedicineRow } from './medicine-row';
import type { MedicineActions } from './medicine-row';

export function MedicinesCard({ visitId, consultation }: ConsultationProps) {
  const [picked, setPicked] = useState<MedicineItem>();
  const [replacing, setReplacing] = useState<Prescribed>();
  const add = useConsultationChange(visitId, addMedicine(visitId));
  const remove = useConsultationChange(visitId, removeEntry(visitId, 'medicines'));
  const override = useConsultationChange(visitId, overrideAllergy(visitId));
  const close = () => {
    add.reset();
    setPicked(undefined);
    setReplacing(undefined);
  };
  return (
    <ConsoleCard title="Medicines">
      <TypeAhead
        key={replacing?.id ?? 'add'}
        label={replacing ? `Replace ${replacing.name} with` : 'Search by medicine or salt'}
        searchKey="medicines"
        search={searchMedicines}
        describe={(item) => item.salts.join(' + ')}
        autoFocus={replacing !== undefined}
        onPick={(item) => {
          add.reset();
          setPicked(item);
        }}
      />
      {picked && (
        <MedicineForm
          key={picked.id}
          medicine={picked}
          replacing={replacing}
          isSaving={add.isPending}
          onCancel={close}
          onAdd={(input) => {
            add.mutate(input, { onSuccess: close });
          }}
        />
      )}
      <ErrorNotice error={add.error ?? remove.error ?? override.error} />
      <MedicineList
        medicines={consultation.medicines}
        onRemove={(id) => {
          close();
          remove.mutate(id);
        }}
        onReplace={(target) => {
          setPicked(undefined);
          setReplacing(target);
        }}
        onOverride={override.mutate}
      />
    </ConsoleCard>
  );
}

interface MedicineListProps extends MedicineActions {
  readonly medicines: readonly Prescribed[];
}

function MedicineList({ medicines, ...actions }: MedicineListProps) {
  if (medicines.length === 0) {
    return <p className="text-muted">No medicines yet.</p>;
  }
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-md border border-line">
      {medicines.map((medicine) => (
        <MedicineRow key={medicine.id} medicine={medicine} {...actions} />
      ))}
    </ul>
  );
}
