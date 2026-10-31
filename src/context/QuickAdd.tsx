import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import QuickAddSheet from '../components/QuickAddSheet';

type Ctx = { open: () => void; version: number };

const QuickAddContext = createContext<Ctx>({ open: () => {}, version: 0 });

export const useQuickAdd = () => useContext(QuickAddContext);

export function QuickAddProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [version, setVersion] = useState(0);
  const open = useCallback(() => setVisible(true), []);
  const value = useMemo(() => ({ open, version }), [open, version]);

  return (
    <QuickAddContext.Provider value={value}>
      {children}
      <QuickAddSheet
        visible={visible}
        onClose={() => setVisible(false)}
        onSaved={() => setVersion((v) => v + 1)}
      />
    </QuickAddContext.Provider>
  );
}
