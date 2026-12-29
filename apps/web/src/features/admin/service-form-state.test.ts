import type { AdminService, SaveServiceInput } from '@eye-emr/shared';
import { hasAllRates, toServiceForm, toServiceInput } from './service-form-state';

const input: SaveServiceInput = {
  code: 'OCT',
  name: 'OCT Retina',
  department: 'Imaging',
  category: 'INVESTIGATION',
  type: 'ALL',
  eyeRelated: true,
  rateEditable: false,
  isActive: true,
  maxDiscountBps: 1_000,
  ratesPaise: { GENERAL: 250_000, TWIN: 250_050, PRIVATE: 0, DELUXE: 250_000 },
};
const service: AdminService = { ...input, id: 'oct', isDefault: true };

it('keeps every rate exact between paise and the form', () => {
  expect(toServiceInput(toServiceForm(service))).toEqual(input);
});

it('asks for every rate on a new service', () => {
  expect(hasAllRates(toServiceForm(undefined))).toBe(false);
  expect(hasAllRates(toServiceForm(service))).toBe(true);
});
