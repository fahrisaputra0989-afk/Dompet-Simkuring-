import { nm } from '../i18n';
import { useCallback, useMemo, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { useColors } from '../theme/useColors';
import { CompareCard, InsightCard } from '../components/AnalisisCards';
import { formatRupiah } from '../utils/format';
import { useLang, translate } from '../i18n';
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
import { CategoryIcon, categoryColor } from '../components/CategoryIcon';

const PERIODS: { key: Period; label: string }[] = [
  { key: 'week', label: 'ana.week' },
  { key: 'month', label: 'ana.month' },
  { key: 'year', label: 'ana.year' },
  { key: 'custom', label: 'ana.custom' },
];

function buildBuckets(period: Period, range: DateRange, dailies: DailySum[]): Bucket[] {
  const map = new Map(dailies.map((d) => [d.transaction_date, d]));
  const s = parseDate(range.start);

  if (period === 'week') {
    const names = translate('ana.wk').split(',');
    return names.map((label, i) => {
      const d = map.get(fmtDate(addDays(s, i)));
      return { label, income: d?.income ?? 0, expense: d?.expense ?? 0 };
    });
  }

  if (period === 'year') {
    const names = translate('ana.yr').split(',');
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
  const { t } = useLang();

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
        return { start: from, end: to, label: `${from} ${translate('range.to')} ${to}` };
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
            <Text style={{ color: period === p.key ? '#fff' : colors.text }}>{t(p.label)}</Text>
          </Pressable>
        ))}
      </View>

      {period === 'custom' ? (
        <View style={{ marginBottom: 4 }}>
          <TextInput
            value={from}
            onChangeText={setFrom}
            placeholder={t('ana.from')}
            placeholderTextColor={colors.muted}
            keyboardType="numbers-and-punctuation"
            style={input}
          />
          <TextInput
            value={to}
            onChangeText={setTo}
            placeholder={t('ana.to')}
            placeholderTextColor={colors.muted}
            keyboardType="numbers-and-punctuation"
            style={input}
          />
          {!range && (
            <Text style={{ color: colors.muted, marginBottom: 8 }}>{t('ana.fillDates')}</Text>
          )}
        </View>
      ) : (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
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
          <Text style={{ color: colors.muted, fontSize: 12 }}>{t('ana.income')}</Text>
          <Text style={{ color: colors.primary, fontWeight: '700', marginTop: 4 }}>
            {formatRupiah(totals.income)}
          </Text>
        </View>
        <View style={[card, { flex: 1 }]}>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{t('ana.expense')}</Text>
          <Text style={{ color: '#DC2626', fontWeight: '700', marginTop: 4 }}>
            {formatRupiah(totals.expense)}
          </Text>
        </View>
      </View>
      <View style={card}>
        <Text style={{ color: colors.muted, fontSize: 12 }}>{t('ana.diff')}</Text>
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
        <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 12 }}>{t('ana.chart')}</Text>
        {buckets.length > 0 ? (
          <BarChart data={buckets} />
        ) : (
          <Text style={{ color: colors.muted }}>
            {range ? t('ana.tooLong') : t('ana.pickRange')}
          </Text>
        )}
      </View>

      <CompareCard current={totals.expense} previous={prevTotals.expense} />

      {cats.length > 0 && range && (() => {
        const top = cats[0];
        const topPct = totals.expense > 0 ? Math.round((top.total / totals.expense) * 100) : 0;
        const endStr = range.end < todayStr() ? range.end : todayStr();
        const days = Math.max(
          1,
          Math.round((parseDate(endStr).getTime() - parseDate(range.start).getTime()) / 86400000) + 1
        );
        return (
          <InsightCard
            topName={nm(top.name)}
            topPct={topPct}
            topColor={categoryColor(top.name)}
            avgPerDay={Math.round(totals.expense / days)}
          />
        );
      })()}

      <View style={card}>
        <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 8 }}>{t('ana.perCat')}</Text>
        {cats.length === 0 && <Text style={{ color: colors.muted }}>{t('ana.noExp')}</Text>}
        {cats.length > 0 && (
          <View style={{ alignItems: 'center', marginVertical: 8 }}>
            <DonutChart
              data={cats.map((c) => ({ name: c.name, total: c.total, color: categoryColor(c.name) }))}
              centerTop={t('ana.total')}
              centerBottom={formatRupiah(totals.expense)}
            />
          </View>
        )}
        {cats.map((c) => {
          const pct = totals.expense > 0 ? Math.round((c.total / totals.expense) * 100) : 0;
          const tint = categoryColor(c.name);
          return (
            <View key={c.name} style={{ marginTop: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <CategoryIcon seed={c.name} size={38} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '600' }}>{nm(c.name)}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{formatRupiah(c.total)}</Text>
                </View>
                <Text style={{ color: tint, fontWeight: '700' }}>{pct}%</Text>
              </View>
              <View style={{ height: 7, borderRadius: 10, backgroundColor: colors.primarySoft, overflow: 'hidden', marginTop: 9 }}>
                <View style={{ width: `${Math.min(100, pct)}%`, height: 7, borderRadius: 10, backgroundColor: tint }} />
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}
