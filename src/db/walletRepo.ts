import { type SQLiteDatabase } from 'expo-sqlite';

export type WalletType = 'cash' | 'bank' | 'ewallet';

export type Wallet = {
  id: number;
  name: string;
  type: WalletType;
  initial_balance: number;
  balance: number;
};

// Saldo dihitung dari riwayat transaksi, tidak disimpan di kolom.
export async function getWallets(db: SQLiteDatabase): Promise<Wallet[]> {
  return db.getAllAsync<Wallet>(`
    SELECT w.id, w.name, w.type, w.initial_balance,
      w.initial_balance
      + COALESCE((SELECT SUM(amount) FROM transactions t WHERE t.wallet_id = w.id AND t.type = 'income'), 0)
      - COALESCE((SELECT SUM(amount) FROM transactions t WHERE t.wallet_id = w.id AND t.type = 'expense'), 0)
      - COALESCE((SELECT SUM(amount) FROM transactions t WHERE t.from_wallet_id = w.id), 0)
      + COALESCE((SELECT SUM(amount) FROM transactions t WHERE t.to_wallet_id = w.id), 0)
      AS balance
    FROM wallets w
    WHERE w.is_archived = 0
    ORDER BY w.id
  `);
}

export async function addWallet(
  db: SQLiteDatabase,
  name: string,
  type: WalletType,
  initialBalance: number
) {
  await db.runAsync(
    'INSERT INTO wallets (name, type, initial_balance) VALUES (?, ?, ?)',
    name.trim(),
    type,
    initialBalance
  );
}

export async function archiveWallet(db: SQLiteDatabase, id: number) {
  await db.runAsync(
    "UPDATE wallets SET is_archived = 1, updated_at = datetime('now') WHERE id = ?",
    id
  );
}

export async function getArchivedWallets(db: SQLiteDatabase): Promise<Wallet[]> {
  return db.getAllAsync<Wallet>(`
    SELECT w.id, w.name, w.type, w.initial_balance,
      w.initial_balance
      + COALESCE((SELECT SUM(amount) FROM transactions t WHERE t.wallet_id = w.id AND t.type = 'income'), 0)
      - COALESCE((SELECT SUM(amount) FROM transactions t WHERE t.wallet_id = w.id AND t.type = 'expense'), 0)
      - COALESCE((SELECT SUM(amount) FROM transactions t WHERE t.from_wallet_id = w.id), 0)
      + COALESCE((SELECT SUM(amount) FROM transactions t WHERE t.to_wallet_id = w.id), 0)
      AS balance
    FROM wallets w
    WHERE w.is_archived = 1
    ORDER BY w.id
  `);
}

export async function unarchiveWallet(db: SQLiteDatabase, id: number) {
  await db.runAsync(
    "UPDATE wallets SET is_archived = 0, updated_at = datetime('now') WHERE id = ?",
    id
  );
}
