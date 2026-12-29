'use client';

import type { Patient } from '@eye-emr/shared';
import { useState } from 'react';
import { Button } from '@/components/button';
import { PatientFinder } from './patient-finder';
import { RegistrationForm } from './registration-form';
import { VisitPanel } from './visit-panel';

export function FrontOfficeConsole() {
  const [patient, setPatient] = useState<Patient>();
  const [formNumber, setFormNumber] = useState(0);

  const choose = (chosen: Patient) => {
    setPatient(chosen);
    setFormNumber((current) => current + 1);
  };

  return (
    <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(20rem,1fr)] items-start gap-8">
      <section className="space-y-7">
        <h1 className="text-2xl font-semibold">Front office</h1>
        <PatientFinder emptyText="No patient found. Register them below." onChoose={choose} />
        <div className="border-t border-line pt-6">
          <h2 className="mb-4 text-lg font-semibold">Register a new patient</h2>
          <RegistrationForm key={formNumber} onReady={choose} />
        </div>
      </section>
      <aside
        aria-label="Selected patient"
        className="sticky top-7 rounded-lg border border-line bg-surface p-6"
      >
        {patient ? (
          <>
            <VisitPanel key={patient.id} patient={patient} />
            <Button
              variant="secondary"
              className="mt-6"
              onClick={() => {
                setPatient(undefined);
              }}
            >
              Next patient
            </Button>
          </>
        ) : (
          <p className="text-muted">Find or register a patient to start their visit.</p>
        )}
      </aside>
    </div>
  );
}
