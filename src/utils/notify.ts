import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import Storage from 'expo-sqlite/kv-store';
import { type SQLiteDatabase } from 'expo-sqlite';
import { addDays, fmtDate, parseDate } from './date';
import { formatRupiah } from './format';
import { nextDate, type Freq } from '../db/recurringRepo';

const CH = 'dompetku';
const MAX_DATE_ITEMS = 59; // batas aman jumlah notifikasi terjadwal (pengingat harian dihitung 1)
const HORIZON_DAYS = 45;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
} catch {}

// ---------- pengaturan (disimpan di HP, bukan di database) ----------

export type NotifFlag = 'on' | 'due' | 'budget' | 'goal' | 'daily';
export type NotifSettings = Record<NotifFlag, boolean> & { dailyHour: number };

const KEY: Record<NotifFlag, string> = {
  on: 'notif_on',
  due: 'notif_due',
  budget: 'notif_budget',
  goal: 'notif_goal',
  daily: 'notif_daily',
};
const DEFAULTS: Record<NotifFlag, boolean> = { on: false, due: true, budget: true, goal: true, daily: false };
const HOUR_KEY = 'notif_daily_hour';
export const DAILY_HOURS = [8, 12, 20];

export function getNotifSettings(): NotifSettings {
  const out: Record<NotifFlag, boolean> = { ...DEFAULTS };
  let dailyHour = 20;
  try {
    for (const k of Object.keys(KEY) as NotifFlag[]) {
      const v = Storage.getItemSync(KEY[k]);
      if (v != null) out[k] = v === '1';
    }
    const h = Storage.getItemSync(HOUR_KEY);
    if (h != null && DAILY_HOURS.includes(Number(h))) dailyHour = Number(h);
  } catch {}
  return { ...out, dailyHour };
}

export function setNotifFlag(k: NotifFlag, v: boolean) {
  try {
    Storage.setItemSync(KEY[k], v ? '1' : '0');
  } catch {}
}

export function setDailyHour(h: number) {
  try {
    Storage.setItemSync(HOUR_KEY, String(h));
  } catch {}
}

// ---------- izin & channel ----------

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(CH, {
      name: 'DompetKu',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  } catch {}
}

async function hasPermission(): Promise<boolean> {
  try {
    return !!(await Notifications.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

export async function requestNotifPermission(): Promise<boolean> {
  await ensureChannel();
  try {
    if (await hasPermission()) return true;
    return !!(await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

export async function sendTestNotification() {
  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Tes notifikasi', body: 'Kalau ini muncul, notifikasi DompetKu sudah bekerja.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3, channelId: CH },
  });
}

// ---------- notifikasi terjadwal ----------

type Planned = { when: Date; title: string; body: string };

function at(dateStr: string, hour: number): Date {
  const d = parseDate(dateStr);
  d.setHours(hour, 0, 0, 0);
  return d;
}

type DueRule = {
  type: 'income' | 'expense';
  amount: number;
  note: string | null;
  category_name: string | null;
  frequency: Freq;
  anchor_day: number;
  next_date: string;
};

// Tagihan/pemasukan berulang: pengingat H-1 dan hari-H jam 08.00 (45 hari ke depan).
async function planDue(db: SQLiteDatabase, today: string): Promise<Planned[]> {
  const rules = await db.getAllAsync<DueRule>(
    `SELECT r.type, r.amount, r.note, c.name AS category_name, r.frequency, r.anchor_day, r.next_date
     FROM recurring_rules r
     LEFT JOIN categories c ON c.id = r.category_id
     WHERE r.is_active = 1`
  );
  const horizon = fmtDate(addDays(parseDate(today), HORIZON_DAYS));
  const out: Planned[] = [];
  for (const r of rules) {
    if (r.frequency === 'daily') continue; // terlalu sering, tidak perlu pengingat
    if (!DATE_RE.test(r.next_date)) continue;
    const name = r.note || r.category_name || 'Transaksi';
    const income = r.type === 'income';
    const body =
      name + ': ' + (income ? '+' : '-') + formatRupiah(r.amount) + '. Dicatat otomatis saat DompetKu dibuka.';
    let d = r.next_date;
    let kept = 0;
    let guard = 0;
    while (d <= horizon && kept < 6 && guard < 400) {
      guard++;
      if (d >= today) {
        out.push({
          when: at(fmtDate(addDays(parseDate(d), -1)), 8),
          title: income ? 'Besok ada pemasukan rutin' : 'Besok ada tagihan rutin',
          body,
        });
        out.push({
          when: at(d, 8),
          title: income ? 'Pemasukan rutin hari ini' : 'Tagihan rutin hari ini',
          body,
        });
        kept++;
      }
      d = nextDate(r.frequency, d, r.anchor_day);
    }
  }
  return out;
}

// Target tabungan yang punya tanggal: pengingat 7 hari dan 1 hari sebelumnya, jam 09.00.
async function planGoals(db: SQLiteDatabase): Promise<Planned[]> {
  const goals = await db.getAllAsync<{ name: string; target_date: string }>(
    "SELECT name, target_date FROM savings_goals WHERE status = 'active' AND target_date IS NOT NULL"
  );
  const out: Planned[] = [];
  for (const g of goals) {
    if (!DATE_RE.test(g.target_date)) continue;
    for (const [offset, label] of [
      [7, '7 hari lagi'],
      [1, 'besok'],
    ] as const) {
      out.push({
        when: at(fmtDate(addDays(parseDate(g.target_date), -offset)), 9),
        title: 'Target tabungan mendekat',
        body: g.name + ' tinggal ' + label + '.',
      });
    }
  }
  return out;
}

let lastSync = 0;
let chain: Promise<unknown> = Promise.resolve();

async function doSync(db: SQLiteDatabase, force: boolean, now: Date): Promise<number> {
  if (!force && now.getTime() - lastSync < 10 * 60 * 1000) return 0;
  lastSync = now.getTime();

  const s = getNotifSettings();
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!s.on) return 0;
  if (!(await hasPermission())) return 0;
  await ensureChannel();

  let count = 0;
  if (s.daily) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Sudah catat transaksi hari ini?',
        body: 'Luangkan semenit untuk mencatat pengeluaranmu.',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: s.dailyHour, minute: 0, channelId: CH },
    });
    count++;
  }

  const today = fmtDate(now);
  const planned: Planned[] = [];
  if (s.due) planned.push(...(await planDue(db, today)));
  if (s.goal) planned.push(...(await planGoals(db)));
  planned.sort((a, b) => a.when.getTime() - b.when.getTime());

  let dateItems = 0;
  for (const p of planned) {
    if (dateItems >= MAX_DATE_ITEMS) break;
    if (p.when.getTime() <= now.getTime() + 5000) continue; // sudah lewat
    await Notifications.scheduleNotificationAsync({
      content: { title: p.title, body: p.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.when, channelId: CH },
    });
    dateItems++;
    count++;
  }
  return count;
}

