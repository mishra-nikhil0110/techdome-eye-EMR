'use client';

import type { AddHistoryInput, NamedItem } from '@eye-emr/shared';
import { useState } from 'react';
import { EntryList } from '@/components/entry-list';
import { ErrorNotice } from '@/components/error-notice';
import { SelectField } from '@/components/text-field';
import { TypeAhead } from '@/components/type-ahead';
import { searchHistory, searchSalts } from '@/features/masters/master-api';
import {
  addAllergy,
  addHistory,
  removeAllergy,
  removeHistory,
  setNoKnownAllergies,
  useWorkupChange,
} from '@/features/workup/workup-api';
import type { WorkupProps } from '@/features/workup/workup-api';

const RELATIONS = ['Mother', 'Father', 'Sibling', 'Grandparent', 'Child'] as const;

const GROUPS = [
  { type: 'OCULAR', label: 'Ocular history' },
  { type: 'SYSTEMIC', label: 'Systemic history' },
  { type: 'FAMILY', label: 'Family history' },
] as const;

export function HistorySection({ workup }: WorkupProps) {
  return (
    <div className="space-y-8">
      <AllergyEditor workup={workup} />
      {GROUPS.map((group) => (
        <HistoryEditor key={group.type} workup={workup} {...group} />
      ))}
    </div>
  );
}

function AllergyEditor({ workup }: WorkupProps) {
  const visitId = workup.visit.id;
  const patientId = workup.patient.id;
  const add = useWorkupChange(visitId, addAllergy(patientId));
  const remove = useWorkupChange(visitId, removeAllergy(patientId));
  const noneKnown = useWorkupChange(visitId, setNoKnownAllergies(patientId));
  return (
    <section className="space-y-3">
      <TypeAhead
        label="Drug allergy, by salt"
        searchKey="salts"
        search={searchSalts}
        onPick={(salt) => {
          add.mutate({ saltId: salt.id });
        }}
      />
      <ErrorNotice error={add.error ?? remove.error ?? noneKnown.error} />
      {workup.allergies.length > 0 ? (
        <EntryList
          emptyText=""
          onRemove={remove.mutate}
          entries={workup.allergies.map((allergy) => ({
            id: allergy.id,
            name: allergy.name,
            content: <span className="font-semibold text-allergy">{allergy.name}</span>,
          }))}
        />
      ) : (
        <label className="flex min-h-9 w-fit items-center gap-2">
          <input
            type="checkbox"
            className="size-5 accent-accent"
            checked={workup.noKnownDrugAllergies}
            disabled={noneKnown.isPending}
            onChange={(event) => {
              noneKnown.mutate(event.target.checked);
            }}
          />
          No known drug allergies (NKDA)
        </label>
      )}
    </section>
  );
}

interface HistoryEditorProps extends WorkupProps {
  readonly type: AddHistoryInput['type'];
  readonly label: string;
}

function HistoryEditor({ workup, type, label }: HistoryEditorProps) {
  const visitId = workup.visit.id;
  const patientId = workup.patient.id;
  const [relation, setRelation] = useState<string>(RELATIONS[0]);
  const add = useWorkupChange(visitId, addHistory(patientId));
  const remove = useWorkupChange(visitId, removeHistory(patientId));
  const isFamily = type === 'FAMILY';

  const pick = (item: NamedItem) => {
    add.mutate({ type, condition: item.name, ...(isFamily && { relation }) });
  };

  return (
    <section className="space-y-3">
      <div className="flex gap-4">
        {isFamily && (
          <div className="w-40">
            <SelectField
              label="Relation"
              value={relation}
              onChange={(event) => {
                setRelation(event.target.value);
              }}
            >
              {RELATIONS.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </SelectField>
          </div>
        )}
        <div className="flex-1">
          <TypeAhead label={label} searchKey={type} search={searchHistory(type)} onPick={pick} />
        </div>
      </div>
      <ErrorNotice error={add.error ?? remove.error} />
      <EntryList
        emptyText="Nothing recorded."
        onRemove={remove.mutate}
        entries={workup.history
          .filter((entry) => entry.type === type)
          .map((entry) => ({
            id: entry.id,
            name: entry.condition,
            content: entry.relation ? `${entry.condition} (${entry.relation})` : entry.condition,
          }))}
      />
    </section>
  );
}
