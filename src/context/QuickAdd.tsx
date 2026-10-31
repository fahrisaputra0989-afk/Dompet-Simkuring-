import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import QuickAddSheet from '../components/QuickAddSheet';
import type { TxRow } from '../db/transactionRepo';

type Ctx = { open: (tx?: TxRow) => void; version: number };

const QuickAddContext = createContext<Ctx>({ open: () => {}, version: 0 });

export const useQuickAdd = () => useContext(QuickAddContext);

export function QuickAddProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [editing, setEditing] = useState<TxRow | null>(null);
  const [version, setVersion] = useState(0);
  const open = useCallback((tx?: TxRow) => {
    const valid = !!tx && typeof tx === 'object' && 'transaction_date' in tx;
    setEditing(valid ? (tx as TxRow) : null);
    setVisible(true);
  }, []);
  const value = useMemo(() => ({ open, version }), [open, version]);

  return (
    <QuickAddContext.Provider value={value}>
      {children}
      <QuickAddSheet
        visible={visible}
        editing={editing}
        onClose={() => setVisible(false)}
        onSaved={() => setVersion((v) => v + 1)}
      />
    </QuickAddContext.Provider>
  );
}
