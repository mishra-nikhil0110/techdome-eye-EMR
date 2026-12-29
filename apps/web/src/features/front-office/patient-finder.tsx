'use client';

import type { Patient } from '@eye-emr/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ErrorNotice } from '@/components/error-notice';
import { TextField } from '@/components/text-field';
import { PatientRow } from '@/features/patient/patient-row';
import { TYPE_AHEAD_DELAY_MS, useDebouncedValue } from '@/lib/use-debounced-value';
import { searchPatients } from './front-office-api';

const MIN_QUERY_LENGTH = 2;

interface PatientFinderProps {
  readonly emptyText: string;
  readonly onChoose: (patient: Patient) => void;
}

export function PatientFinder({ emptyText, onChoose }: PatientFinderProps) {
  const [text, setText] = useState('');
  const query = useDebouncedValue(text.trim(), TYPE_AHEAD_DELAY_MS);
  const search = useQuery({
    queryKey: ['patient-search', query],
    queryFn: ({ signal }) => searchPatients(query, signal),
    enabled: query.length >= MIN_QUERY_LENGTH,
  });

  return (
    <div className="space-y-3">
      <TextField
        label="Find a patient"
        type="search"
        placeholder="Name, UHID or mobile"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
      />
      <ErrorNotice error={search.error} />
      {search.data?.length === 0 && <p className="text-muted">{emptyText}</p>}
      {search.data && search.data.length > 0 && (
        <ul className="divide-y divide-line rounded-md border border-line bg-surface">
          {search.data.map((patient) => (
            <li key={patient.id}>
              <PatientRow patient={patient} onChoose={onChoose} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
