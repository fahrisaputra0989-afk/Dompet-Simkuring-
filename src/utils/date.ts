import { translate } from '../i18n';
export function todayStr(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function monthPrefix(): string {
  return todayStr().slice(0, 7);
}

const BULAN: string[] = new Array(12).fill('');
for (let i = 0; i < 12; i++) {
  Object.defineProperty(BULAN, i, { get: () => translate('month.' + i), enumerable: true });
}
function monthYear(m: number, y: number): string {
  return translate('fmt.monthYear').replace('{m}', BULAN[m]).replace('{y}', String(y));
}

export function monthLabel(): string {
  const d = new Date();
  return monthYear(d.getMonth(), d.getFullYear());
}

export function isValidDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export type Period = 'week' | 'month' | 'year' | 'custom';
export type DateRange = { start: string; end: string; label: string };

export function fmtDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

// offset 0 = periode berjalan, -1 = sebelumnya, dst. Minggu dimulai Senin.
export function getRange(period: 'week' | 'month' | 'year', offset: number): DateRange {
  const now = new Date();
  if (period === 'week') {
    const dow = (now.getDay() + 6) % 7;
    const start = addDays(now, -dow + offset * 7);
    const end = addDays(start, 6);
    return {
      start: fmtDate(start),
      end: fmtDate(end),
      label: `${fmtDate(start)} ${translate('range.to')} ${fmtDate(end)}`,
    };
  }
  if (period === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0);
    return {
      start: fmtDate(start),
      end: fmtDate(end),
      label: monthYear(start.getMonth(), start.getFullYear()),
    };
  }
  const y = now.getFullYear() + offset;
  return { start: `${y}-01-01`, end: `${y}-12-31`, label: String(y) };
}

export function previousRange(period: Period, offset: number, current: DateRange): DateRange {
  if (period !== 'custom') return getRange(period, offset - 1);
  const s = parseDate(current.start);
  const e = parseDate(current.end);
  const len = Math.round((e.getTime() - s.getTime()) / 86400000) + 1;
  const pe = addDays(s, -1);
  const ps = addDays(pe, -(len - 1));
  return {
    start: fmtDate(ps),
    end: fmtDate(pe),
    label: `${fmtDate(ps)} ${translate('range.to')} ${fmtDate(pe)}`,
  };
}
