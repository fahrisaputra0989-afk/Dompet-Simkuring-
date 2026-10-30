export const v2 = `
  CREATE TABLE transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
    amount INTEGER NOT NULL CHECK (amount > 0),
    wallet_id INTEGER REFERENCES wallets(id),
    from_wallet_id INTEGER REFERENCES wallets(id),
    to_wallet_id INTEGER REFERENCES wallets(id),
    category_id INTEGER REFERENCES categories(id),
    transaction_date TEXT NOT NULL,
    note TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    CHECK (
      (type IN ('income', 'expense')
        AND wallet_id IS NOT NULL AND category_id IS NOT NULL
        AND from_wallet_id IS NULL AND to_wallet_id IS NULL)
      OR
      (type = 'transfer'
        AND from_wallet_id IS NOT NULL AND to_wallet_id IS NOT NULL
        AND from_wallet_id <> to_wallet_id
        AND wallet_id IS NULL AND category_id IS NULL)
    )
  );

  CREATE INDEX idx_tx_date ON transactions(transaction_date);
  CREATE INDEX idx_tx_wallet ON transactions(wallet_id);
  CREATE INDEX idx_tx_from ON transactions(from_wallet_id);
  CREATE INDEX idx_tx_to ON transactions(to_wallet_id);
`;
