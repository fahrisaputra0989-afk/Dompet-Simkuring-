import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import Storage from 'expo-sqlite/kv-store';
import { ACCENTS, type AccentKey } from '../theme/colors';

const KEY = 'accent';

type Ctx = { accent: AccentKey; setAccent: (a: AccentKey) => void };

const AccentContext = createContext<Ctx>({ accent: 'hijau', setAccent: () => {} });

function load(): AccentKey {
  try {
    const v = Storage.getItemSync(KEY);
    if (v && ACCENTS.some((a) => a.key === v)) return v as AccentKey;
  } catch {}
  return 'hijau';
}

export function AccentProvider({ children }: { children: ReactNode }) {
  const [accent, setState] = useState<AccentKey>(load);
  const setAccent = useCallback((a: AccentKey) => {
    setState(a);
    try {
      Storage.setItemSync(KEY, a);
    } catch {}
  }, []);
  const value = useMemo(() => ({ accent, setAccent }), [accent, setAccent]);
  return <AccentContext.Provider value={value}>{children}</AccentContext.Provider>;
}

export const useAccent = () => useContext(AccentContext);
