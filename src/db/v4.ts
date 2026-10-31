export const v4 = `
  CREATE TABLE savings_goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    target_amount INTEGER NOT NULL CHECK (target_amount > 0),
    target_date TEXT,
    icon TEXT NOT NULL DEFAULT 'flag-outline',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE savings_contributions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    goal_id INTEGER NOT NULL REFERENCES savings_goals(id),
    wallet_id INTEGER REFERENCES wallets(id),
    amount INTEGER NOT NULL CHECK (amount > 0),
    type TEXT NOT NULL CHECK (type IN ('deposit', 'withdraw')),
    transaction_id INTEGER REFERENCES transactions(id),
    contribution_date TEXT NOT NULL,
    note TEXT
  );

  CREATE INDEX idx_contrib_goal ON savings_contributions(goal_id);
`;
