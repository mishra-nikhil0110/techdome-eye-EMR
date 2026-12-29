import { sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { bigint, boolean, integer, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import { users } from './identity';

export const primaryId = () => uuid().primaryKey().defaultRandom();
export const paise = () => bigint({ mode: 'number' });

export const authorship = () => ({
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  createdBy: uuid()
    .notNull()
    .references(() => users.id),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedBy: uuid()
    .notNull()
    .references(() => users.id),
});

export const softDelete = () => ({ deletedAt: timestamp({ withTimezone: true }) });
export const version = () => ({ version: integer().notNull().default(1) });

export const masterItem = () => ({
  id: primaryId(),
  name: text().notNull(),
  eyeRelated: boolean().notNull(),
  isDefault: boolean().notNull().default(false),
  isActive: boolean().notNull().default(true),
});

export const normalized = (column: AnyPgColumn): SQL =>
  sql`lower(regexp_replace(${column}, '\\s', '', 'g'))`;