// Menjadwalkan ulang semua notifikasi. Dijalankan berurutan supaya tidak dobel.
// Tanpa force: dilewati kalau barusan dijalankan (< 10 menit).
export function syncNotifications(db: SQLiteDatabase, force = false, now: Date = new Date()): Promise<number> {
  const p = chain.then(
    () => doSync(db, force, now),
    () => doSync(db, force, now)
  );
  chain = p.catch(() => {});
  return p;
}

// ---------- peringatan anggaran (langsung muncul begitu batas terlewati) ----------

type BudgetRow = { id: number; name: string; period_start: string; limit_amount: number; spent: number };

// silent = true: hanya mencatat kondisi sekarang tanpa mengirim notifikasi
// (dipakai saat fitur baru dinyalakan, supaya anggaran lama yang sudah jebol tidak membanjiri).
export async function checkBudgetAlerts(
  db: SQLiteDatabase,
  now: Date = new Date(),
  silent = false
): Promise<number> {
  const s = getNotifSettings();
  if (!s.on || !s.budget) return 0;
  if (!(await hasPermission())) return 0;

  const today = fmtDate(now);
  const rows = await db.getAllAsync<BudgetRow>(
    `SELECT b.id, c.name, b.period_start, b.limit_amount,
            COALESCE((SELECT SUM(t.amount) FROM transactions t
                      WHERE t.type = 'expense' AND t.category_id = b.category_id
                        AND t.transaction_date >= b.period_start
                        AND t.transaction_date <= b.period_end), 0) AS spent
     FROM budgets b
     JOIN categories c ON c.id = b.category_id
     WHERE b.period_start <= ? AND b.period_end >= ?`,
    today,
    today
  );

  let sent = 0;
  for (const r of rows) {
    const pct = r.limit_amount > 0 ? (r.spent / r.limit_amount) * 100 : 0;
    const level = pct >= 100 ? 100 : pct >= 80 ? 80 : 0;
    if (!level) continue;
    const key = 'nb_' + r.id + '_' + r.period_start;
    let done = 0;
    try {
      done = Number(Storage.getItemSync(key) ?? 0);
      if (done >= level) continue;
      Storage.setItemSync(key, String(level));
    } catch {}
    if (silent) continue;

    const detail = formatRupiah(r.spent) + ' dari ' + formatRupiah(r.limit_amount);
    await ensureChannel();
    await Notifications.scheduleNotificationAsync({
      content:
        level >= 100
          ? { title: 'Anggaran terlampaui', body: r.name + ' melewati batas: ' + detail + '.' }
          : { title: 'Anggaran hampir habis', body: r.name + ' sudah ' + Math.floor(pct) + '% (' + detail + ').' },
      trigger: { channelId: CH },
    });
    sent++;
  }
  return sent;
}
