import { todayStr, fmtDate, parseDate, addDays } from './date';

export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN_PENUH = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export function todayLong(): string {
  const d = new Date();
  return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN_PENUH[d.getMonth()]}`;
}

export function relDay(s: string): string {
  const t = todayStr();
  if (s === t) return 'Hari ini';
  if (s === fmtDate(addDays(parseDate(t), -1))) return 'Kemarin';
  const [, m, d] = s.split('-').map(Number);
  return `${d} ${MON[m - 1]}`;
}
