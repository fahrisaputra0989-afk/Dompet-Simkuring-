import { type SQLiteDatabase } from 'expo-sqlite';
import { v2 } from './v2';
import { v3 } from './v3';
import { v4 } from './v4';
import { v5 } from './v5';

type Migration = { version: number; sql: string };

// Setiap perubahan skema = satu migrasi baru di bawah. Jangan edit yang lama.
const migrations: Migration[] = [
  {
    version: 1,
    sql: `
      CREATE TABLE wallets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('cash', 'bank', 'ewallet')),
        initial_balance INTEGER NOT NULL DEFAULT 0,
        is_archived INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
        icon TEXT NOT NULL DEFAULT 'pricetag-outline',
        is_default INTEGER NOT NULL DEFAULT 0,
        is_archived INTEGER NOT NULL DEFAULT 0
      );

      INSERT INTO categories (name, type, icon, is_default) VALUES
        ('Gaji', 'income', 'cash-outline', 1),
        ('Bonus', 'income', 'gift-outline', 1),
        ('Lainnya', 'income', 'add-circle-outline', 1),
        ('Makanan', 'expense', 'restaurant-outline', 1),
        ('Transportasi', 'expense', 'bus-outline', 1),
        ('Belanja', 'expense', 'cart-outline', 1),
        ('Tagihan', 'expense', 'receipt-outline', 1),
        ('Hiburan', 'expense', 'game-controller-outline', 1),
        ('Lainnya', 'expense', 'ellipsis-horizontal-outline', 1);
    `,
  },
  { version: 2, sql: v2 },
  { version: 3, sql: v3 },
  { version: 4, sql: v4 },
  { version: 5, sql: v5 },
  { version: 6, sql: "ALTER TABLE savings_goals ADD COLUMN currency TEXT NOT NULL DEFAULT 'IDR';" },
  { version: 7, sql: "ALTER TABLE transactions ADD COLUMN orig_amount REAL; ALTER TABLE transactions ADD COLUMN orig_currency TEXT; ALTER TABLE transactions ADD COLUMN fx_rate REAL;" },
];

export async function migrateDbIfNeeded(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;

  for (const m of migrations) {
    if (m.version > current) {
      await db.withTransactionAsync(async () => {
        await db.execAsync(m.sql);
        await db.execAsync(`PRAGMA user_version = ${m.version}`);
      });
    }
  }
}
