import { nm } from '../i18n';
import { useCallback, useMemo, useState } from 'react';
import { View, TextInput, Pressable, SectionList, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../theme/useColors';
import T from '../components/T';
import { CategoryIcon } from '../components/CategoryIcon';
import Snackbar from '../components/Snackbar';
import SwipeRow from '../components/SwipeRow';
import { useQuickAdd } from '../context/QuickAdd';
import { formatRupiah, formatMoney } from '../utils/format';
import { flagOf } from '../components/CurrencyPicker';
import { relDay } from '../utils/greeting';
import { getAllCategories, type Category } from '../db/categoryRepo';
import { getTransactions, addTransaction, addTransfer, deleteTransaction, type TxRow, type TxType } from '../db/transactionRepo';
import { fmtDate, addDays, todayStr } from '../utils/date';
import { useLang } from '../i18n';

type DateRange = { key: string; from: string; to: string } | null;
const DATE_CHIPS: { key: string; label: string; get: () => DateRange }[] = [
  { key: 'all', label: 'tx.dAll', get: () => null },
  { key: 'today', label: 'tx.dToday', get: () => { const t = todayStr(); return { key: 'today', from: t, to: t }; } },
  { key: 'yesterday', label: 'tx.dYest', get: () => { const y = fmtDate(addDays(new Date(), -1)); return { key: 'yesterday', from: y, to: y }; } },
  { key: 'month', label: 'tx.dMonth', get: () => { const t = todayStr(); return { key: 'month', from: t.slice(0, 7) + '-01', to: t }; } },
  { key: 'lastmonth', label: 'tx.dLast', get: () => { const n = new Date(); return { key: 'lastmonth', from: fmtDate(new Date(n.getFullYear(), n.getMonth() - 1, 1)), to: fmtDate(new Date(n.getFullYear(), n.getMonth(), 0)) }; } },
  { key: '7d', label: 'tx.d7', get: () => ({ key: '7d', from: fmtDate(addDays(new Date(), -6)), to: todayStr() }) },
  { key: '30d', label: 'tx.d30', get: () => ({ key: '30d', from: fmtDate(addDays(new Date(), -29)), to: todayStr() }) },
];

const TYPES: { key: TxType | null; label: string }[] = [
  { key: null, label: 'tx.fAll' },
  { key: 'expense', label: 'tx.fExp' },
  { key: 'income', label: 'tx.fInc' },
  { key: 'transfer', label: 'tx.transfer' },
];

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingVertical: 7,
        paddingHorizontal: 14,
        borderRadius: 999,
        marginRight: 8,
        backgroundColor: active ? colors.primary : colors.card,
        borderWidth: 1,
        borderColor: active ? colors.primary : colors.border,
      }}
    >
      <T v="caption" color={active ? '#fff' : colors.text}>
        {label}
      </T>
    </Pressable>
  );
}

type Section = { date: string; net: number; data: TxRow[] };

