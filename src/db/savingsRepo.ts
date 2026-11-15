import { type SQLiteDatabase } from 'expo-sqlite';

export type Goal = {
  id: number;
  name: string;
  target_amount: number;
  target_date: string | null;
  icon: string;
  status: 'active' | 'completed' | 'cancelled';
  saved: number;
  currency: string;
};

export type Contribution = {
  id: number;
  type: 'deposit' | 'withdraw';
  amount: number;
  contribution_date: string;
  note: string | null;
};

// Progres dihitung dari catatan kontribusi: setoran - penarikan.
export async function getGoals(db: SQLiteDatabase): Promise<Goal[]> {
  return db.getAllAsync<Goal>(`
    SELECT g.id, g.name, g.target_amount, g.target_date, g.icon, g.status, g.currency,
      COALESCE((
        SELECT SUM(CASE WHEN c.type = 'deposit' THEN c.amount ELSE -c.amount END)
        FROM savings_contributions c WHERE c.goal_id = g.id
      ), 0) AS saved
    FROM savings_goals g
    WHERE g.status != 'cancelled'
    ORDER BY g.status, g.id
  `);
}

export async function addGoal(
  db: SQLiteDatabase,
  name: string,
  target: number,
  targetDate: string | null,
  currency = 'IDR'
) {
  await db.runAsync(
    'INSERT INTO savings_goals (name, target_amount, target_date, currency) VALUES (?, ?, ?, ?)',
    name.trim(),
    target,
    targetDate,
    currency
  );
}

export async function updateGoal(
  db: SQLiteDatabase,
  id: number,
  name: string,
  target: number,
  targetDate: string | null
) {
  await db.runAsync(
    `UPDATE savings_goals
     SET name = ?, target_amount = ?, target_date = ?, updated_at = datetime('now')
     WHERE id = ?`,
    name.trim(),
    target,
    targetDate,
    id
  );
  await refreshStatus(db, id);
}

// Status otomatis: tercapai kalau progres >= target.
async function refreshStatus(db: SQLiteDatabase, goalId: number) {
  await db.runAsync(
    `UPDATE savings_goals SET status = CASE
       WHEN COALESCE((
         SELECT SUM(CASE WHEN type = 'deposit' THEN amount ELSE -amount END)
         FROM savings_contributions WHERE goal_id = savings_goals.id
       ), 0) >= target_amount THEN 'completed' ELSE 'active' END
     WHERE id = ? AND status != 'cancelled'`,
    goalId
  );
}

export async function addContribution(
  db: SQLiteDatabase,
  goalId: number,
  type: 'deposit' | 'withdraw',
  amount: number,
  date: string,
  note: string
) {
  await db.runAsync(
    `INSERT INTO savings_contributions (goal_id, amount, type, contribution_date, note)
     VALUES (?, ?, ?, ?, ?)`,
    goalId,
    amount,
    type,
    date,
    note.trim() || null
  );
  await refreshStatus(db, goalId);
}

export async function getContributions(
  db: SQLiteDatabase,
  goalId: number
): Promise<Contribution[]> {
  return db.getAllAsync<Contribution>(
    `SELECT id, type, amount, contribution_date, note
     FROM savings_contributions WHERE goal_id = ?
     ORDER BY contribution_date DESC, id DESC LIMIT 30`,
    goalId
  );
}

export async function deleteContribution(db: SQLiteDatabase, id: number, goalId: number) {
  await db.runAsync('DELETE FROM savings_contributions WHERE id = ?', id);
  await refreshStatus(db, goalId);
}

// Kontribusi dihapus dulu, baru target (foreign key menjaga urutan ini).
export async function deleteGoal(db: SQLiteDatabase, id: number) {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM savings_contributions WHERE goal_id = ?', id);
    await db.runAsync('DELETE FROM savings_goals WHERE id = ?', id);
  });
}
