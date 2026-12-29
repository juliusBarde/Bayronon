import * as SQLite from 'expo-sqlite';
import type {
  Bill,
  LegacyTiming,
  NewObligation,
  Obligation,
  ObligationDetails,
  ObligationRecurrence,
  ObligationTiming,
  ResolvedStatus,
  SavedOccurrence,
  Weekday,
} from '../models';
import { getMonthsBetween, getNextOccurrence } from '../utils/recurrence';

const DATABASE_NAME = 'bayronon.db';
const DATABASE_VERSION = 5;

interface ObligationRow extends ObligationDetails {
  id: number;
  dueDate: string | null;
  recurrence: 'daily' | 'weekly' | 'monthly' | 'yearly' | null;
  recurrenceWeekday: number | null;
  recurrenceMonth: number | null;
  recurrenceDay: number | null;
  firstDueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync(DATABASE_NAME)
      .then(async (database) => {
        await migrateDatabase(database);
        await database.execAsync('PRAGMA foreign_keys = ON');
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

  // Version 4 only shipped in development builds, with an unused payments table that is left in place.
  if (![0, 1, 2, 3, 4].includes(currentVersion)) {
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
    await database.execAsync(`
      ALTER TABLE obligations ADD COLUMN first_due_date TEXT;
      CREATE TABLE obligation_occurrences (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        obligation_id INTEGER NOT NULL REFERENCES obligations (id) ON DELETE CASCADE,
        sequence_number INTEGER NOT NULL CHECK (sequence_number >= 1),
        due_date TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('paid', 'skipped')),
        paid_at TEXT,
        CHECK ((status = 'paid') = (paid_at IS NOT NULL)),
        UNIQUE (obligation_id, due_date)
      );
    `);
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
  const timing = toTiming(row);
  // Monthly obligations saved before first_due_date existed derive it from their creation date.
  const firstDueDate =
    row.firstDueDate ??
    (timing.recurrence?.type === 'monthly' ? getNextOccurrence(timing.recurrence, new Date(row.createdAt)) : null);

  return {
    id: row.id,
    name: row.name,
    amountCents: row.amountCents,
    amountVariability: row.amountVariability,
    paymentPriority: row.paymentPriority,
    category: row.category,
    subcategory: row.subcategory,
    firstDueDate,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    ...timing,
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
      first_due_date AS firstDueDate,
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
  const today = new Date();
  const now = today.toISOString();
  const { recurrence } = input;
  const firstDueDate = recurrence?.type === 'monthly' ? getNextOccurrence(recurrence, today) : null;
  const result = await database.runAsync(
    `INSERT INTO obligations
      (name, amount_cents, amount_variability, payment_priority, due_date, recurrence, recurrence_weekday, recurrence_month, recurrence_day, first_due_date, category, subcategory, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.name.trim(),
    input.amountCents,
    input.amountVariability,
    input.paymentPriority,
    input.dueDate,
    ...toRecurrenceValues(recurrence),
    firstDueDate,
    input.category,
    input.subcategory,
    now,
    now,
  );

  return {
    ...input,
    id: result.lastInsertRowId,
    name: input.name.trim(),
    firstDueDate,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateObligation(obligation: Obligation, input: NewObligation): Promise<Obligation> {
  const database = await getDatabase();
  const today = new Date();
  const now = today.toISOString();
  const name = input.name.trim();

  // Keep the original anchor unless the new due day falls before it.
  let { firstDueDate } = obligation;
  let addedMonths = 0;
  if (input.recurrence?.type === 'monthly') {
    const next = getNextOccurrence(input.recurrence, today);
    if (firstDueDate === null || next < firstDueDate) {
      addedMonths = firstDueDate === null ? 0 : getMonthsBetween(next, firstDueDate);
      firstDueDate = next;
    }
  }

  await database.withTransactionAsync(async () => {
    const { changes } = await database.runAsync(
      `UPDATE obligations SET
        name = ?, amount_cents = ?, amount_variability = ?, payment_priority = ?, due_date = ?,
        recurrence = ?, recurrence_weekday = ?, recurrence_month = ?, recurrence_day = ?,
        first_due_date = ?, category = ?, subcategory = ?, updated_at = ?
       WHERE id = ?`,
      name,
      input.amountCents,
      input.amountVariability,
      input.paymentPriority,
      input.dueDate,
      ...toRecurrenceValues(input.recurrence),
      firstDueDate,
      input.category,
      input.subcategory,
      now,
      obligation.id,
    );
    if (changes !== 1) {
      throw new Error('This obligation no longer exists.');
    }
    if (addedMonths > 0) {
      await database.runAsync(
        'UPDATE obligation_occurrences SET sequence_number = sequence_number + ? WHERE obligation_id = ?',
        addedMonths,
        obligation.id,
      );
    }
  });

  return { ...input, id: obligation.id, name, firstDueDate, createdAt: obligation.createdAt, updatedAt: now };
}

/** Saved occurrences are removed with the obligation by ON DELETE CASCADE. */
export async function deleteObligation(id: number): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM obligations WHERE id = ?', id);
}

const OCCURRENCE_COLUMNS = `
  id,
  obligation_id AS obligationId,
  sequence_number AS sequenceNumber,
  due_date AS dueDate,
  status,
  paid_at AS paidAt
`;

export async function listOccurrences(): Promise<SavedOccurrence[]> {
  const database = await getDatabase();
  return database.getAllAsync<SavedOccurrence>(`SELECT ${OCCURRENCE_COLUMNS} FROM obligation_occurrences`);
}

/** Saves a bill as paid or skipped. If it was already saved, the stored occurrence is kept and returned. */
export async function saveOccurrence(bill: Bill, status: ResolvedStatus): Promise<SavedOccurrence> {
  const database = await getDatabase();
  await database.runAsync(
    `INSERT INTO obligation_occurrences (obligation_id, sequence_number, due_date, status, paid_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (obligation_id, due_date) DO NOTHING`,
    bill.obligationId,
    bill.sequenceNumber,
    bill.dueDate,
    status,
    status === 'paid' ? new Date().toISOString() : null,
  );

  const occurrence = await database.getFirstAsync<SavedOccurrence>(
    `SELECT ${OCCURRENCE_COLUMNS} FROM obligation_occurrences WHERE obligation_id = ? AND due_date = ?`,
    bill.obligationId,
    bill.dueDate,
  );
  if (!occurrence) {
    throw new Error('The bill was not found after saving.');
  }
  return occurrence;
}