export default function TransaksiScreen() {
  const db = useSQLiteContext();
  const { open } = useQuickAdd();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const [rows, setRows] = useState<TxRow[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [fType, setFType] = useState<TxType | null>(null);
  const [fCat, setFCat] = useState<number | null>(null);
  const [showCats, setShowCats] = useState(false);
  const [deleted, setDeleted] = useState<TxRow | null>(null);
  const [showDates, setShowDates] = useState(false);
  const [range, setRange] = useState<DateRange>(null);

  const remove = async (r: TxRow) => {
    await deleteTransaction(db, r.id);
    setDeleted(r);
    load();
  };

  const undo = async () => {
    const r = deleted;
    if (!r) return;
    if (r.type === 'transfer') {
      await addTransfer(db, {
        amount: r.amount,
        fromId: r.from_wallet_id as number,
        toId: r.to_wallet_id as number,
        date: r.transaction_date,
        note: r.note ?? '',
        orig: r.orig_currency && r.orig_amount && r.fx_rate ? { amount: r.orig_amount, currency: r.orig_currency, rate: r.fx_rate } : undefined,
      });
    } else {
      await addTransaction(db, {
        type: r.type as any,
        amount: r.amount,
        walletId: r.wallet_id as number,
        categoryId: r.category_id as number,
        date: r.transaction_date,
        note: r.note ?? '',
        orig: r.orig_currency && r.orig_amount && r.fx_rate ? { amount: r.orig_amount, currency: r.orig_currency, rate: r.fx_rate } : undefined,
      });
    }
    load();
  };

  const load = useCallback(async () => {
    setCats(await getAllCategories(db));
    setRows(await getTransactions(db, 200, { search, type: fType, categoryId: fCat, dateFrom: range?.from, dateTo: range?.to }));
  }, [db, search, fType, fCat, range]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const sections: Section[] = useMemo(() => {
    const out: Section[] = [];
    for (const r of rows) {
      let s = out[out.length - 1];
      if (!s || s.date !== r.transaction_date) {
        s = { date: r.transaction_date, net: 0, data: [] };
        out.push(s);
      }
      s.data.push(r);
      if (r.type === 'income') s.net += r.amount;
      else if (r.type === 'expense') s.net -= r.amount;
    }
    return out;
  }, [rows]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.card,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 12,
            marginTop: 12,
          }}
        >
          <Ionicons name="search-outline" size={18} color={colors.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('tx.search')}
            placeholderTextColor={colors.muted}
            style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 8, color: colors.text }}
          />
          <Pressable onPress={() => setShowDates((v) => !v)} hitSlop={8} style={{ marginRight: 14 }}>
            <Ionicons name={showDates || range ? 'calendar' : 'calendar-outline'} size={18} color={range ? colors.primary : colors.muted} />
          </Pressable>
          <Pressable onPress={() => setShowCats((v) => !v)} hitSlop={8}>
            <Ionicons
              name={showCats || fCat != null ? 'funnel' : 'funnel-outline'}
              size={18}
              color={fCat != null ? colors.primary : colors.muted}
            />
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
          {TYPES.map((ty) => (
            <Chip key={ty.label} label={t(ty.label)} active={fType === ty.key} onPress={() => setFType(ty.key)} />
          ))}
        </ScrollView>
        {showCats && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
            <Chip label={t('tx.allCat')} active={fCat == null} onPress={() => setFCat(null)} />
            {cats.map((c) => (
              <Chip key={c.id} label={c.name} active={fCat === c.id} onPress={() => setFCat(c.id)} />
            ))}
          </ScrollView>
        )}
        {showDates && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
            {DATE_CHIPS.map((d) => (
              <Chip key={d.key} label={t(d.label)} active={(range?.key ?? 'all') === d.key} onPress={() => setRange(d.get())} />
            ))}
          </ScrollView>
        )}
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(r) => String(r.id)}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 130, paddingTop: 8 }}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 60 }}>
            <Ionicons name="receipt-outline" size={32} color={colors.muted} />
            <T v="body" muted style={{ marginTop: 8 }}>
              {t('home.empty')}
            </T>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              paddingTop: 16,
              paddingBottom: 6,
            }}
          >
            <T v="label" muted>
              {relDay(section.date)}
            </T>
            <T v="caption" muted>
              {section.net === 0 ? '' : (section.net > 0 ? '+' : '-') + formatRupiah(Math.abs(section.net))}
            </T>
          </View>
        )}
        renderItem={({ item: r, index, section }) => {
          const isTransfer = r.type === 'transfer';
          const isIncome = r.type === 'income';
          const tint = isTransfer ? colors.text : isIncome ? colors.income : colors.expense;
          const first = index === 0;
          const last = index === section.data.length - 1;
          return (
            <SwipeRow onDelete={() => remove(r)} radiusTop={first ? 16 : 0} radiusBottom={last ? 16 : 0}>
            <Pressable onPress={() => open(r)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: colors.card,
                paddingVertical: 12,
                paddingHorizontal: 12,
                borderTopLeftRadius: first ? 16 : 0,
                borderTopRightRadius: first ? 16 : 0,
                borderBottomLeftRadius: last ? 16 : 0,
                borderBottomRightRadius: last ? 16 : 0,
                borderBottomWidth: last ? 0 : 1,
                borderBottomColor: colors.border,
              }}
            >
              <View style={{ marginRight: 12 }}>
                <CategoryIcon icon={r.category_icon} seed={r.category_name} transfer={isTransfer} />
              </View>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <T v="label" numberOfLines={1}>
                  {isTransfer ? t('tx.transfer') : nm(r.category_name)}
                </T>
                <T v="caption" muted numberOfLines={1}>
                  {isTransfer ? `${nm(r.from_name)} → ${nm(r.to_name)}` : nm(r.wallet_name)}
                  {r.note ? ` · ${r.note}` : ''}
                </T>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <T v="label" color={tint}>
                  {isIncome ? '+' : isTransfer ? '' : '-'}
                  {formatRupiah(r.amount)}
                </T>
                {r.orig_currency && r.orig_amount ? (
                  <T v="caption" muted>
                    {flagOf(r.orig_currency)} {formatMoney(r.orig_amount, r.orig_currency)}
                  </T>
                ) : null}
              </View>
            </Pressable>
            </SwipeRow>
          );
        }}
      />
      <Snackbar message={deleted ? t('tx.deleted') : null} actionLabel={t('tx.undo')} onAction={undo} onDismiss={() => setDeleted(null)} />
    </View>
  );
}
