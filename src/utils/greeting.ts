import { todayStr, fmtDate, parseDate, addDays } from './date';
import { translate } from '../i18n';

// Array yang isinya ikut bahasa aktif (dipakai file lain: MON[bulan - 1])
export const MON: string[] = new Array(12).fill('');
for (let i = 0; i < 12; i++) {
  Object.defineProperty(MON, i, { get: () => translate('mon.' + i), enumerable: true });
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 11) return translate('greet.1');
  if (h < 15) return translate('greet.2');
  if (h < 18) return translate('greet.3');
  return translate('greet.4');
}

export function todayLong(): string {
  const d = new Date();
  return translate('fmt.todayLong')
    .replace('{wd}', translate('wd.' + d.getDay()))
    .replace('{d}', String(d.getDate()))
    .replace('{m}', translate('month.' + d.getMonth()));
}

export function relDay(s: string): string {
  const t = todayStr();
  if (s === t) return translate('day.today');
  if (s === fmtDate(addDays(parseDate(t), -1))) return translate('day.yesterday');
  const [, m, d] = s.split('-').map(Number);
  return translate('fmt.short').replace('{d}', String(d)).replace('{m}', MON[m - 1]);
}
