'use client';

import { ageOn, birthDateForAge, hospitalDate } from '@eye-emr/shared';
import { useState } from 'react';
import { TextField } from '@/components/text-field';

const COMPLETE_DATE = /^[12]\d{3}-\d{2}-\d{2}$/;

interface BirthState {
  readonly dateOfBirth: string;
  readonly age: string;
  readonly source: 'dateOfBirth' | 'ageYears';
}

const EMPTY: BirthState = { dateOfBirth: '', age: '', source: 'dateOfBirth' };

const fromDate = (dateOfBirth: string, today: string): BirthState => ({
  dateOfBirth,
  age:
    COMPLETE_DATE.test(dateOfBirth) && dateOfBirth <= today
      ? String(ageOn(dateOfBirth, today))
      : '',
  source: 'dateOfBirth',
});

const fromAge = (text: string, today: string): BirthState => {
  const age = text.replaceAll(/\D/g, '').slice(0, 3);
  return {
    age,
    dateOfBirth: age ? birthDateForAge(Number(age), today) : '',
    source: 'ageYears',
  };
};

export function BirthFields({ error }: Readonly<{ error: string | undefined }>) {
  const [birth, setBirth] = useState(EMPTY);
  const today = hospitalDate(new Date());
  return (
    <>
      <TextField
        label="Date of birth"
        name="dateOfBirth"
        type="date"
        max={today}
        value={birth.dateOfBirth}
        error={error}
        onChange={(event) => {
          setBirth(fromDate(event.target.value, today));
        }}
      />
      <TextField
        label="Age in years"
        name="ageYears"
        inputMode="numeric"
        value={birth.age}
        onChange={(event) => {
          setBirth(fromAge(event.target.value, today));
        }}
      />
      <input type="hidden" name="birthSource" value={birth.source} />
    </>
  );
}
