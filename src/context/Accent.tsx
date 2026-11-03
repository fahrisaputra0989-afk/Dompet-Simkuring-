import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Appearance } from 'react-native';
import Storage from 'expo-sqlite/kv-store';
import { ACCENTS, type AccentKey } from '../theme/colors';

const KEY = 'accent';
const MODE_KEY = 'mode';

export type ThemeMode = 'sistem' | 'terang' | 'gelap';

type Ctx = {
  accent: AccentKey;
  setAccent: (a: AccentKey) => void;
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
};

const AccentContext = createContext<Ctx>({
  accent: 'hijau',
  setAccent: () => {},
  mode: 'sistem',
  setMode: () => {},
});

function loadAccent(): AccentKey {
  try {
    const v = Storage.getItemSync(KEY);
    if (v && ACCENTS.some((a) => a.key === v)) return v as AccentKey;
  } catch {}
  return 'hijau';
}

function loadMode(): ThemeMode {
  try {
    const v = Storage.getItemSync(MODE_KEY);
    if (v === 'terang' || v === 'gelap' || v === 'sistem') return v;
  } catch {}
  return 'sistem';
}

function applyMode(m: ThemeMode) {
  try {
    Appearance.setColorScheme(m === 'terang' ? 'light' : m === 'gelap' ? 'dark' : 'unspecified');
  } catch {}
}

// diterapkan sebelum render pertama supaya tidak berkedip
const initialMode = loadMode();
applyMode(initialMode);

export function AccentProvider({ children }: { children: ReactNode }) {
  const [accent, setAccentState] = useState<AccentKey>(loadAccent);
  const [mode, setModeState] = useState<ThemeMode>(initialMode);

  const setAccent = useCallback((a: AccentKey) => {
    setAccentState(a);
    try {
      Storage.setItemSync(KEY, a);
    } catch {}
  }, []);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    applyMode(m);
    try {
      Storage.setItemSync(MODE_KEY, m);
    } catch {}
  }, []);

  const value = useMemo(() => ({ accent, setAccent, mode, setMode }), [accent, setAccent, mode, setMode]);
  return <AccentContext.Provider value={value}>{children}</AccentContext.Provider>;
}

export const useAccent = () => useContext(AccentContext);
