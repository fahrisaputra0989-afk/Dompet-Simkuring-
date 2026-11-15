export function formatRupiah(n: number): string {
  const sign = n < 0 ? '-' : '';
  return `${sign}Rp ${Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export function parseRupiah(s: string): number {
  const digits = s.replace(/\D/g, '');
  return digits ? parseInt(digits, 10) : 0;
}

export function usageColor(pct: number, primary: string): string {
  if (pct >= 100) return '#DC2626';
  if (pct >= 80) return '#D97706';
  return primary;
}

// Nominal mata uang apa pun. IDR memakai format rupiah yang sudah ada.
export function formatMoney(n: number, code: string): string {
  if (code === 'IDR') return formatRupiah(n);
  const neg = n < 0 ? '-' : '';
  const [i, d] = Math.abs(n).toFixed(2).split('.');
  const int = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return neg + code + ' ' + int + (d === '00' ? '' : ',' + d);
}
