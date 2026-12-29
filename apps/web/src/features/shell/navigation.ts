import { ROLES } from '@eye-emr/shared';
import type { Role } from '@eye-emr/shared';

export interface NavigationItem {
  readonly path: string;
  readonly label: string;
  readonly roles: readonly Role[];
}

export const NAVIGATION: readonly NavigationItem[] = [
  { path: '/queue', label: 'Queue', roles: ROLES },
  { path: '/front-office', label: 'Front office', roles: ['FRONT_OFFICE'] },
  { path: '/optometrist', label: 'Optometrist', roles: ['OPTOMETRIST'] },
  { path: '/doctor', label: 'Doctor', roles: ['DOCTOR'] },
  { path: '/counselor', label: 'Counselor', roles: ['COUNSELOR'] },
  { path: '/billing', label: 'Billing', roles: ['BILLING'] },
  { path: '/admin', label: 'Masters', roles: ['ADMIN'] },
];

const HOME_PATHS: Readonly<Record<Role, string>> = {
  FRONT_OFFICE: '/front-office',
  OPTOMETRIST: '/optometrist',
  DOCTOR: '/doctor',
  COUNSELOR: '/counselor',
  BILLING: '/billing',
  ADMIN: '/admin',
};

const ROLE_LABELS: Readonly<Record<Role, string>> = {
  FRONT_OFFICE: 'Front office',
  OPTOMETRIST: 'Optometrist',
  DOCTOR: 'Doctor',
  COUNSELOR: 'Counselor',
  BILLING: 'Billing',
  ADMIN: 'Admin',
};

export const homePathFor = (role: Role): string => HOME_PATHS[role];
export const roleLabel = (role: Role): string => ROLE_LABELS[role];

export const navigationFor = (role: Role): readonly NavigationItem[] =>
  NAVIGATION.filter((item) => item.roles.includes(role));

export const findSection = (pathname: string): NavigationItem | undefined =>
  NAVIGATION.find((item) => pathname === item.path || pathname.startsWith(`${item.path}/`));

export const canOpen = (role: Role, pathname: string): boolean =>
  findSection(pathname)?.roles.includes(role) ?? true;

const VISIT_CONSOLES: Readonly<Partial<Record<Role, string>>> = {
  OPTOMETRIST: '/optometrist',
  DOCTOR: '/doctor',
  COUNSELOR: '/counselor',
  BILLING: '/billing',
};

export const visitPathFor = (role: Role | undefined, visitId: string): string =>
  `${(role && VISIT_CONSOLES[role]) ?? '/visits'}/${visitId}`;
