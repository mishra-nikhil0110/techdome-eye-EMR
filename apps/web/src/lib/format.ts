import { HOSPITAL_TIME_ZONE } from '@eye-emr/shared';
import type { Patient } from '@eye-emr/shared';

const MINUTE_MS = 60_000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: HOSPITAL_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
});

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const GENDER_LABELS: Readonly<Record<Patient['gender'], string>> = {
  MALE: 'Male',
  FEMALE: 'Female',
  OTHER: 'Other',
};

export const formatTime = (instant: string): string => timeFormatter.format(new Date(instant));
export const formatDate = (date: string): string => dateFormatter.format(new Date(date));
export const fullName = (patient: Patient): string => `${patient.firstName} ${patient.lastName}`;

export const describePatient = (patient: Patient): string =>
  `${GENDER_LABELS[patient.gender]}, ${String(patient.ageYears)} years`;

export const minutesBetween = (start: string, end: string): number =>
  Math.max(0, Math.floor((Date.parse(end) - Date.parse(start)) / MINUTE_MS));

export function formatWait(minutes: number): string {
  if (minutes < MINUTES_PER_HOUR) {
    return `${String(minutes)} min`;
  }
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  if (hours >= HOURS_PER_DAY) {
    return `${String(Math.floor(hours / HOURS_PER_DAY))} d ${String(hours % HOURS_PER_DAY)} h`;
  }
  return `${String(hours)} h ${String(minutes % MINUTES_PER_HOUR)} min`;
}
