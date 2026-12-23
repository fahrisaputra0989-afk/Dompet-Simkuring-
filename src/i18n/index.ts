import { useSyncExternalStore } from 'react';
import Storage from 'expo-sqlite/kv-store';
import id from './id';
import en from './en';
import zh from './zh';
import hi from './hi';
import es from './es';
import ar from './ar';
import fr from './fr';
import beranda from './beranda';
import transaksi from './transaksi';
import dompet from './dompet';
import anggaran from './anggaran';
import tabungan from './tabungan';
import recurring from './recurring';
import jadwal from './jadwal';
import analisis from './analisis';
import segmen from './segmen';
import pasar from './pasar';
import notif from './notif';
import keamanan from './keamanan';
import jeda from './jeda';
import tentang from './tentang';
import kartu from './kartu';
import hutang from './hutang';
import daerah from './daerah';
import catat from './catat';
import names from './names';

export type Lang = 'id' | 'en' | 'zh' | 'hi' | 'es' | 'ar' | 'fr' | 'jv' | 'su';
const LANGS: Lang[] = ['id', 'en', 'zh', 'hi', 'es', 'ar', 'fr', 'jv', 'su'];
const KEY = 'lang';
const PACKS: Record<string, Record<string, string>>[] = [beranda, transaksi, dompet, anggaran, tabungan, recurring, jadwal, analisis, segmen, pasar, notif, keamanan, jeda, tentang, kartu, hutang, daerah, catat, names];
const BASE: Record<Lang, Record<string, string>> = { id, en, zh, hi, es, ar, fr, jv: {}, su: {} };
const D = {} as Record<Lang, Record<string, string>>;
for (const l of LANGS) D[l] = Object.assign({}, BASE[l], ...PACKS.map((x) => x[l]));

function load(): Lang {
  try {
    const v = Storage.getItemSync(KEY) as Lang | null;
    if (v && LANGS.includes(v)) return v;
  } catch {}
  return 'id';
}

let current: Lang = load();
const subs = new Set<() => void>();

export function setLang(l: Lang) {
  current = l;
  try { Storage.setItemSync(KEY, l); } catch {}
  subs.forEach((f) => f());
}

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => { subs.delete(f); };
};

export function translate(k: string, fallback?: string): string {
  return D[current][k] ?? D.id[k] ?? fallback ?? k;
}

// Terjemahkan nama bawaan (kategori, dompet Tunai). Nama buatan pengguna tetap apa adanya.
export function nm(s?: string | null): string {
  return s ? D[current]['cat.' + s] ?? s : '';
}

export function useLang() {
  const lang = useSyncExternalStore(subscribe, () => current);
  const t = (k: string, fallback?: string) => D[lang][k] ?? D.id[k] ?? fallback ?? k;
  return { lang, t, setLang };
}
