import { BED_CATEGORIES } from '@eye-emr/shared';
import type { AdminService, BedCategory, SaveRatesInput, SaveServiceInput } from '@eye-emr/shared';
import { formatRupees, parseRupees } from '@/features/billing/rupees';

export interface RatesForm {
  readonly maxDiscountBps: number;
  readonly rates: Readonly<Record<BedCategory, string>>;
}

export interface ServiceForm extends RatesForm, Omit<SaveServiceInput, keyof SaveRatesInput> {}

const mapRates = <T>(read: (bed: BedCategory) => T): Record<BedCategory, T> => ({
  GENERAL: read('GENERAL'),
  TWIN: read('TWIN'),
  PRIVATE: read('PRIVATE'),
  DELUXE: read('DELUXE'),
});

export const toRatesForm = (service: AdminService): RatesForm => ({
  maxDiscountBps: service.maxDiscountBps,
  rates: mapRates((bed) => formatRupees(service.ratesPaise[bed])),
});

export const toRatesInput = ({ maxDiscountBps, rates }: RatesForm): SaveRatesInput => ({
  maxDiscountBps,
  ratesPaise: mapRates((bed) => parseRupees(rates[bed])),
});

export const hasAllRates = ({ rates }: RatesForm): boolean =>
  BED_CATEGORIES.every((bed) => rates[bed] !== '');

const EMPTY: ServiceForm = {
  code: '',
  name: '',
  department: '',
  category: 'INVESTIGATION',
  type: 'ALL',
  eyeRelated: false,
  rateEditable: false,
  isActive: true,
  maxDiscountBps: 0,
  rates: mapRates(() => ''),
};

export function toServiceForm(service: AdminService | undefined): ServiceForm {
  if (!service) {
    return EMPTY;
  }
  const { code, name, department, category, type, eyeRelated, rateEditable, isActive } = service;
  return {
    code,
    name,
    department,
    category,
    type,
    eyeRelated,
    rateEditable,
    isActive,
    ...toRatesForm(service),
  };
}

export const toServiceInput = ({ rates, maxDiscountBps, ...details }: ServiceForm) => ({
  ...details,
  ...toRatesInput({ rates, maxDiscountBps }),
});
