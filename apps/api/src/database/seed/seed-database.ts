import { BED_CATEGORIES } from '@eye-emr/shared';
import type { Database } from '../database';
import {
  complaints,
  diagnoses,
  historyConditions,
  holidays,
  medicineSalts,
  medicines,
  otSlots,
  rateListItems,
  salts,
  services,
  users,
} from '../schema';
import type { SeedData } from './seed-schema';

type Executor = Pick<Database, 'insert' | 'select'>;

const PAISE_PER_RUPEE = 100;
const BPS_PER_PERCENT = 100;

export async function seedDatabase(
  db: Database,
  data: SeedData,
  passwordHash: string,
): Promise<void> {
  await db.transaction(async (tx) => {
    await seedUsers(tx, data, passwordHash);
    await seedClinicalMasters(tx, data);
    await seedMedicines(tx, data);
    await seedServices(tx, data);
    await seedCalendar(tx, data);
  });
}

async function seedUsers(db: Executor, data: SeedData, passwordHash: string): Promise<void> {
  const rows = data.users.map((user) => ({ ...user, passwordHash }));
  await db
    .insert(users)
    .values(rows)
    .onConflictDoUpdate({ target: users.username, set: { passwordHash } });
}

async function seedClinicalMasters(db: Executor, data: SeedData): Promise<void> {
  await db.insert(complaints).values(data.complaints).onConflictDoNothing();
  await db.insert(diagnoses).values(data.diagnoses).onConflictDoNothing();
  await db.insert(historyConditions).values(data.historyConditions).onConflictDoNothing();
}

async function seedMedicines(db: Executor, data: SeedData): Promise<void> {
  const saltRows = data.salts.map((name) => ({ name }));
  await db.insert(salts).values(saltRows).onConflictDoNothing();
  const medicineRows = data.medicines.map(({ salts: _salts, ...medicine }) => medicine);
  await db.insert(medicines).values(medicineRows).onConflictDoNothing();
  const saltIds = toIdMap(await db.select({ key: salts.name, id: salts.id }).from(salts));
  const medicineIds = toIdMap(
    await db.select({ key: medicines.name, id: medicines.id }).from(medicines),
  );
  const links = data.medicines.flatMap((medicine) =>
    medicine.salts.map((salt) => ({
      medicineId: requireId(medicineIds, medicine.name),
      saltId: requireId(saltIds, salt),
    })),
  );
  await db.insert(medicineSalts).values(links).onConflictDoNothing();
}

async function seedServices(db: Executor, data: SeedData): Promise<void> {
  const serviceRows = data.services.map(
    ({ ratesInRupees: _rates, maxDiscountPct, ...service }) => ({
      ...service,
      maxDiscountBps: Math.round(maxDiscountPct * BPS_PER_PERCENT),
    }),
  );
  await db.insert(services).values(serviceRows).onConflictDoNothing();
  const serviceIds = toIdMap(
    await db.select({ key: services.code, id: services.id }).from(services),
  );
  const rates = data.services.flatMap((service) =>
    BED_CATEGORIES.map((bedCategory) => ({
      serviceId: requireId(serviceIds, service.code),
      bedCategory,
      ratePaise: service.ratesInRupees[bedCategory] * PAISE_PER_RUPEE,
    })),
  );
  await db.insert(rateListItems).values(rates).onConflictDoNothing();
}

async function seedCalendar(db: Executor, data: SeedData): Promise<void> {
  await db.insert(holidays).values(data.holidays).onConflictDoNothing();
  const slots = data.theatres.flatMap((theatre) =>
    data.slotTimes.map((startTime) => ({ theatre, startTime })),
  );
  await db.insert(otSlots).values(slots).onConflictDoNothing();
}

function toIdMap(rows: readonly { key: string; id: string }[]): ReadonlyMap<string, string> {
  return new Map(rows.map((row) => [row.key, row.id]));
}

function requireId(ids: ReadonlyMap<string, string>, key: string): string {
  const id = ids.get(key);
  if (!id) {
    throw new Error(`Seed data refers to an unknown item: ${key}`);
  }
  return id;
}
