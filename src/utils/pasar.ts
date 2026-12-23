import { translate } from '../i18n';
import Storage from 'expo-sqlite/kv-store';

export type Cached<T> = { data: T; at: number };

// ---------- format angka (tanpa bergantung pada Intl) ----------

export function fmtNum(n: number, digits = 0): string {
  if (!isFinite(n)) return '-';
  const s = Math.abs(n).toFixed(digits);
  const [int, dec] = s.split('.');
  const dots = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const neg = n < 0 && Number(s) !== 0;
  return (neg ? '-' : '') + dots + (dec ? ',' + dec : '');
}

export function fmtRp(n: number, digits = 0): string {
  return 'Rp ' + fmtNum(n, digits);
}

export function fmtPct(p: number): string {
  return (p >= 0 ? '+' : '-') + fmtNum(Math.abs(p), 2) + '%';
}

export function rateDigits(v: number): number {
  return v >= 1000 ? 0 : 2;
}

export function relTime(at: number, now: number = Date.now()): string {
  const s = Math.max(0, Math.floor((now - at) / 1000));
  if (s < 60) return translate('rel.now');
  const m = Math.floor(s / 60);
  if (m < 60) return translate('rel.min').replace('{n}', String(m));
  const h = Math.floor(m / 60);
  if (h < 24) return translate('rel.hour').replace('{n}', String(h));
  const d = Math.floor(h / 24);
  return translate('rel.day').replace('{n}', String(d));
}

// "1.500,50" / "1500.5" / "1500" -> angka
export function parseAmount(text: string): number {
  let t = text.trim().replace(/\s/g, '');
  if (!t) return 0;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if ((t.match(/\./g) ?? []).length > 1) t = t.replace(/\./g, '');
  const n = parseFloat(t);
  return isFinite(n) && n > 0 ? n : 0;
}

// ---------- jaringan ----------

class HttpError extends Error {
  status: number;
  constructor(status: number) {
    super('HTTP ' + status);
    this.status = status;
  }
}

export async function getJson(url: string, headers?: Record<string, string>, timeoutMs = 12000): Promise<any> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: ctl.signal });
    if (!res.ok) throw new HttpError(res.status);
    return await res.json();
  } catch (e: any) {
    if (e?.name === 'AbortError') throw new Error('Waktu habis, koneksi lambat');
    if (e instanceof HttpError) {
      if (e.status === 429) throw new Error('Terlalu banyak permintaan, coba lagi nanti');
      throw e;
    }
    if (e instanceof TypeError) throw new Error('Tidak ada koneksi internet');
    throw e;
  } finally {
    clearTimeout(t);
  }
}

// ---------- cache offline (disimpan di HP) ----------

export function readCache<T>(key: string): Cached<T> | null {
  try {
    const raw = Storage.getItemSync(key);
    if (!raw) return null;
    const c = JSON.parse(raw);
    return c && typeof c.at === 'number' && c.data != null ? (c as Cached<T>) : null;
  } catch {
    return null;
  }
}

export function writeCache<T>(key: string, data: T): Cached<T> {
  const c: Cached<T> = { data, at: Date.now() };
  try {
    Storage.setItemSync(key, JSON.stringify(c));
  } catch {}
  return c;
}

// ---------- kurs (ExchangeRate-API, gratis tanpa kunci) ----------

export const CURRENCIES = [
  { code: 'USD', name: 'Dolar AS', flag: '🇺🇸' },
  { code: 'EUR', name: 'Euro', flag: '🇪🇺' },
  { code: 'SGD', name: 'Dolar Singapura', flag: '🇸🇬' },
  { code: 'MYR', name: 'Ringgit Malaysia', flag: '🇲🇾' },
  { code: 'JPY', name: 'Yen Jepang', flag: '🇯🇵' },
  { code: 'SAR', name: 'Riyal Saudi', flag: '🇸🇦' },
  { code: 'AUD', name: 'Dolar Australia', flag: '🇦🇺' },
  { code: 'GBP', name: 'Poundsterling', flag: '🇬🇧' },
  { code: 'CNY', name: 'Yuan China', flag: '🇨🇳' },
  { code: 'KRW', name: 'Won Korea', flag: '🇰🇷' },
  { code: 'BND', name: 'Dolar Brunei', flag: '🇧🇳' },
  { code: 'CHF', name: 'Franc Swiss', flag: '🇨🇭' },
  { code: 'HKD', name: 'Dolar Hong Kong', flag: '🇭🇰' },
  { code: 'TWD', name: 'Dolar Taiwan', flag: '🇹🇼' },
  { code: 'AED', name: 'Dirham UEA', flag: '🇦🇪' },
  { code: 'QAR', name: 'Riyal Qatar', flag: '🇶🇦' },
  { code: 'KWD', name: 'Dinar Kuwait', flag: '🇰🇼' },
  { code: 'BHD', name: 'Dinar Bahrain', flag: '🇧🇭' },
  { code: 'OMR', name: 'Rial Oman', flag: '🇴🇲' },
  { code: 'NOK', name: 'Krone Norwegia', flag: '🇳🇴' },
  { code: 'PLN', name: 'Zloty Polandia', flag: '🇵🇱' },
  { code: 'NZD', name: 'Dolar Selandia Baru', flag: '🇳🇿' },
  { code: 'CAD', name: 'Dolar Kanada', flag: '🇨🇦' },
  { code: 'THB', name: 'Baht Thailand', flag: '🇹🇭' },
];

export type KursData = { rates: Record<string, number>; unix: number };

