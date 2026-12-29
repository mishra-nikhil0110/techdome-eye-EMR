import { saveMedicineSchema, saveServiceSchema } from './admin';

const service = {
  code: 'ABC',
  name: 'A test',
  department: 'OPD',
  category: 'PROCEDURE',
  type: 'ALL',
  eyeRelated: false,
  rateEditable: false,
  isActive: true,
  maxDiscountBps: 1_000,
  ratesPaise: { GENERAL: 100, TWIN: 100, PRIVATE: 100, DELUXE: 100 },
};

it('needs a rate for every bed category', () => {
  expect(saveServiceSchema.safeParse(service).success).toBe(true);
  const ratesPaise = { GENERAL: 100 };
  expect(saveServiceSchema.safeParse({ ...service, ratesPaise }).success).toBe(false);
});

it('needs at least one salt, because allergies are checked by salt', () => {
  const result = saveMedicineSchema.safeParse({
    name: 'Test drops',
    eyeRelated: true,
    isActive: true,
    saltIds: [],
    defaultDose: '1 drop',
    defaultFrequency: 'QID',
    defaultDays: 7,
  });
  expect(result.success).toBe(false);
});
