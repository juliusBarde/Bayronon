import * as SQLite from 'expo-sqlite';
import type { NewObligation, Obligation } from '../models';

const DATABASE_NAME = 'bayronon.db';
const DATABASE_VERSION = 2;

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

  if (currentVersion !== 0 && currentVersion !== 1) {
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
    await database.execAsync(`
      ALTER TABLE obligations ADD COLUMN amount_variability TEXT NOT NULL DEFAULT 'fixed'
        CHECK (amount_variability IN ('fixed', 'variable'));
      ALTER TABLE obligations ADD COLUMN payment_priority TEXT NOT NULL DEFAULT 'cannot_delay'
        CHECK (payment_priority IN ('cannot_delay', 'late_fee', 'can_delay'));
    `);
    await database.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
  });
}

export async function listObligations(): Promise<Obligation[]> {
  const database = await getDatabase();
  return database.getAllAsync<Obligation>(`
    SELECT
      id,
      name,
      amount_cents AS amountCents,
      amount_variability AS amountVariability,
      payment_priority AS paymentPriority,
      due_date AS dueDate,
      recurrence,
      category,
      subcategory,
      created_at AS createdAt,
      updated_at AS updatedAt
    FROM obligations
    ORDER BY CASE WHEN due_date IS NULL THEN 1 ELSE 0 END, due_date ASC, id DESC
  `);
}

export async function createObligation(input: NewObligation): Promise<Obligation> {
  const database = await getDatabase();
  const now = new Date().toISOString();
  const result = await database.runAsync(
    `INSERT INTO obligations
      (name, amount_cents, amount_variability, payment_priority, due_date, recurrence, category, subcategory, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.name.trim(),
    input.amountCents,
    input.amountVariability,
    input.paymentPriority,
    input.dueDate,
    input.recurrence,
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