export function parseKurs(json: any): KursData {
  const rates = json?.rates;
  if (json?.result !== 'success' || !rates || typeof rates.IDR !== 'number') {
    throw new Error('Data kurs tidak valid');
  }
  const keep: Record<string, number> = { USD: 1, IDR: rates.IDR };
  for (const c of CURRENCIES) {
    if (typeof rates[c.code] === 'number') keep[c.code] = rates[c.code];
  }
  return { rates: keep, unix: typeof json.time_last_update_unix === 'number' ? json.time_last_update_unix : 0 };
}

// berapa Rupiah untuk 1 satuan mata uang tsb
export function idrPer(rates: Record<string, number>, code: string): number | null {
  const idr = rates.IDR;
  const r = rates[code];
  if (!idr || !r) return null;
  return idr / r;
}

export function loadKursCache(): Cached<KursData> | null {
  return readCache<KursData>('pasar_kurs');
}

export async function refreshKurs(): Promise<Cached<KursData>> {
  const json = await getJson('https://open.er-api.com/v6/latest/USD');
  return writeCache('pasar_kurs', parseKurs(json));
}

// ---------- saham IDX (Yahoo Finance, tidak resmi, bisa tertunda) ----------

export type Quote = { symbol: string; name: string; price: number; prev: number | null };

export function parseYahoo(json: any, ticker: string): Quote {
  const res = json?.chart?.result?.[0];
  if (!res) throw new Error(json?.chart?.error?.description || 'Kode saham tidak ditemukan');
  const meta = res.meta ?? {};
  const raw: unknown[] = res.indicators?.quote?.[0]?.close ?? [];
  const closes = raw.filter((x): x is number => typeof x === 'number');
  const price = typeof meta.regularMarketPrice === 'number' ? meta.regularMarketPrice : closes[closes.length - 1];
  if (typeof price !== 'number') throw new Error('Harga tidak tersedia');
  let prev: number | null = null;
  if (closes.length >= 2) prev = closes[closes.length - 2];
  else if (typeof meta.previousClose === 'number') prev = meta.previousClose;
  else if (typeof meta.chartPreviousClose === 'number') prev = meta.chartPreviousClose;
  return { symbol: ticker, name: meta.longName || meta.shortName || ticker, price, prev };
}

const YAHOO_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
  Accept: 'application/json',
};

export function loadQuoteCache(ticker: string): Cached<Quote> | null {
  return readCache<Quote>('pasar_q_' + ticker);
}

export async function refreshQuote(ticker: string): Promise<Cached<Quote>> {
  const url =
    'https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(ticker) + '.JK?interval=1d&range=5d';
  let json: any;
  try {
    json = await getJson(url, YAHOO_HEADERS);
  } catch (e: any) {
    if (e?.status === 404) throw new Error('Kode saham tidak ditemukan');
    throw e;
  }
  return writeCache('pasar_q_' + ticker, parseYahoo(json, ticker));
}

const WATCH_KEY = 'pasar_watch';
const DEFAULT_WATCH = ['BBCA', 'BBRI', 'BMRI', 'TLKM', 'ASII'];
export const MAX_WATCH = 20;

export function normTicker(text: string): string | null {
  const t = text.trim().toUpperCase().replace(/\.JK$/, '');
  return /^[A-Z0-9]{2,6}$/.test(t) ? t : null;
}

export function getWatchlist(): string[] {
  try {
    const raw = Storage.getItemSync(WATCH_KEY);
    if (raw) {
      const a = JSON.parse(raw);
      if (Array.isArray(a) && a.every((x) => typeof x === 'string')) return a;
    }
  } catch {}
  return [...DEFAULT_WATCH];
}

function saveWatchlist(a: string[]) {
  try {
    Storage.setItemSync(WATCH_KEY, JSON.stringify(a));
  } catch {}
}

export function addWatch(ticker: string) {
  const a = getWatchlist();
  if (!a.includes(ticker)) saveWatchlist([...a, ticker]);
}

export function removeWatch(ticker: string) {
  saveWatchlist(getWatchlist().filter((x) => x !== ticker));
}

// ---------- kripto (CoinGecko, gratis tanpa kunci) ----------

export const CRYPTOS = [
  { id: 'bitcoin', sym: 'BTC', name: 'Bitcoin' },
  { id: 'ethereum', sym: 'ETH', name: 'Ethereum' },
  { id: 'solana', sym: 'SOL', name: 'Solana' },
  { id: 'binancecoin', sym: 'BNB', name: 'BNB' },
];

export type CryptoData = Record<string, { price: number; change: number | null }>;

export function parseCrypto(json: any): CryptoData {
  const out: CryptoData = {};
  for (const c of CRYPTOS) {
    const row = json?.[c.id];
    if (row && typeof row.idr === 'number') {
      out[c.id] = { price: row.idr, change: typeof row.idr_24h_change === 'number' ? row.idr_24h_change : null };
    }
  }
  if (Object.keys(out).length === 0) throw new Error('Data kripto tidak valid');
  return out;
}

export function loadCryptoCache(): Cached<CryptoData> | null {
  return readCache<CryptoData>('pasar_crypto');
}

export async function refreshCrypto(): Promise<Cached<CryptoData>> {
  const ids = CRYPTOS.map((c) => c.id).join(',');
  const json = await getJson(
    'https://api.coingecko.com/api/v3/simple/price?ids=' + ids + '&vs_currencies=idr&include_24hr_change=true'
  );
  return writeCache('pasar_crypto', parseCrypto(json));
}
