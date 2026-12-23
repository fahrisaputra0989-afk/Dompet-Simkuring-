import { nm } from '../i18n';
import { useCallback, useState } from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CurrencyPicker, { flagOf } from '../components/CurrencyPicker';
import { CategoryIcon } from '../components/CategoryIcon';
import T from '../components/T';
import Card from '../components/Card';
import Money from '../components/Money';
import BudgetSummaryCard from '../components/BudgetSummaryCard';
import SavingsSummaryCard from '../components/SavingsSummaryCard';
import { useColors } from '../theme/useColors';
import { useQuickAdd } from '../context/QuickAdd';
import { useLang } from '../i18n';
import { formatMoney, formatRupiah } from '../utils/format';
import { idrPer, loadKursCache, readCache, writeCache, relTime } from '../utils/pasar';
import { monthPrefix, monthLabel } from '../utils/date';
import { greeting, todayLong, relDay } from '../utils/greeting';
import AlatSection from './AlatScreen';
import { getWallets } from '../db/walletRepo';
import { getMonthSummary, type MonthSummary } from '../db/summaryRepo';
import { getTransactions, type TxRow } from '../db/transactionRepo';
import { checkBudgetAlerts, syncNotifications } from '../utils/notify';

export default function BerandaScreen() {
  const db = useSQLiteContext();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { open } = useQuickAdd();
  const { t } = useLang();
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<MonthSummary>({ income: 0, expense: 0 });
  const [recent, setRecent] = useState<TxRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [saldoCur, setSaldoCur] = useState<string>(() => readCache<string>('saldo_currency')?.data ?? 'IDR');
  const [pickOpen, setPickOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const wallets = await getWallets(db);
        setTotal(wallets.reduce((s, w) => s + w.balance, 0));
        setSummary(await getMonthSummary(db, monthPrefix()));
        setRecent(await getTransactions(db, 5));
        setLoaded(true);
        checkBudgetAlerts(db).catch(() => {});
        syncNotifications(db).catch(() => {});
      })();
    }, [db])
  );

  const mask = (n: number) => (hidden ? 'Rp ••••' : formatRupiah(n));
  const kv = saldoCur === 'IDR' ? null : konversi(total, saldoCur);

  const circle = {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primarySoft,
    alignItems: 'center' as const, justifyContent: 'center' as const, marginRight: 12,
  };
  const box = { flex: 1, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 16, padding: 12 };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: 24 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <View>
          <T v="caption" muted>{todayLong()}</T>
          <T v="title" style={{ fontSize: 24 }}>{greeting()}</T>
        </View>
        <Pressable
          onPress={() => navigation.navigate('Pengaturan' as never)}
          hitSlop={10}
          style={{
            width: 42, height: 42, borderRadius: 21, backgroundColor: colors.card,
            borderColor: colors.border, borderWidth: 1, alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Ionicons name="settings-outline" size={21} color={colors.text} />
        </Pressable>
      </View>

      {/* Kartu saldo */}
      <LinearGradient
        colors={[colors.primary, colors.primaryDeep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: 28, padding: 20, marginBottom: 14, overflow: 'hidden' }}
      >
        <View style={{ position: 'absolute', right: -40, top: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(255,255,255,0.07)' }} />
        <View style={{ position: 'absolute', right: 30, bottom: -60, width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.05)' }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <T v="label" color="rgba(255,255,255,0.8)">{t('home.total')}</T>
            <Pressable
              hitSlop={8}
              onPress={() => setPickOpen(true)}
              style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 0, marginLeft: 8, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.18)' }}
            >
              <T v="caption" color="#fff" numberOfLines={1} style={{ width: 22 }}>{flagOf(saldoCur)}</T>
              <T v="caption" color="#fff" numberOfLines={1}>{saldoCur}</T>
              <T v="caption" color="#fff" numberOfLines={1} style={{ marginLeft: 4 }}>▾</T>
            </Pressable>
            <CurrencyPicker
              visible={pickOpen}
              selected={saldoCur}
              onClose={() => setPickOpen(false)}
              onPick={(code) => {
                setSaldoCur(code);
                writeCache('saldo_currency', code);
                setPickOpen(false);
              }}
            />
          </View>
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={12}>
            <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={20} color="rgba(255,255,255,0.85)" />
          </Pressable>
        </View>
        <View style={{ marginTop: 6, marginBottom: 18 }}>
          {saldoCur === 'IDR' || !kv ? (
            <Money value={total} hidden={hidden} color="#fff" size={36} />
          ) : (
            <T v="label" color="#fff" style={{ fontSize: 36, fontWeight: '700' }} numberOfLines={1} adjustsFontSizeToFit>
              {hidden ? '••••••' : '≈ ' + formatMoney(kv.value, saldoCur)}
            </T>
          )}
          {saldoCur !== 'IDR' && (
            <T v="caption" color="rgba(255,255,255,0.7)" style={{ marginTop: 4 }}>
              {kv ? t('home.fxEst') + relTime(kv.at) : t('home.fxNone')}
            </T>
          )}
        </View>

        <T v="caption" color="rgba(255,255,255,0.7)" style={{ marginBottom: 8 }}>{monthLabel()}</T>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={box}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="arrow-down-circle" size={14} color="#fff" />
              <T v="caption" color="rgba(255,255,255,0.8)">{t('home.in')}</T>
            </View>
            <T v="label" color="#fff" style={{ marginTop: 4, fontSize: 15 }} numberOfLines={1} adjustsFontSizeToFit>
              {mask(summary.income)}
            </T>
          </View>
          <View style={box}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="arrow-up-circle" size={14} color="#fff" />
              <T v="caption" color="rgba(255,255,255,0.8)">{t('home.out')}</T>
            </View>
            <T v="label" color="#fff" style={{ marginTop: 4, fontSize: 15 }} numberOfLines={1} adjustsFontSizeToFit>
              {mask(summary.expense)}
            </T>
          </View>
        </View>
      </LinearGradient>

      {/* Anggaran + tabungan */}
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
        <BudgetSummaryCard />
        <SavingsSummaryCard />
      </View>

      {/* Pasar */}
      <Pressable
        onPress={() => (navigation as any).navigate('Tabs', { screen: 'Analisis', params: { segment: 'pasar' } })}
        style={{
          flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card,
          borderColor: colors.border, borderWidth: 1, borderRadius: 20, padding: 14, marginBottom: 20,
        }}
      >
        <View style={circle}>
          <Ionicons name="trending-up" size={22} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <T v="label">{t('home.market')}</T>
          <T v="caption" muted>{t('home.marketD')}</T>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </Pressable>

      <AlatSection />

      {/* Transaksi terbaru */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <T v="title">{t('home.recent')}</T>
        {recent.length > 0 && (
          <Pressable onPress={() => navigation.navigate('Transaksi' as never)} hitSlop={10}>
            <T v="label" color={colors.primary}>{t('home.seeAll')}</T>
          </Pressable>
        )}
      </View>

      {loaded && recent.length === 0 ? (
        <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
          <View style={{ ...circle, width: 64, height: 64, borderRadius: 32, marginRight: 0, marginBottom: 12 }}>
            <Ionicons name="receipt-outline" size={28} color={colors.primary} />
          </View>
          <T v="title">{t('home.empty')}</T>
          <T v="body" muted style={{ textAlign: 'center', marginTop: 4 }}>{t('home.emptyD')}</T>
          <Pressable
            onPress={() => open()}
            style={{ marginTop: 14, backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 20 }}
          >
            <T v="label" color="#fff">{t('home.addNow')}</T>
          </Pressable>
        </Card>
      ) : (
        <Card style={{ padding: 6 }}>
          {recent.map((r, i) => {
            const isTransfer = r.type === 'transfer';
            const isIncome = r.type === 'income';
            const tint = isIncome ? colors.income : isTransfer ? colors.muted : colors.expense;
            return (
              <View
                key={r.id}
                style={{
                  flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 10,
                  borderBottomWidth: i === recent.length - 1 ? 0 : 1, borderBottomColor: colors.border,
                }}
              >
                <View style={{ marginRight: 12 }}>
                  <CategoryIcon icon={r.category_icon} seed={r.category_name} transfer={isTransfer} />
                </View>
                <View style={{ flex: 1 }}>
                  <T v="label" numberOfLines={1}>{isTransfer ? t('tx.transfer') : nm(r.category_name)}</T>
                  <T v="caption" muted numberOfLines={1}>
                    {isTransfer ? `${nm(r.from_name)} → ${nm(r.to_name)}` : nm(r.wallet_name)} · {relDay(r.transaction_date)}
                  </T>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T v="label" color={isTransfer ? colors.text : tint}>
                    {isIncome ? '+' : isTransfer ? '' : '-'}
                    {mask(r.amount)}
                  </T>
                  {!hidden && r.orig_currency && r.orig_amount ? (
                    <T v="caption" muted>
                      {flagOf(r.orig_currency)} {formatMoney(r.orig_amount, r.orig_currency)}
                    </T>
                  ) : null}
                </View>
              </View>
            );
          })}
        </Card>
      )}
    </ScrollView>
  );
}

function konversi(total: number, code: string): { value: number; at: number } | null {
  const k = loadKursCache();
  if (!k) return null;
  const r = idrPer(k.data.rates, code);
  return r ? { value: total / r, at: k.at } : null;
}
