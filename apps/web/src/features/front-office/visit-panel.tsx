'use client';

import type { CreateVisitResult, Patient } from '@eye-emr/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import type { SubmitEvent } from 'react';
import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';
import { SelectField } from '@/components/text-field';
import { fieldErrorsOf, readText } from '@/lib/form-data';
import { describePatient, formatDate, fullName } from '@/lib/format';
import { createVisit, fetchDoctors } from './front-office-api';

export function VisitPanel({ patient }: Readonly<{ patient: Patient }>) {
  const doctors = useQuery({ queryKey: ['doctors'], queryFn: fetchDoctors, staleTime: Infinity });
  const visit = useMutation({ mutationFn: createVisit });

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const doctorId = readText(new FormData(event.currentTarget), 'doctorId');
    visit.mutate({ patientId: patient.id, doctorId });
  };

  return (
    <div className="space-y-5">
      <PatientDetails patient={patient} />
      <form onSubmit={submit} noValidate className="space-y-4">
        <SelectField
          label="Doctor"
          name="doctorId"
          defaultValue=""
          error={fieldErrorsOf(visit.error).doctorId}
        >
          <option value="" disabled>
            Choose a doctor
          </option>
          {doctors.data?.map((doctor) => (
            <option key={doctor.id} value={doctor.id}>
              {doctor.displayName}
            </option>
          ))}
        </SelectField>
        <ErrorNotice error={doctors.error ?? visit.error} />
        <Button type="submit" disabled={visit.isPending}>
          {visit.isPending ? 'Starting...' : "Start today's visit"}
        </Button>
      </form>
      {visit.data && <VisitStarted result={visit.data} />}
    </div>
  );
}

function PatientDetails({ patient }: Readonly<{ patient: Patient }>) {
  const birthDate = formatDate(patient.dateOfBirth);
  return (
    <div>
      <p className="text-xl font-semibold">{fullName(patient)}</p>
      <p className="mt-1 text-muted">{describePatient(patient)}</p>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
        <dt className="text-muted">UHID</dt>
        <dd className="font-medium">{patient.uhid}</dd>
        <dt className="text-muted">Born</dt>
        <dd>{patient.isBirthDateEstimated ? `About ${birthDate}` : birthDate}</dd>
        <dt className="text-muted">Mobile</dt>
        <dd>{patient.mobile}</dd>
      </dl>
    </div>
  );
}

function VisitStarted({ result }: Readonly<{ result: CreateVisitResult }>) {
  const { visit, isNew } = result;
  return (
    <div role="status" className="rounded-md bg-accent-soft p-4">
      <p className="font-medium">
        {isNew ? 'Visit started' : 'This patient already has a visit today'}
      </p>
      <p className="mt-1 text-muted">With {visit.doctorName}</p>
      <Link
        href={`/visits/${visit.id}`}
        className="mt-3 inline-block font-medium text-accent underline"
      >
        Open the visit overview
      </Link>
    </div>
  );
}
