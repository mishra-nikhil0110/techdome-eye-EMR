import { ApiRequestError } from './api-client';

export const readText = (form: FormData, name: string): string => {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
};

export const fieldErrorsOf = (error: Error | null): Readonly<Record<string, string>> =>
  error instanceof ApiRequestError ? error.fields : {};
