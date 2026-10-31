import { type SQLiteDatabase } from 'expo-sqlite';

export type Totals = { income: number; expense: number };
export type CategoryTotal = { name: string; total: number };
export type DailySum = { transaction_date: string; income: number; expense: number };

// Transfer sengaja tidak dihitung di semua query analisis.
export async function getTotals(db: SQLiteDatabase, start: string, end: string): Promise<Totals> {
  const row = await db.getFirstAsync<Totals>(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount END), 0) AS expense
     FROM transactions
     WHERE type IN ('income', 'expense') AND transaction_date BETWEEN ? AND ?`,
    start,
    end
  );
  return row ?? { income: 0, expense: 0 };
}

export async function getExpenseByCategory(
  db: SQLiteDatabase,
  start: string,
  end: string
): Promise<CategoryTotal[]> {
  return db.getAllAsync<CategoryTotal>(
    `SELECT c.name AS name, SUM(t.amount) AS total
     FROM transactions t
     JOIN categories c ON c.id = t.category_id
     WHERE t.type = 'expense' AND t.transaction_date BETWEEN ? AND ?
     GROUP BY c.id
     ORDER BY total DESC`,
    start,
    end
  );
}

export async function getDailySums(
  db: SQLiteDatabase,
  start: string,
  end: string
): Promise<DailySum[]> {
  return db.getAllAsync<DailySum>(
    `SELECT transaction_date,
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount END), 0) AS expense
     FROM transactions
     WHERE type IN ('income', 'expense') AND transaction_date BETWEEN ? AND ?
     GROUP BY transaction_date`,
    start,
    end
  );
}
