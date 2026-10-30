import { type SQLiteDatabase } from 'expo-sqlite';

export type TxType = 'income' | 'expense' | 'transfer';

export type TxRow = {
  id: number;
  type: TxType;
  amount: number;
  transaction_date: string;
  note: string | null;
  category_name: string | null;
  wallet_name: string | null;
  from_name: string | null;
  to_name: string | null;
};

export async function addTransaction(
  db: SQLiteDatabase,
  p: {
    type: 'income' | 'expense';
    amount: number;
    walletId: number;
    categoryId: number;
    date: string;
    note: string;
  }
) {
  await db.runAsync(
    `INSERT INTO transactions (type, amount, wallet_id, category_id, transaction_date, note)
     VALUES (?, ?, ?, ?, ?, ?)`,
    p.type,
    p.amount,
    p.walletId,
    p.categoryId,
    p.date,
    p.note.trim() || null
  );
}

// Transfer = SATU baris. Tidak mungkin "uang keluar tapi tidak masuk".
export async function addTransfer(
  db: SQLiteDatabase,
  p: { amount: number; fromId: number; toId: number; date: string; note: string }
) {
  await db.runAsync(
    `INSERT INTO transactions (type, amount, from_wallet_id, to_wallet_id, transaction_date, note)
     VALUES ('transfer', ?, ?, ?, ?, ?)`,
    p.amount,
    p.fromId,
    p.toId,
    p.date,
    p.note.trim() || null
  );
}

export async function getTransactions(db: SQLiteDatabase, limit = 50): Promise<TxRow[]> {
  return db.getAllAsync<TxRow>(
    `SELECT t.id, t.type, t.amount, t.transaction_date, t.note,
            c.name AS category_name, w.name AS wallet_name,
            fw.name AS from_name, tw.name AS to_name
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     LEFT JOIN wallets w ON w.id = t.wallet_id
     LEFT JOIN wallets fw ON fw.id = t.from_wallet_id
     LEFT JOIN wallets tw ON tw.id = t.to_wallet_id
     ORDER BY t.transaction_date DESC, t.id DESC
     LIMIT ?`,
    limit
  );
}

export async function deleteTransaction(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM transactions WHERE id = ?', id);
}
