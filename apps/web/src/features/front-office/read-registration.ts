import { registerPatientSchema } from '@eye-emr/shared';
import type { RegisterPatientInput } from '@eye-emr/shared';
import { readText } from '@/lib/form-data';

type FieldErrors = Readonly<Record<string, string>>;

export type RegistrationForm =
  | { readonly input: RegisterPatientInput; readonly errors?: undefined }
  | { readonly input?: undefined; readonly errors: FieldErrors };

export function readRegistration(form: FormData): RegistrationForm {
  const result = registerPatientSchema.safeParse({
    firstName: readText(form, 'firstName'),
    lastName: readText(form, 'lastName'),
    gender: readText(form, 'gender'),
    mobile: readText(form, 'mobile'),
    ...readBirth(form),
  });
  if (result.success) {
    return { input: result.data };
  }
  const entries = result.error.issues.map(
    (issue) => [issue.path.join('.'), issue.message] as const,
  );
  const birthMessage = entries.find(([field]) => field === 'ageYears')?.[1];
  return {
    errors: {
      ...Object.fromEntries(entries),
      ...(birthMessage && { dateOfBirth: 'Enter an age from 0 to 120' }),
    },
  };
}

function readBirth(form: FormData): object {
  if (readText(form, 'birthSource') === 'ageYears') {
    const age = readText(form, 'ageYears');
    return age ? { ageYears: Number(age) } : {};
  }
  const dateOfBirth = readText(form, 'dateOfBirth');
  return dateOfBirth ? { dateOfBirth } : {};
}
