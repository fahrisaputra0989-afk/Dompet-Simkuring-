import { type SQLiteDatabase } from 'expo-sqlite';

export type TxType = 'income' | 'expense' | 'transfer';

export type TxRow = {
  id: number;
  type: TxType;
  amount: number;
  transaction_date: string;
  note: string | null;
  wallet_id: number | null;
  from_wallet_id: number | null;
  to_wallet_id: number | null;
  category_id: number | null;
  category_name: string | null;
  category_icon: string | null;
  wallet_name: string | null;
  from_name: string | null;
  to_name: string | null;
  orig_amount: number | null;
  orig_currency: string | null;
  fx_rate: number | null;
};

export type TxFilter = {
  search?: string;
  type?: TxType | null;
  categoryId?: number | null;
  dateFrom?: string;
  dateTo?: string;
};

export type Orig = { amount: number; currency: string; rate: number };

export async function addTransaction(
  db: SQLiteDatabase,
  p: {
    type: 'income' | 'expense';
    amount: number;
    walletId: number;
    categoryId: number;
    date: string;
    note: string;
    orig?: Orig;
  }
) {
  await db.runAsync(
    `INSERT INTO transactions (type, amount, wallet_id, category_id, transaction_date, note, orig_amount, orig_currency, fx_rate)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    p.type,
    p.amount,
    p.walletId,
    p.categoryId,
    p.date,
    p.note.trim() || null,
    p.orig?.amount ?? null,
    p.orig?.currency ?? null,
    p.orig?.rate ?? null
  );
}

export async function addTransfer(
  db: SQLiteDatabase,
  p: { amount: number; fromId: number; toId: number; date: string; note: string; orig?: Orig }
) {
  await db.runAsync(
    `INSERT INTO transactions (type, amount, from_wallet_id, to_wallet_id, transaction_date, note, orig_amount, orig_currency, fx_rate)
     VALUES ('transfer', ?, ?, ?, ?, ?, ?, ?, ?)`,
    p.amount,
    p.fromId,
    p.toId,
    p.date,
    p.note.trim() || null,
    p.orig?.amount ?? null,
    p.orig?.currency ?? null,
    p.orig?.rate ?? null
  );
}

export async function updateTransaction(
  db: SQLiteDatabase,
  id: number,
  p: { amount: number; walletId: number; categoryId: number; date: string; note: string }
) {
  await db.runAsync(
    `UPDATE transactions
     SET amount = ?, wallet_id = ?, category_id = ?, transaction_date = ?, note = ?,
         updated_at = datetime('now')
     WHERE id = ? AND type IN ('income', 'expense')`,
    p.amount,
    p.walletId,
    p.categoryId,
    p.date,
    p.note.trim() || null,
    id
  );
}

export async function updateTransfer(
  db: SQLiteDatabase,
  id: number,
  p: { amount: number; fromId: number; toId: number; date: string; note: string }
) {
  await db.runAsync(
    `UPDATE transactions
     SET amount = ?, from_wallet_id = ?, to_wallet_id = ?, transaction_date = ?, note = ?,
         updated_at = datetime('now')
     WHERE id = ? AND type = 'transfer'`,
    p.amount,
    p.fromId,
    p.toId,
    p.date,
    p.note.trim() || null,
    id
  );
}

export async function getTransactions(
  db: SQLiteDatabase,
  limit = 50,
  f: TxFilter = {}
): Promise<TxRow[]> {
  const where: string[] = [];
  const params: (string | number)[] = [];

  const s = f.search?.trim();
  if (s) {
    where.push(
      '(t.note LIKE ? OR c.name LIKE ? OR w.name LIKE ? OR fw.name LIKE ? OR tw.name LIKE ?)'
    );
    const like = `%${s}%`;
    params.push(like, like, like, like, like);
  }
  if (f.type) {
    where.push('t.type = ?');
    params.push(f.type);
  }
  if (f.categoryId) {
    where.push('t.category_id = ?');
    params.push(f.categoryId);
  }
  if (f.dateFrom) {
    where.push('t.transaction_date >= ?');
    params.push(f.dateFrom);
  }
  if (f.dateTo) {
    where.push('t.transaction_date <= ?');
    params.push(f.dateTo);
  }

  const sql = `
    SELECT t.id, t.type, t.amount, t.transaction_date, t.note,
           t.wallet_id, t.from_wallet_id, t.to_wallet_id, t.category_id,
           c.name AS category_name, c.icon AS category_icon, w.name AS wallet_name,
           fw.name AS from_name, tw.name AS to_name,
           t.orig_amount, t.orig_currency, t.fx_rate
    FROM transactions t
    LEFT JOIN categories c ON c.id = t.category_id
    LEFT JOIN wallets w ON w.id = t.wallet_id
    LEFT JOIN wallets fw ON fw.id = t.from_wallet_id
    LEFT JOIN wallets tw ON tw.id = t.to_wallet_id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY t.transaction_date DESC, t.id DESC
    LIMIT ?`;
  params.push(limit);

  return db.getAllAsync<TxRow>(sql, params);
}

export async function deleteTransaction(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM transactions WHERE id = ?', id);
}
