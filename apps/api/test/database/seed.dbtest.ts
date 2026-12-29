import { and, asc, eq, ilike } from 'drizzle-orm';
import type { DatabaseConnection } from '../../src/database/database';
import * as schema from '../../src/database/schema';
import { loadSeed } from '../../src/database/seed/load-seed';
import { seedDatabase } from '../../src/database/seed/seed-database';
import { createTestDatabase } from './test-database';

describe('schema and seed', () => {
  let connection: DatabaseConnection;

  beforeAll(async () => {
    connection = await createTestDatabase();
    await seedDatabase(connection.db, loadSeed(), 'hash');
  });

  afterAll(async () => {
    await connection.close();
  });

  const userId = async (): Promise<string> => {
    const [user] = await connection.db.select().from(schema.users).limit(1);
    return user?.id ?? '';
  };

  const newPatient = async (): Promise<string> => {
    const author = await userId();
    const [patient] = await connection.db
      .insert(schema.patients)
      .values({
        firstName: 'Test',
        lastName: 'Patient',
        gender: 'MALE',
        dateOfBirth: '1968-03-14',
        mobile: '9000000001',
        createdBy: author,
        updatedBy: author,
      })
      .returning();
    return patient?.id ?? '';
  };

  it('loads every item once, even when run again', async () => {
    await seedDatabase(connection.db, loadSeed(), 'hash');
    const seed = loadSeed();
    await expect(connection.db.$count(schema.users)).resolves.toBe(7);
    await expect(connection.db.$count(schema.services)).resolves.toBe(seed.services.length);
    await expect(connection.db.$count(schema.rateListItems)).resolves.toBe(
      seed.services.length * 4,
    );
    await expect(connection.db.$count(schema.otSlots)).resolves.toBe(16);
  });

  it('keeps an admin price change when seeded again', async () => {
    const [oct] = await connection.db
      .select()
      .from(schema.services)
      .where(eq(schema.services.code, 'OCT'));
    const isOctGeneral = and(
      eq(schema.rateListItems.serviceId, oct?.id ?? ''),
      eq(schema.rateListItems.bedCategory, 'GENERAL'),
    );
    await connection.db
      .update(schema.rateListItems)
      .set({ ratePaise: 270_000 })
      .where(isOctGeneral);
    await seedDatabase(connection.db, loadSeed(), 'hash');
    const [rate] = await connection.db.select().from(schema.rateListItems).where(isOctGeneral);
    expect(rate?.ratePaise).toBe(270_000);
  });

  it('sets the new password when seeded again', async () => {
    await seedDatabase(connection.db, loadSeed(), 'new-hash');
    const rows = await connection.db.select({ hash: schema.users.passwordHash }).from(schema.users);
    expect(new Set(rows.map((row) => row.hash))).toEqual(new Set(['new-hash']));
  });

  it('holds the complaints the evaluator searches for', async () => {
    const rows = await connection.db
      .select({ name: schema.complaints.name })
      .from(schema.complaints)
      .where(ilike(schema.complaints.name, '%vision%'))
      .orderBy(asc(schema.complaints.name));
    expect(rows.map((row) => row.name)).toEqual([
      'Blurry vision for distance',
      'Blurry vision for near',
      'Diminished vision',
      'Vision fluctuation',
    ]);
  });

  it('blocks service codes that differ only by case or spaces', async () => {
    const duplicate = {
      code: ' o c t',
      name: 'Another scan',
      department: 'Diagnostics',
      category: 'INVESTIGATION',
      type: 'OPD',
      eyeRelated: true,
    } as const;
    await expect(connection.db.insert(schema.services).values(duplicate)).rejects.toMatchObject({
      cause: { constraint: 'services_code_unique' },
    });
  });

  it('allows one visit per patient per day', async () => {
    const author = await userId();
    const visit = {
      patientId: await newPatient(),
      doctorId: author,
      visitDate: '2026-12-04',
      createdBy: author,
      updatedBy: author,
    };
    await connection.db.insert(schema.visits).values(visit);
    await expect(connection.db.insert(schema.visits).values(visit)).rejects.toMatchObject({
      cause: { constraint: 'visits_patient_day_unique' },
    });
  });

  it('gives each patient a different UHID', async () => {
    await newPatient();
    await newPatient();
    const rows = await connection.db.select({ uhid: schema.patients.uhid }).from(schema.patients);
    expect(new Set(rows.map((row) => row.uhid)).size).toBe(rows.length);
  });

  it('never lets an advance go below zero', async () => {
    const author = await userId();
    const receipt = {
      number: 'AR/26-27/0001',
      patientId: await newPatient(),
      amountPaise: 1_000,
      availablePaise: -1,
      payMode: 'CASH',
      createdBy: author,
      updatedBy: author,
    } as const;
    await expect(
      connection.db.insert(schema.advanceReceipts).values(receipt),
    ).rejects.toMatchObject({ cause: { constraint: 'advance_receipts_available_range' } });
  });
});
