import { type SQLiteDatabase } from 'expo-sqlite';

export type BudgetRow = {
  id: number;
  category_id: number;
  category_name: string;
  limit_amount: number;
  spent: number;
};

function monthRange(prefix: string) {
  return { start: `${prefix}-01`, end: `${prefix}-31` };
}

// Terpakai dihitung dari transaksi 'expense' saja. Transfer tidak ikut (aturan PRD 10.3).
export async function getBudgets(db: SQLiteDatabase, prefix: string): Promise<BudgetRow[]> {
  const { start } = monthRange(prefix);
  return db.getAllAsync<BudgetRow>(
    `SELECT b.id, b.category_id, c.name AS category_name, b.limit_amount,
       COALESCE((
         SELECT SUM(t.amount) FROM transactions t
         WHERE t.type = 'expense'
           AND t.category_id = b.category_id
           AND t.transaction_date BETWEEN b.period_start AND b.period_end
       ), 0) AS spent
     FROM budgets b
     JOIN categories c ON c.id = b.category_id
     WHERE b.period_start = ?
     ORDER BY c.name`,
    start
  );
}

// Kalau kategori + bulan itu sudah punya anggaran, nilainya diperbarui (upsert).
export async function saveBudget(
  db: SQLiteDatabase,
  categoryId: number,
  prefix: string,
  limit: number
) {
  const { start, end } = monthRange(prefix);
  await db.runAsync(
    `INSERT INTO budgets (category_id, period_start, period_end, limit_amount)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(category_id, period_start)
     DO UPDATE SET limit_amount = excluded.limit_amount, updated_at = datetime('now')`,
    categoryId,
    start,
    end,
    limit
  );
}

export async function deleteBudget(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM budgets WHERE id = ?', id);
}
