import { translate } from '../i18n';
import { type SQLiteDatabase } from 'expo-sqlite';
import { addDays, fmtDate, parseDate, todayStr } from '../utils/date';

export type Freq = 'daily' | 'weekly' | 'monthly';

export type RuleRow = {
  id: number;
  type: 'income' | 'expense';
  amount: number;
  wallet_id: number;
  category_id: number;
  note: string | null;
  frequency: Freq;
  anchor_day: number;
  next_date: string;
  is_active: number;
  category_name: string | null;
  category_icon: string | null;
  wallet_name: string | null;
};

type RuleBase = Omit<RuleRow, 'category_name' | 'category_icon' | 'wallet_name'>;

// Tanggal kejadian berikutnya. Bulanan: tetap di tanggal awal, kalau bulannya
// lebih pendek (mis. 31 Jan -> 28 Feb) dipakai hari terakhir bulan itu.
export function nextDate(freq: Freq, current: string, anchorDay: number): string {
  const d = parseDate(current);
  if (freq === 'daily') return fmtDate(addDays(d, 1));
  if (freq === 'weekly') return fmtDate(addDays(d, 7));
  const t = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  return fmtDate(new Date(t.getFullYear(), t.getMonth(), Math.min(anchorDay, last)));
}

export function scheduleLabel(r: { frequency: Freq; anchor_day: number }): string {
  if (r.frequency === 'daily') return translate('sch.daily');
  if (r.frequency === 'weekly') return translate('sch.weekly');
  return translate('sch.monthly') + ' ' + r.anchor_day;
}

export async function getRules(db: SQLiteDatabase): Promise<RuleRow[]> {
  return db.getAllAsync<RuleRow>(
    `SELECT r.id, r.type, r.amount, r.wallet_id, r.category_id, r.note, r.frequency,
            r.anchor_day, r.next_date, r.is_active,
            c.name AS category_name, c.icon AS category_icon, w.name AS wallet_name
     FROM recurring_rules r
     LEFT JOIN categories c ON c.id = r.category_id
     LEFT JOIN wallets w ON w.id = r.wallet_id
     ORDER BY r.is_active DESC, r.next_date ASC, r.id DESC`
  );
}

export async function addRule(
  db: SQLiteDatabase,
  p: {
    type: 'income' | 'expense';
    amount: number;
    walletId: number;
    categoryId: number;
    note: string;
    frequency: Freq;
    startDate: string;
  }
) {
  await db.runAsync(
    `INSERT INTO recurring_rules
       (type, amount, wallet_id, category_id, note, frequency, anchor_day, next_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    p.type,
    p.amount,
    p.walletId,
    p.categoryId,
    p.note.trim() || null,
    p.frequency,
    parseDate(p.startDate).getDate(),
    p.startDate
  );
}

export async function deleteRule(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM recurring_rules WHERE id = ?', id);
}

// Menjeda: berhenti mencatat. Mengaktifkan lagi: periode yang dilewati selama
// dijeda TIDAK ikut dicatat, lanjut dari tanggal terdekat yang belum lewat.
export async function setRuleActive(
  db: SQLiteDatabase,
  id: number,
  active: boolean,
  today: string = todayStr()
) {
  if (!active) {
    await db.runAsync('UPDATE recurring_rules SET is_active = 0 WHERE id = ?', id);
    return;
  }
  const r = await db.getFirstAsync<{ frequency: Freq; anchor_day: number; next_date: string }>(
    'SELECT frequency, anchor_day, next_date FROM recurring_rules WHERE id = ?',
    id
  );
  if (!r) return;
  let next = r.next_date;
  let n = 0;
  while (next < today && n < 2000) {
    next = nextDate(r.frequency, next, r.anchor_day);
    n++;
  }
  await db.runAsync(
    'UPDATE recurring_rules SET is_active = 1, next_date = ? WHERE id = ?',
    next,
    id
  );
}

async function doRun(db: SQLiteDatabase, today: string): Promise<number> {
  const rules = await db.getAllAsync<RuleBase>(
    `SELECT id, type, amount, wallet_id, category_id, note, frequency, anchor_day, next_date, is_active
     FROM recurring_rules
     WHERE is_active = 1 AND next_date <= ?`,
    today
  );
  let made = 0;
  for (const r of rules) {
    try {
      await db.withTransactionAsync(async () => {
        let next = r.next_date;
        let n = 0;
        while (next <= today && n < 400) {
          await db.runAsync(
            `INSERT INTO transactions (type, amount, wallet_id, category_id, transaction_date, note)
             VALUES (?, ?, ?, ?, ?, ?)`,
            r.type,
            r.amount,
            r.wallet_id,
            r.category_id,
            next,
            r.note
          );
          next = nextDate(r.frequency, next, r.anchor_day);
          n++;
        }
        await db.runAsync('UPDATE recurring_rules SET next_date = ? WHERE id = ?', next, r.id);
        made += n;
      });
    } catch {
      // dompet/kategori sudah tidak valid: jedakan aturan ini, jangan ganggu yang lain
      try {
        await db.runAsync('UPDATE recurring_rules SET is_active = 0 WHERE id = ?', r.id);
      } catch {}
    }
  }
  return made;
}

let inflight: Promise<number> | null = null;

// Mencatat semua transaksi berulang yang sudah jatuh tempo (termasuk yang terlewat).
// Mengembalikan jumlah transaksi baru. Dijaga agar tidak jalan dobel bersamaan.
export function runRecurring(db: SQLiteDatabase, today: string = todayStr()): Promise<number> {
  if (!inflight) {
    inflight = doRun(db, today).finally(() => {
      inflight = null;
    });
  }
  return inflight;
}
