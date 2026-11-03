import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';

const K_HASH = 'dk_pin_hash';
const K_SALT = 'dk_pin_salt';
const K_FAILS = 'dk_pin_fails';
const K_UNTIL = 'dk_pin_until';

export type VerifyResult = { ok: boolean; wait: number };

function newSalt(): string {
  const b = Crypto.getRandomBytes(16);
  return Array.from(b)
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('');
}

async function hashPin(pin: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, salt + ':' + pin);
}

export async function hasPin(): Promise<boolean> {
  return !!(await SecureStore.getItemAsync(K_HASH));
}

export async function savePin(pin: string): Promise<void> {
  const salt = newSalt();
  const hash = await hashPin(pin, salt);
  await SecureStore.setItemAsync(K_SALT, salt);
  await SecureStore.setItemAsync(K_HASH, hash);
  await SecureStore.deleteItemAsync(K_FAILS);
  await SecureStore.deleteItemAsync(K_UNTIL);
}

export async function clearPin(): Promise<void> {
  for (const k of [K_HASH, K_SALT, K_FAILS, K_UNTIL]) {
    await SecureStore.deleteItemAsync(k);
  }
}

// Salah 5x -> terkunci 30 detik, makin banyak salah makin lama (maks 10 menit).
// Hitungan salah disimpan di penyimpanan aman, jadi tidak reset kalau aplikasi ditutup.
export async function checkPin(pin: string, now: number = Date.now()): Promise<VerifyResult> {
  const until = Number((await SecureStore.getItemAsync(K_UNTIL)) ?? 0);
  if (until > now) return { ok: false, wait: Math.ceil((until - now) / 1000) };

  const hash = await SecureStore.getItemAsync(K_HASH);
  const salt = await SecureStore.getItemAsync(K_SALT);
  if (hash && salt && (await hashPin(pin, salt)) === hash) {
    await SecureStore.deleteItemAsync(K_FAILS);
    await SecureStore.deleteItemAsync(K_UNTIL);
    return { ok: true, wait: 0 };
  }

  const fails = Number((await SecureStore.getItemAsync(K_FAILS)) ?? 0) + 1;
  await SecureStore.setItemAsync(K_FAILS, String(fails));
  let wait = 0;
  if (fails >= 5) {
    wait = Math.min(30 * Math.pow(2, fails - 5), 600);
    await SecureStore.setItemAsync(K_UNTIL, String(now + wait * 1000));
  }
  return { ok: false, wait };
}
