import { useCallback, useMemo, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { useColors } from '../theme/useColors';
import { formatRupiah } from '../utils/format';
import {
  getRange,
  todayStr,
  previousRange,
  isValidDate,
  parseDate,
  addDays,
  fmtDate,
  type Period,
  type DateRange,
} from '../utils/date';
import {
  getTotals,
  getExpenseByCategory,
  getDailySums,
  type Totals,
  type CategoryTotal,
  type DailySum,
} from '../db/analysisRepo';
import BarChart, { type Bucket } from '../components/BarChart';
import DonutChart from '../components/DonutChart';
import { categoryColor } from '../components/CategoryIcon';

const PERIODS: { key: Period; label: string }[] = [
  { key: 'week', label: 'Mingguan' },
  { key: 'month', label: 'Bulanan' },
  { key: 'year', label: 'Tahunan' },
  { key: 'custom', label: 'Kustom' },
];

function buildBuckets(period: Period, range: DateRange, dailies: DailySum[]): Bucket[] {
  const map = new Map(dailies.map((d) => [d.transaction_date, d]));
  const s = parseDate(range.start);

  if (period === 'week') {
    const names = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    return names.map((label, i) => {
      const d = map.get(fmtDate(addDays(s, i)));
      return { label, income: d?.income ?? 0, expense: d?.expense ?? 0 };
    });
  }

  if (period === 'year') {
    const names = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
    const b: Bucket[] = names.map((label) => ({ label, income: 0, expense: 0 }));
    for (const d of dailies) {
      const m = parseInt(d.transaction_date.slice(5, 7), 10) - 1;
      b[m].income += d.income;
      b[m].expense += d.expense;
    }
    return b;
  }

  if (period === 'month') {
    const days = parseDate(range.end).getDate();
    const n = Math.ceil(days / 7);
    const b: Bucket[] = Array.from({ length: n }, (_, i) => ({
      label: `${i * 7 + 1}-${Math.min(days, i * 7 + 7)}`,
      income: 0,
      expense: 0,
    }));
    for (const d of dailies) {
      const day = parseInt(d.transaction_date.slice(8, 10), 10);
      const i = Math.min(n - 1, Math.floor((day - 1) / 7));
      b[i].income += d.income;
      b[i].expense += d.expense;
    }
    return b;
  }

  const len = Math.round((parseDate(range.end).getTime() - s.getTime()) / 86400000) + 1;
  if (len > 31) return [];
  return Array.from({ length: len }, (_, i) => {
    const dt = addDays(s, i);
    const d = map.get(fmtDate(dt));
    return { label: String(dt.getDate()), income: d?.income ?? 0, expense: d?.expense ?? 0 };
  });
}

export default function AnalisisScreen() {
  const db = useSQLiteContext();
  const colors = useColors();

  const [period, setPeriod] = useState<Period>('month');
  const [offset, setOffset] = useState(0);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [totals, setTotals] = useState<Totals>({ income: 0, expense: 0 });
  const [prevTotals, setPrevTotals] = useState<Totals>({ income: 0, expense: 0 });
  const [cats, setCats] = useState<CategoryTotal[]>([]);
  const [prevCats, setPrevCats] = useState<CategoryTotal[]>([]);
  const [buckets, setBuckets] = useState<Bucket[]>([]);

  const range: DateRange | null = useMemo(() => {
    if (period === 'custom') {
      if (isValidDate(from) && isValidDate(to) && from <= to) {
        return { start: from, end: to, label: `${from} s/d ${to}` };
      }
      return null;
    }
    return getRange(period, offset);
  }, [period, offset, from, to]);

  useFocusEffect(
    useCallback(() => {
      if (!range) {
        setTotals({ income: 0, expense: 0 });
        setPrevTotals({ income: 0, expense: 0 });
        setPrevCats([]);
        setCats([]);
        setBuckets([]);
        return;
      }
      (async () => {
        const prev = previousRange(period, offset, range);
        setTotals(await getTotals(db, range.start, range.end));
        setPrevTotals(await getTotals(db, prev.start, prev.end));
        setCats(await getExpenseByCategory(db, range.start, range.end));
        setPrevCats(await getExpenseByCategory(db, prev.start, prev.end));
        const dailies = await getDailySums(db, range.start, range.end);
        setBuckets(buildBuckets(period, range, dailies));
      })();
    }, [db, range, period, offset])
  );

  const changePeriod = (p: Period) => {
    setPeriod(p);
    setOffset(0);
  };

  const selisih = totals.income - totals.expense;
  const diffExpense = totals.expense - prevTotals.expense;
  const diffPct =
    prevTotals.expense > 0 ? Math.round((Math.abs(diffExpense) / prevTotals.expense) * 100) : 0;

  const card = {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  };
  const input = {
    color: colors.text,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {PERIODS.map((p) => (
          <Pressable
            key={p.key}
            onPress={() => changePeriod(p.key)}
            style={{
              paddingVertical: 8,
              paddingHorizontal: 14,
              borderRadius: 12,
              marginRight: 8,
              marginBottom: 8,
              backgroundColor: period === p.key ? colors.primary : colors.primarySoft,
            }}
          >
            <Text style={{ color: period === p.key ? '#fff' : colors.text }}>{p.label}</Text>
          </Pressable>
        ))}
      </View>

      {period === 'custom' ? (
        <View style={{ marginBottom: 4 }}>
          <TextInput
            value={from}
            onChangeText={setFrom}
            placeholder="Dari (YYYY-MM-DD)"
            placeholderTextColor={colors.muted}
            keyboardType="numbers-and-punctuation"
            style={input}
          />
          <TextInput
            value={to}
            onChangeText={setTo}
            placeholder="Sampai (YYYY-MM-DD)"
            placeholderTextColor={colors.muted}
            keyboardType="numbers-and-punctuation"
            style={input}
          />
          {!range && (
            <Text style={{ color: colors.muted, marginBottom: 8 }}>
              Isi kedua tanggal dengan benar (tanggal awal tidak boleh setelah tanggal akhir).
            </Text>
          )}
        </View>
      ) : (
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <Pressable onPress={() => setOffset((o) => o - 1)} style={{ padding: 8 }}>
            <Text style={{ color: colors.primary, fontSize: 20 }}>‹</Text>
          </Pressable>
          <Text style={{ color: colors.text, fontWeight: '600' }}>{range?.label}</Text>
          <Pressable
            onPress={() => setOffset((o) => Math.min(0, o + 1))}
            disabled={offset >= 0}
            style={{ padding: 8, opacity: offset >= 0 ? 0.3 : 1 }}
          >
            <Text style={{ color: colors.primary, fontSize: 20 }}>›</Text>
          </Pressable>
        </View>
      )}

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={[card, { flex: 1 }]}>
          <Text style={{ color: colors.muted, fontSize: 12 }}>Pemasukan</Text>
          <Text style={{ color: colors.primary, fontWeight: '700', marginTop: 4 }}>
            {formatRupiah(totals.income)}
          </Text>
        </View>
        <View style={[card, { flex: 1 }]}>
          <Text style={{ color: colors.muted, fontSize: 12 }}>Pengeluaran</Text>
          <Text style={{ color: '#DC2626', fontWeight: '700', marginTop: 4 }}>
            {formatRupiah(totals.expense)}
          </Text>
        </View>
      </View>
      <View style={card}>
        <Text style={{ color: colors.muted, fontSize: 12 }}>Selisih</Text>
        <Text
          style={{
            color: selisih >= 0 ? colors.primary : '#DC2626',
            fontWeight: '700',
            fontSize: 18,
            marginTop: 4,
          }}
        >
          {formatRupiah(selisih)}
        </Text>
      </View>

      <View style={card}>
        <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 12 }}>Grafik</Text>
        {buckets.length > 0 ? (
          <BarChart data={buckets} />
        ) : (
          <Text style={{ color: colors.muted }}>
            {range ? 'Rentang terlalu panjang untuk grafik (maks 31 hari).' : 'Pilih rentang tanggal dulu.'}
          </Text>
        )}
      </View>

      <View style={card}>
        <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 8 }}>
          Dibanding periode sebelumnya
        </Text>
        <Text style={{ color: colors.muted }}>
          Pengeluaran sebelumnya: {formatRupiah(prevTotals.expense)}
        </Text>
        {prevTotals.expense === 0 ? (
          <Text style={{ color: colors.muted, marginTop: 4 }}>
            Belum ada pengeluaran di periode sebelumnya untuk dibandingkan.
          </Text>
        ) : diffExpense === 0 ? (
          <Text style={{ color: colors.text, marginTop: 4 }}>Sama dengan periode sebelumnya.</Text>
        ) : (
          <Text
            style={{
              color: diffExpense > 0 ? '#DC2626' : colors.primary,
              fontWeight: '600',
              marginTop: 4,
            }}
          >
            {diffExpense > 0 ? 'Naik' : 'Turun'} {formatRupiah(Math.abs(diffExpense))} ({diffPct}%)
          </Text>
        )}
      </View>

      {cats.length > 0 && range && (() => {
        const lines: string[] = [];
        const top = cats[0];
        const topPct = totals.expense > 0 ? Math.round((top.total / totals.expense) * 100) : 0;
        lines.push(`${top.name} adalah pengeluaran terbesar (${topPct}% dari total).`);
        let best: { name: string; diff: number; pct: number; prev: number } | null = null;
        for (const c of cats) {
          const p = prevCats.find((x) => x.name === c.name);
          if (!p || p.total <= 0) continue;
          const diff = c.total - p.total;
          const pct = Math.round((Math.abs(diff) / p.total) * 100);
          if (pct >= 20 && Math.abs(diff) >= 10000 && (!best || Math.abs(diff) > Math.abs(best.diff))) {
            best = { name: c.name, diff, pct, prev: p.total };
          }
        }
        if (best) {
          lines.push(best.prev >= 20000 && best.pct <= 200 ? `${best.name} ${best.diff > 0 ? "naik" : "turun"} ${best.pct}% dibanding periode sebelumnya.` : `${best.name} ${best.diff > 0 ? "naik" : "turun"} ${formatRupiah(Math.abs(best.diff))} dibanding periode sebelumnya.`);
        }
        const endStr = range.end < todayStr() ? range.end : todayStr();
        const days = Math.max(
          1,
          Math.round((parseDate(endStr).getTime() - parseDate(range.start).getTime()) / 86400000) + 1
        );
        lines.push(`Rata-rata pengeluaran ${formatRupiah(Math.round(totals.expense / days))} per hari.`);
        return (
          <View style={card}>
            <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 8 }}>Insight</Text>
            {lines.map((l, i) => (
              <Text key={i} style={{ color: colors.text, marginBottom: 6 }}>
                {l}
              </Text>
            ))}
          </View>
        );
      })()}

      <View style={card}>
        <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 8 }}>
          Pengeluaran per kategori
        </Text>
        {cats.length === 0 && <Text style={{ color: colors.muted }}>Belum ada pengeluaran.</Text>}
        {cats.length > 0 && (
          <View style={{ alignItems: 'center', marginVertical: 8 }}>
            <DonutChart
              data={cats.map((c) => ({ name: c.name, total: c.total, color: categoryColor(c.name) }))}
              centerTop="Total"
              centerBottom={formatRupiah(totals.expense)}
            />
          </View>
        )}
        {cats.map((c) => {
          const pct = totals.expense > 0 ? Math.round((c.total / totals.expense) * 100) : 0;
          return (
            <View key={c.name} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7 }}>
              <View
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: categoryColor(c.name),
                  marginRight: 10,
                }}
              />
              <Text style={{ color: colors.text, flex: 1 }}>{c.name}</Text>
              <Text style={{ color: colors.muted }}>
                {formatRupiah(c.total)} · {pct}%
              </Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}
