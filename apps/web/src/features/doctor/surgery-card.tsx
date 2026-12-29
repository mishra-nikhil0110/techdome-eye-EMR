'use client';

import { SURGERY_PRIORITIES } from '@eye-emr/shared';
import type { ServiceItem, SurgeryAdviceInput } from '@eye-emr/shared';
import { useState } from 'react';
import { EntryList } from '@/components/entry-list';
import { ErrorNotice } from '@/components/error-notice';
import { ChoiceGroup } from '@/components/choice-group';
import { EyeTag } from '@/components/eye-tag';
import { TextField } from '@/components/text-field';
import { TypeAhead } from '@/components/type-ahead';
import {
  removeSurgeryAdvice,
  saveSurgeryAdvice,
  useConsultationChange,
} from '@/features/consultation/consultation-api';
import type { ConsultationProps } from '@/features/consultation/consultation-api';
import { describeService, searchServices } from '@/features/masters/master-api';
import { ConsoleCard } from './console-card';
import { PickedItemForm } from './picked-item-form';

const searchPackages = searchServices('PACKAGE');
const PRIORITY_LABELS = { ROUTINE: 'Routine', URGENT: 'Urgent' } as const;

export function SurgeryCard({ visitId, consultation }: ConsultationProps) {
  const [picked, setPicked] = useState<ServiceItem>();
  const save = useConsultationChange(visitId, saveSurgeryAdvice(visitId));
  const remove = useConsultationChange(visitId, removeSurgeryAdvice(visitId));
  const advice = consultation.surgeryAdvice;
  const close = () => {
    save.reset();
    setPicked(undefined);
  };
  return (
    <ConsoleCard title="Surgery advised">
      <TypeAhead
        label={advice ? 'Change to another package' : 'Search packages'}
        searchKey="packages"
        search={searchPackages}
        describe={describeService}
        onPick={(item) => {
          save.reset();
          setPicked(item);
        }}
      />
      {picked && (
        <AdviceForm
          key={picked.id}
          item={picked}
          isSaving={save.isPending}
          onCancel={close}
          onSave={(input) => {
            save.mutate(input, { onSuccess: close });
          }}
        />
      )}
      <ErrorNotice error={save.error ?? remove.error} />
      <EntryList
        emptyText="No surgery advised."
        onRemove={() => {
          remove.mutate();
        }}
        entries={(advice ? [advice] : []).map((entry) => ({
          id: entry.packageServiceId,
          name: entry.packageName,
          content: (
            <>
              <span className="font-medium">{entry.packageName}</span> <EyeTag eye={entry.eye} />,{' '}
              {PRIORITY_LABELS[entry.priority].toLowerCase()}
              {entry.counselorNote && (
                <span className="block text-sm text-muted">{entry.counselorNote}</span>
              )}
            </>
          ),
        }))}
      />
    </ConsoleCard>
  );
}

interface AdviceFormProps {
  readonly item: ServiceItem;
  readonly isSaving: boolean;
  readonly onSave: (input: SurgeryAdviceInput) => void;
  readonly onCancel: () => void;
}

function AdviceForm({ item, isSaving, onSave, onCancel }: AdviceFormProps) {
  const [priority, setPriority] = useState<SurgeryAdviceInput['priority']>('ROUTINE');
  const [note, setNote] = useState('');
  return (
    <PickedItemForm
      item={{ ...item, eyeRelated: true }}
      action="Advise surgery"
      isSaving={isSaving}
      onCancel={onCancel}
      onSubmit={(eye) => {
        if (eye) {
          const counselorNote = note.trim();
          onSave({
            packageServiceId: item.id,
            eye,
            priority,
            ...(counselorNote && { counselorNote }),
          });
        }
      }}
    >
      <ChoiceGroup
        label="Priority"
        options={SURGERY_PRIORITIES}
        labels={PRIORITY_LABELS}
        value={priority}
        onChange={setPriority}
      />
      <div className="min-w-60 flex-1">
        <TextField
          label="Note for the counselor"
          maxLength={500}
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
          }}
        />
      </div>
    </PickedItemForm>
  );
}
