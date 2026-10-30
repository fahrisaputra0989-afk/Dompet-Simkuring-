import { type SQLiteDatabase } from 'expo-sqlite';

export type MonthSummary = { income: number; expense: number };

// Transfer sengaja tidak dihitung: bukan pemasukan dan bukan pengeluaran.
export async function getMonthSummary(
  db: SQLiteDatabase,
  prefix: string
): Promise<MonthSummary> {
  const row = await db.getFirstAsync<MonthSummary>(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount END), 0) AS expense
     FROM transactions
     WHERE type IN ('income', 'expense') AND transaction_date LIKE ?`,
    `${prefix}%`
  );
  return row ?? { income: 0, expense: 0 };
}
