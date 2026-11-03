export const v5 = `
  CREATE TABLE recurring_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    amount INTEGER NOT NULL CHECK (amount > 0),
    wallet_id INTEGER NOT NULL REFERENCES wallets(id),
    category_id INTEGER NOT NULL REFERENCES categories(id),
    note TEXT,
    frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly')),
    anchor_day INTEGER NOT NULL,
    next_date TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX idx_recurring_next ON recurring_rules(is_active, next_date);
`;
