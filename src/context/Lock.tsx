import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState, BackHandler, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import Storage from 'expo-sqlite/kv-store';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../theme/useColors';
import PinPad from '../components/PinPad';
import { hasPin, savePin, clearPin, checkPin, type VerifyResult } from '../utils/pinStore';

const BIO_KEY = 'lock_bio';
const DELAY_KEY = 'lock_delay';

export const DELAYS: { ms: number; label: string }[] = [
  { ms: 0, label: 'Langsung' },
  { ms: 60000, label: '1 menit' },
  { ms: 300000, label: '5 menit' },
];

type Ctx = {
  enabled: boolean;
  bioEnabled: boolean;
  bioAvailable: boolean;
  delayMs: number;
  setPin: (pin: string) => Promise<void>;
  verifyPin: (pin: string) => Promise<VerifyResult>;
  disable: () => Promise<void>;
  toggleBio: (v: boolean) => Promise<boolean>;
  setDelayMs: (ms: number) => void;
};

const LockContext = createContext<Ctx>({
  enabled: false,
  bioEnabled: false,
  bioAvailable: false,
  delayMs: 60000,
  setPin: async () => {},
  verifyPin: async () => ({ ok: true, wait: 0 }),
  disable: async () => {},
  toggleBio: async () => false,
  setDelayMs: () => {},
});

function loadBio(): boolean {
  try {
    return Storage.getItemSync(BIO_KEY) === '1';
  } catch {
    return false;
  }
}

function loadDelay(): number {
  try {
    const raw = Storage.getItemSync(DELAY_KEY);
    if (raw != null) {
      const v = Number(raw);
      if (DELAYS.some((d) => d.ms === v)) return v;
    }
  } catch {}
  return 60000;
}

export function LockProvider({ children }: { children: ReactNode }) {
  const colors = useColors();
  const [ready, setReady] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [locked, setLocked] = useState(false);
  const [bioEnabled, setBioEnabled] = useState<boolean>(loadBio);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [delayMs, setDelayState] = useState<number>(loadDelay);
  const [err, setErr] = useState('');

  const enabledRef = useRef(false);
  const delayRef = useRef(delayMs);
  const bgAt = useRef<number | null>(null);
  const authBusy = useRef(false);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);
  useEffect(() => {
    delayRef.current = delayMs;
  }, [delayMs]);

  // baca status saat aplikasi dibuka: kalau ada PIN, langsung terkunci
  useEffect(() => {
    (async () => {
      try {
        const has = await hasPin();
        setEnabled(has);
        setLocked(has);
      } catch {}
      try {
        const hw = await LocalAuthentication.hasHardwareAsync();
        const en = await LocalAuthentication.isEnrolledAsync();
        setBioAvailable(hw && en);
      } catch {}
      setReady(true);
    })();
  }, []);

  // kunci lagi kalau aplikasi di latar belakang melewati batas waktu
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (authBusy.current) return;
      if (s === 'background' || s === 'inactive') {
        if (bgAt.current == null) bgAt.current = Date.now();
      } else if (s === 'active') {
        const t = bgAt.current;
        bgAt.current = null;
        if (enabledRef.current && t != null && Date.now() - t >= delayRef.current) {
          setErr('');
          setLocked(true);
        }
      }
    });
    return () => sub.remove();
  }, []);

  // tombol back tidak boleh menembus layar kunci
  useEffect(() => {
    if (!locked) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [locked]);

  const tryBio = useCallback(async () => {
    if (!bioAvailable || !bioEnabled) return;
    authBusy.current = true;
    try {
      const r = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Buka Dompet Simkuring',
        cancelLabel: 'Pakai PIN',
        disableDeviceFallback: true,
      });
      if (r.success) {
        setErr('');
        setLocked(false);
      }
    } catch {}
    setTimeout(() => {
      authBusy.current = false;
    }, 600);
  }, [bioAvailable, bioEnabled]);

  useEffect(() => {
    if (ready && locked) tryBio();
  }, [ready, locked]);

  const setPin = useCallback(async (pin: string) => {
    await savePin(pin);
    setEnabled(true);
  }, []);

  const verifyPin = useCallback((pin: string) => checkPin(pin), []);

  const disable = useCallback(async () => {
    await clearPin();
    setEnabled(false);
    setLocked(false);
    setBioEnabled(false);
    try {
      Storage.setItemSync(BIO_KEY, '0');
    } catch {}
  }, []);

  const toggleBio = useCallback(
    async (v: boolean) => {
      if (!v) {
        setBioEnabled(false);
        try {
          Storage.setItemSync(BIO_KEY, '0');
        } catch {}
        return true;
      }
      if (!bioAvailable) return false;
      authBusy.current = true;
      let ok = false;
      try {
        const r = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Aktifkan buka dengan sidik jari',
          cancelLabel: 'Batal',
          disableDeviceFallback: true,
        });
        ok = r.success;
      } catch {}
      setTimeout(() => {
        authBusy.current = false;
      }, 600);
      if (ok) {
        setBioEnabled(true);
        try {
          Storage.setItemSync(BIO_KEY, '1');
        } catch {}
      }
      return ok;
    },
    [bioAvailable]
  );

  const setDelayMs = useCallback((ms: number) => {
    setDelayState(ms);
    try {
      Storage.setItemSync(DELAY_KEY, String(ms));
    } catch {}
  }, []);

  const onPin = async (pin: string) => {
    const r = await checkPin(pin);
    if (r.ok) {
      setErr('');
      setLocked(false);
    } else {
      setErr(r.wait > 0 ? 'Terlalu banyak percobaan. Coba lagi ' + r.wait + ' detik.' : 'PIN salah');
    }
  };

  const value = useMemo(
    () => ({ enabled, bioEnabled, bioAvailable, delayMs, setPin, verifyPin, disable, toggleBio, setDelayMs }),
    [enabled, bioEnabled, bioAvailable, delayMs, setPin, verifyPin, disable, toggleBio, setDelayMs]
  );

  return (
    <LockContext.Provider value={value}>
      <View style={{ flex: 1 }}>
        {children}
        {(!ready || locked) && (
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: colors.background,
              zIndex: 999,
              elevation: 999,
              justifyContent: 'center',
            }}
          >
            {ready && (
              <View style={{ alignItems: 'center' }}>
                <View
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 32,
                    backgroundColor: colors.primarySoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 14,
                  }}
                >
                  <Ionicons name="lock-closed" size={28} color={colors.primary} />
                </View>
                <PinPad
                  title="Dompet Simkuring terkunci"
                  subtitle="Masukkan PIN untuk membuka"
                  error={err}
                  onComplete={onPin}
                  onBio={bioEnabled && bioAvailable ? tryBio : undefined}
                />
              </View>
            )}
          </View>
        )}
      </View>
    </LockContext.Provider>
  );
}

export const useLock = () => useContext(LockContext);
