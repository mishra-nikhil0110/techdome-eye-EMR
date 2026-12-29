'use client';

import type { Patient } from '@eye-emr/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';
import { SelectField, TextField } from '@/components/text-field';
import { fieldErrorsOf } from '@/lib/form-data';
import { BirthFields } from './birth-fields';
import { DuplicateWarning } from './duplicate-warning';
import { registerPatient } from './front-office-api';
import { readRegistration } from './read-registration';

export function RegistrationForm({ onReady }: Readonly<{ onReady: (patient: Patient) => void }>) {
  const [formErrors, setFormErrors] = useState<Readonly<Record<string, string>>>({});
  const registration = useMutation({
    mutationFn: registerPatient,
    onSuccess: (result) => {
      if (result.status === 'REGISTERED') {
        onReady(result.patient);
      }
    },
  });
  const errors = { ...fieldErrorsOf(registration.error), ...formErrors };
  const hasFieldErrors = Object.keys(errors).length > 0;

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = readRegistration(new FormData(event.currentTarget));
    setFormErrors(form.errors ?? {});
    if (form.input) {
      registration.mutate(form.input);
    }
  };

  const registerAnyway = () => {
    if (registration.variables) {
      registration.mutate({ ...registration.variables, allowDuplicate: true });
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <RegistrationFields errors={errors} />
      {!hasFieldErrors && <ErrorNotice error={registration.error} />}
      {registration.data?.status === 'POSSIBLE_DUPLICATE' && (
        <DuplicateWarning
          matches={registration.data.matches}
          onChoose={onReady}
          onRegisterAnyway={registerAnyway}
        />
      )}
      <Button type="submit" disabled={registration.isPending}>
        {registration.isPending ? 'Registering...' : 'Register patient'}
      </Button>
    </form>
  );
}

function RegistrationFields({ errors }: Readonly<{ errors: Readonly<Record<string, string>> }>) {
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-4">
      <TextField label="First name" name="firstName" autoComplete="off" error={errors.firstName} />
      <TextField label="Last name" name="lastName" autoComplete="off" error={errors.lastName} />
      <BirthFields error={errors.dateOfBirth} />
      <SelectField label="Gender" name="gender" defaultValue="" error={errors.gender}>
        <option value="" disabled>
          Choose
        </option>
        <option value="MALE">Male</option>
        <option value="FEMALE">Female</option>
        <option value="OTHER">Other</option>
      </SelectField>
      <TextField
        label="Mobile"
        name="mobile"
        inputMode="numeric"
        maxLength={10}
        autoComplete="off"
        error={errors.mobile}
      />
    </div>
  );
}
