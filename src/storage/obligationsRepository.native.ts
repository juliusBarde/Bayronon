import * as SQLite from 'expo-sqlite';
import type {
  LegacyTiming,
  NewObligation,
  Obligation,
  ObligationDetails,
  ObligationRecurrence,
  ObligationTiming,
  Weekday,
} from '../models';

const DATABASE_NAME = 'bayronon.db';
const DATABASE_VERSION = 3;

interface ObligationRow extends ObligationDetails {
  id: number;
  dueDate: string | null;
  recurrence: 'daily' | 'weekly' | 'monthly' | 'yearly' | null;
  recurrenceWeekday: number | null;
  recurrenceMonth: number | null;
  recurrenceDay: number | null;
  createdAt: string;
  updatedAt: string;
}

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync(DATABASE_NAME)
      .then(async (database) => {
        await migrateDatabase(database);
        return database;
      })
      .catch((error: unknown) => {
        databasePromise = null;
        throw error;
      });
  }``

  return databasePromise;
}

async function migrateDatabase(database: SQLite.SQLiteDatabase): Promise<void> {
  const versionRow = await database.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion > DATABASE_VERSION) {
    throw new Error(`Database version ${currentVersion} is newer than supported version ${DATABASE_VERSION}.`);
  }

  if (currentVersion === DATABASE_VERSION) {
    return;
  }

  if (![0, 1, 2].includes(currentVersion)) {
    throw new Error(`No database migration exists from version ${currentVersion}.`);
  }

  if (currentVersion === 0) {
    await database.execAsync('PRAGMA journal_mode = WAL');
  }
  await database.withTransactionAsync(async () => {
    if (currentVersion === 0) {
      await database.execAsync(`
        CREATE TABLE obligations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL CHECK (length(trim(name)) > 0),
          amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
          due_date TEXT,
          recurrence TEXT NOT NULL CHECK (recurrence IN ('weekly', 'monthly', 'yearly')),
          category TEXT NOT NULL,
          subcategory TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE INDEX obligations_due_date_idx ON obligations (due_date);
      `);
    }
    if (currentVersion < 2) {
      await database.execAsync(`
        ALTER TABLE obligations ADD COLUMN amount_variability TEXT NOT NULL DEFAULT 'fixed'
          CHECK (amount_variability IN ('fixed', 'variable'));
        ALTER TABLE obligations ADD COLUMN payment_priority TEXT NOT NULL DEFAULT 'cannot_delay'
          CHECK (payment_priority IN ('cannot_delay', 'late_fee', 'can_delay'));
      `);
    }
    if (currentVersion < 3) {
      // SQLite can't relax the recurrence column's constraints in place, so the table is rebuilt.
      await database.execAsync(`
        CREATE TABLE obligations_v3 (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL CHECK (length(trim(name)) > 0),
          amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
          amount_variability TEXT NOT NULL DEFAULT 'fixed'
            CHECK (amount_variability IN ('fixed', 'variable')),
          payment_priority TEXT NOT NULL DEFAULT 'cannot_delay'
            CHECK (payment_priority IN ('cannot_delay', 'late_fee', 'can_delay')),
          due_date TEXT,
          recurrence TEXT CHECK (recurrence IN ('daily', 'weekly', 'monthly', 'yearly')),
          recurrence_weekday INTEGER CHECK (recurrence_weekday BETWEEN 0 AND 6),
          recurrence_month INTEGER CHECK (recurrence_month BETWEEN 1 AND 12),
          recurrence_day INTEGER CHECK (recurrence_day BETWEEN 1 AND 31),
          category TEXT NOT NULL,
          subcategory TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        INSERT INTO obligations_v3
          (id, name, amount_cents, amount_variability, payment_priority, due_date, recurrence, category, subcategory, created_at, updated_at)
        SELECT
          id, name, amount_cents, amount_variability, payment_priority, due_date, recurrence, category, subcategory, created_at, updated_at
        FROM obligations;
        DROP TABLE obligations;
        ALTER TABLE obligations_v3 RENAME TO obligations;
        CREATE INDEX obligations_due_date_idx ON obligations (due_date);
      `);
    }
    await database.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
  });
}

function toTiming(row: ObligationRow): ObligationTiming | LegacyTiming {
  const { dueDate, recurrence, recurrenceWeekday, recurrenceMonth, recurrenceDay } = row;

  switch (recurrence) {
    case null:
      return { dueDate, recurrence: null };
    case 'daily':
      return { dueDate: null, recurrence: { type: 'daily' } };
    case 'weekly':
      if (recurrenceWeekday !== null) {
        return { dueDate: null, recurrence: { type: 'weekly', weekday: recurrenceWeekday as Weekday } };
      }
      break;
    case 'monthly':
      if (recurrenceDay !== null) {
        return { dueDate: null, recurrence: { type: 'monthly', dayOfMonth: recurrenceDay } };
      }
      break;
    case 'yearly':
      if (recurrenceMonth !== null && recurrenceDay !== null) {
        return {
          dueDate: null,
          recurrence: { type: 'yearly', month: recurrenceMonth, dayOfMonth: recurrenceDay },
        };
      }
      break;
  }

  return { dueDate, recurrence: { type: 'legacy', frequency: recurrence } };
}

function toObligation(row: ObligationRow): Obligation {
  return {
    id: row.id,
    name: row.name,
    amountCents: row.amountCents,
    amountVariability: row.amountVariability,
    paymentPriority: row.paymentPriority,
    category: row.category,
    subcategory: row.subcategory,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    ...toTiming(row),
  };
}

export async function listObligations(): Promise<Obligation[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<ObligationRow>(`
    SELECT
      id,
      name,
      amount_cents AS amountCents,
      amount_variability AS amountVariability,
      payment_priority AS paymentPriority,
      due_date AS dueDate,
      recurrence,
      recurrence_weekday AS recurrenceWeekday,
      recurrence_month AS recurrenceMonth,
      recurrence_day AS recurrenceDay,
      category,
      subcategory,
      created_at AS createdAt,
      updated_at AS updatedAt
    FROM obligations
    ORDER BY CASE WHEN due_date IS NULL THEN 1 ELSE 0 END, due_date ASC, id DESC
  `);
  return rows.map(toObligation);
}

/** Values for the recurrence, weekday, month, and day columns, in that order. */
function toRecurrenceValues(recurrence: ObligationRecurrence | null): (string | number | null)[] {
  return [
    recurrence?.type ?? null,
    recurrence?.type === 'weekly' ? recurrence.weekday : null,
    recurrence?.type === 'yearly' ? recurrence.month : null,
    recurrence?.type === 'monthly' || recurrence?.type === 'yearly' ? recurrence.dayOfMonth : null,
  ];
}

export async function createObligation(input: NewObligation): Promise<Obligation> {
  const database = await getDatabase();
  const now = new Date().toISOString();
  const result = await database.runAsync(
    `INSERT INTO obligations
      (name, amount_cents, amount_variability, payment_priority, due_date, recurrence, recurrence_weekday, recurrence_month, recurrence_day, category, subcategory, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.name.trim(),
    input.amountCents,
    input.amountVariability,
    input.paymentPriority,
    input.dueDate,
    ...toRecurrenceValues(input.recurrence),
    input.category,
    input.subcategory,
    now,
    now,
  );

  return {
    ...input,
    id: result.lastInsertRowId,
    name: input.name.trim(),
    createdAt: now,
    updatedAt: now,
  };
}
