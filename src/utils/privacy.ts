import Storage from 'expo-sqlite/kv-store';

const KEY = 'privacy_recents';
const subs = new Set<(v: boolean) => void>();

// Default nyala. Cuma berlaku saat app keluar ke latar belakang.
export function getPrivacy(): boolean {
  try {
    return Storage.getItemSync(KEY) !== '0';
  } catch {
    return true;
  }
}

export function setPrivacy(v: boolean) {
  try {
    Storage.setItemSync(KEY, v ? '1' : '0');
  } catch {}
  subs.forEach((f) => f(v));
}

export function subscribePrivacy(f: (v: boolean) => void) {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
}
