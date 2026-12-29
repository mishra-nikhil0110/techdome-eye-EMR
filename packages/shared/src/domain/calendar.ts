import type { DURATION_UNITS } from '../enums';

export type DurationUnit = (typeof DURATION_UNITS)[number];

export interface Duration {
  readonly value: number;
  readonly unit: DurationUnit;
}

export const HOSPITAL_TIME_ZONE = 'Asia/Kolkata';
export const DEFAULT_REVIEW: Duration = { value: 1, unit: 'W' };

const DAYS_PER_WEEK = 7;
const MONTHS_PER_YEAR = 12;
const SUNDAY = 0;
const FINANCIAL_YEAR_FIRST_MONTH = 4;
const SEQUENCE_DIGITS = 4;

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: HOSPITAL_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export const hospitalDate = (instant: Date): string => dateFormatter.format(instant);

export function addDuration(date: string, { value, unit }: Duration): string {
  switch (unit) {
    case 'D':
      return addDays(date, value);
    case 'W':
      return addDays(date, value * DAYS_PER_WEEK);
    case 'M':
      return addMonths(date, value);
    case 'Y':
      return addMonths(date, value * MONTHS_PER_YEAR);
  }
}

export const startDateOf = (today: string, { value, unit }: Duration): string =>
  addDuration(today, { value: -value, unit });

export function nextWorkingDay(today: string, holidays: ReadonlySet<string>): string {
  let candidate = addDays(today, 1);
  while (!isWorkingDay(candidate, holidays)) {
    candidate = addDays(candidate, 1);
  }
  return candidate;
}

export const isWorkingDay = (date: string, holidays: ReadonlySet<string>): boolean =>
  toUtc(date).getUTCDay() !== SUNDAY && !holidays.has(date);

export function ageOn(dateOfBirth: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(dateOfBirth.slice(0, 4));
  const hadBirthday = today.slice(5) >= dateOfBirth.slice(5);
  return hadBirthday ? years : years - 1;
}

export const birthDateForAge = (ageYears: number, today: string): string =>
  startDateOf(today, { value: ageYears, unit: 'Y' });

export function financialYearOf(date: string): string {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  const startYear = month >= FINANCIAL_YEAR_FIRST_MONTH ? year : year - 1;
  return `${twoDigits(startYear)}-${twoDigits(startYear + 1)}`;
}

export const formatSeriesNumber = (series: string, year: string, sequence: number): string =>
  `${series}/${year}/${String(sequence).padStart(SEQUENCE_DIGITS, '0')}`;

function addDays(date: string, days: number): string {
  const result = toUtc(date);
  result.setUTCDate(result.getUTCDate() + days);
  return toIsoDate(result);
}

function addMonths(date: string, months: number): string {
  const source = toUtc(date);
  const result = new Date(Date.UTC(source.getUTCFullYear(), source.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0));
  result.setUTCDate(Math.min(source.getUTCDate(), lastDay.getUTCDate()));
  return toIsoDate(result);
}

const toUtc = (date: string): Date => new Date(`${date}T00:00:00.000Z`);
const toIsoDate = (date: Date): string => date.toISOString().slice(0, 10);
const twoDigits = (year: number): string => String(year % 100).padStart(2, '0');

export const hospitalInstant = (date: string, time: string): Date =>
  new Date(`${date}T${time}:00+05:30`);
