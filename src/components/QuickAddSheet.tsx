import { nm } from '../i18n';
import { useLang } from '../i18n';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Modal,
  View,
  Pressable,
  Animated,
  PanResponder,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../theme/useColors';
import { font } from '../theme/fonts';
import T from './T';
import { formatRupiah } from '../utils/format';
import { idrPer, loadKursCache, relTime } from '../utils/pasar';
import CurrencyPicker, { flagOf } from './CurrencyPicker';
import { fmtDate, addDays, parseDate, todayStr } from '../utils/date';
import { MON } from '../utils/greeting';
import { getWallets, addWallet, type Wallet } from '../db/walletRepo';
import { getAllCategories, type Category } from '../db/categoryRepo';
import { addTransaction, addTransfer, updateTransaction, updateTransfer, type TxRow } from '../db/transactionRepo';

type Kind = 'expense' | 'income' | 'transfer';
type Props = { visible: boolean; editing?: TxRow | null; onClose: () => void; onSaved: () => void };

const KINDS: { key: Kind; label: string }[] = [
  { key: 'expense', label: 'qa.out' },
  { key: 'income', label: 'qa.in' },
  { key: 'transfer', label: 'qa.tr' },
];
const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['000', '0', 'del'],
];

function Chip({ active, onPress, children }: { active: boolean; onPress: () => void; children: ReactNode }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 16,
        marginRight: 8,
        borderWidth: 1.5,
        borderColor: active ? colors.primary : 'transparent',
        backgroundColor: active ? colors.primarySoft : colors.background,
      }}
    >
      {children}
    </Pressable>
  );
}

function Label({ children }: { children: ReactNode }) {
  return (
    <T v="caption" muted style={{ marginTop: 14, marginBottom: 6 }}>
      {children}
    </T>
  );
}

export default function QuickAddSheet({ visible, editing, onClose, onSaved }: Props) {
  const db = useSQLiteContext();
  const { t } = useLang();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [mounted, setMounted] = useState(false);
  const slide = useRef(new Animated.Value(0)).current;
  const drag = useRef(new Animated.Value(0)).current;
  const closeRef = useRef<() => void>(() => {});
  const sheetH = useRef(600);
  const handlePan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, g) => {
        drag.setValue(Math.max(0, g.dy));
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > sheetH.current * 0.5) closeRef.current();
        else Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start();
      },
    })
  ).current;

  const [kind, setKind] = useState<Kind>('expense');
  const [digits, setDigits] = useState('');
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [walletId, setWalletId] = useState<number | null>(null);
  const [toWalletId, setToWalletId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [dayOffset, setDayOffset] = useState(0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [cur, setCur] = useState('IDR');
  const [pickOpen, setPickOpen] = useState(false);

  const loadData = useCallback(async () => {
    const w = await getWallets(db);
    setWallets(w);
    setCategories(await getAllCategories(db));
    setWalletId((cur) => (w.some((x) => x.id === cur) ? cur : w[0]?.id ?? null));
  }, [db]);

  useEffect(() => {
    if (!visible) return;
    setMounted(true);
    setKind(editing ? editing.type : "expense");
    setDigits(editing ? String(editing.amount) : ""); if (editing) setWalletId(editing.type === "transfer" ? editing.from_wallet_id : editing.wallet_id);
    setToWalletId(editing?.type === "transfer" ? editing.to_wallet_id : null);
    setCategoryId(editing?.category_id ?? null);
    setNote(editing?.note ?? "");
    setDayOffset(editing ? Math.round((parseDate(editing.transaction_date).getTime() - parseDate(todayStr()).getTime()) / 86400000) : 0);
    setError('');
    setSaving(false);
    loadData();
    slide.setValue(0);
    drag.setValue(0);
    Animated.timing(slide, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [visible, editing, loadData, slide]);

  useEffect(() => {
    if (visible) { setCur('IDR'); setPickOpen(false); }
  }, [visible]);

  const close = () => {
    Animated.timing(slide, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
      setMounted(false);
      onClose();
    });
  };

  closeRef.current = close;
  const kurs = loadKursCache();
  const rate = cur === 'IDR' || !kurs ? null : idrPer(kurs.data.rates, cur);
  const amountFx = cur === 'IDR' ? 0 : parseFloat((digits || '0').replace(',', '.')) || 0;
  const nominal = cur === 'IDR' ? parseInt(digits || '0', 10) : Math.round(amountFx * (rate ?? 0));
  const keys = cur === 'IDR' ? KEYS : [KEYS[0], KEYS[1], KEYS[2], [',', '0', 'del']];
  const accent = kind === 'expense' ? colors.expense : kind === 'income' ? colors.income : colors.text;
  const kindCats = categories.filter((c) => c.type === kind);
  const sel = wallets.find((w) => w.id === walletId);
  const over = kind !== "income" && nominal > 0 && !!sel && nominal > sel.balance + (editing && editing.type !== "income" && (editing.type === "transfer" ? editing.from_wallet_id : editing.wallet_id) === walletId ? editing.amount : 0);
  const date = fmtDate(addDays(new Date(), dayOffset));
  const dayLabel =
    dayOffset === 0
      ? t('day.today')
      : dayOffset === -1
      ? t('day.yesterday')
      : `${parseInt(date.slice(8, 10), 10)} ${MON[parseInt(date.slice(5, 7), 10) - 1]}`;

  const press = (k: string) => {
    Haptics.selectionAsync();
    setError('');
    setDigits((d) => {
      if (k === 'del') return d.slice(0, -1);
      if (k === ',') {
        if (cur === 'IDR' || d.includes(',')) return d;
        return (d === '' ? '0' : d) + ',';
      }
      if (d.includes(',') && d.split(',')[1].length >= 2) return d;
      if (k === '000') return d === '' ? '' : (d + '000').slice(0, 12);
      const next = d === '' && k === '0' ? '' : d + k;
      return next.slice(0, 12);
    });
  };

  const changeKind = (k: Kind) => {
    if (editing) return;
    Haptics.selectionAsync();
    setKind(k);
    setCategoryId(null);
    setError('');
  };

  const fail = (m: string) => {
    setError(m);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  };

  const onSave = async () => {
    if (saving) return;
    if (cur !== 'IDR' && !rate) return fail(t('qa.noRate'));
    if (nominal <= 0) return fail('Masukkan nominal dulu');
    if (!walletId) return fail(t('qa.pickW'));
    const orig = cur === 'IDR' ? undefined : { amount: amountFx, currency: cur, rate: rate! };
    setSaving(true);
    try {
      if (kind === 'transfer') {
        if (!toWalletId) return fail(t('qa.pickTo'));
        if (toWalletId === walletId) return fail('Dompet asal dan tujuan harus beda');
        await (editing ? updateTransfer(db, editing.id, { amount: nominal, fromId: walletId, toId: toWalletId, date, note }) : addTransfer(db, { amount: nominal, fromId: walletId, toId: toWalletId, date, note, orig }));
      } else {
        if (!categoryId) return fail(t('qa.pickC'));
        await (editing ? updateTransaction(db, editing.id, { amount: nominal, walletId, categoryId, date, note }) : addTransaction(db, { type: kind, amount: nominal, walletId, categoryId, date, note, orig }));
      }
      if (editing && nominal !== editing.amount) {
        await db.runAsync('UPDATE transactions SET orig_amount = NULL, orig_currency = NULL, fx_rate = NULL WHERE id = ?', editing.id);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onSaved();
      close();
    } finally {
      setSaving(false);
    }
  };

  const createDefaultWallet = async () => {
    await addWallet(db, 'Tunai', 'cash', 0);
    await loadData();
  };

  if (!mounted) return null;

  const translateY = slide.interpolate({ inputRange: [0, 1], outputRange: [700, 0] });
  const backdrop = slide.interpolate({ inputRange: [0, 1], outputRange: [0, 0.5] });
  const fill = { position: 'absolute' as const, top: 0, left: 0, right: 0, bottom: 0 };

  return (
    <Modal transparent visible animationType="none" onRequestClose={close} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View style={[fill, { backgroundColor: '#000', opacity: backdrop }]} />
        <Pressable style={fill} onPress={close} />
        <Animated.View
          onLayout={(e) => { sheetH.current = e.nativeEvent.layout.height; }}
          style={{
            transform: [{ translateY }, { translateY: drag }],
            backgroundColor: colors.card,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            maxHeight: '94%',
            paddingBottom: insets.bottom + 8,
          }}
        >
          <View {...handlePan.panHandlers} style={{ paddingTop: 6, paddingBottom: 14 }}>
          <View
            style={{
              width: 40,
              height: 4,
              borderRadius: 2,
              backgroundColor: colors.border,
              alignSelf: 'center',
              marginTop: 10,
              marginBottom: 6,
            }}
          />
          </View>
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 8 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Jenis transaksi */}
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: colors.background,
                borderRadius: 16,
                padding: 4,
                marginTop: 8,
              }}
            >
              {KINDS.map((k) => {
                const active = kind === k.key;
                return (
                  <Pressable
                    key={k.key}
                    onPress={() => changeKind(k.key)}
                    disabled={!!editing && !active}
                    style={{
                      flex: 1,
                      paddingVertical: 10,
                      borderRadius: 12,
                      alignItems: 'center',
                      backgroundColor: active ? colors.card : 'transparent',
                      borderWidth: active ? 1 : 0,
                      borderColor: colors.border,
                    }}
                  >
                    <T v="label" color={active ? accent : colors.muted}>
                      {t(k.label)}
                    </T>
                  </Pressable>
                );
              })}
            </View>

            {/* Mata uang */}
            <View style={{ alignItems: 'center', marginTop: 14 }}>
              <Pressable
                disabled={!!editing}
                onPress={() => setPickOpen(true)}
                style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.background, opacity: editing ? 0.5 : 1 }}
              >
                <T v="caption">{flagOf(cur)} {cur} ▾</T>
              </Pressable>
              <CurrencyPicker
                visible={pickOpen}
                selected={cur}
                onClose={() => setPickOpen(false)}
                onPick={(code) => { setCur(code); setDigits(''); setError(''); setPickOpen(false); }}
              />
            </View>
            {/* Nominal */}
            <View style={{ alignItems: 'center', marginTop: 18 }}>
              <T v="display" color={digits ? accent : colors.border} style={{ fontSize: 42 }}>
                {cur === 'IDR' ? formatRupiah(nominal) : cur + ' ' + (digits || '0')}
              </T>
              <View style={{ minHeight: 20, marginTop: 4 }}>
                {cur !== 'IDR' && !error ? (
                  <T v="caption" muted>
                    {rate ? '≈ ' + formatRupiah(nominal) + ' · ' + t('qa.rate') + ' ' + relTime(kurs!.at) : t('qa.noRate')}
                  </T>
                ) : null}
                {error ? (
                  <T v="caption" color={colors.expense}>
                    {error}
                  </T>
                ) : over && sel ? (
                  <T v="caption" color={colors.warn}>
                    {t('qa.overBal')} {nm(sel.name)} ({formatRupiah(sel.balance)})
                  </T>
                ) : null}
              </View>
            </View>

            {/* Dompet */}
            {wallets.length === 0 ? (
              <View
                style={{
                  backgroundColor: colors.primarySoft,
                  borderRadius: 16,
                  padding: 14,
                  marginTop: 10,
                  alignItems: 'center',
                }}
              >
                <T v="label">{t('qa.noW')}</T>
                <Pressable
                  onPress={createDefaultWallet}
                  style={{
                    marginTop: 10,
                    backgroundColor: colors.primary,
                    borderRadius: 12,
                    paddingVertical: 10,
                    paddingHorizontal: 18,
                  }}
                >
                  <T v="label" color="#fff">
                    {t('qa.mkCash')}
                  </T>
                </Pressable>
              </View>
            ) : (
              <>
                <Label>{kind === 'transfer' ? t('qa.from') : t('qa.wallet')}</Label>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                  {wallets.map((w) => (
                    <Chip
                      key={w.id}
                      active={walletId === w.id}
                      onPress={() => {
                        Haptics.selectionAsync();
                        setWalletId(w.id);
                        if (toWalletId === w.id) setToWalletId(null);
                      }}
                    >
                      <T v="label">{nm(w.name)}</T>
                      <T v="caption" muted>
                        {formatRupiah(w.balance)}
                      </T>
                    </Chip>
                  ))}
                </ScrollView>

                {kind === 'transfer' ? (
                  <>
                    <Label>{t('qa.to')}</Label>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                      {wallets
                        .filter((w) => w.id !== walletId)
                        .map((w) => (
                          <Chip
                            key={w.id}
                            active={toWalletId === w.id}
                            onPress={() => {
                              Haptics.selectionAsync();
                              setToWalletId(w.id);
                            }}
                          >
                            <T v="label">{nm(w.name)}</T>
                            <T v="caption" muted>
                              {formatRupiah(w.balance)}
                            </T>
                          </Chip>
                        ))}
                      {wallets.length < 2 && (
                        <T v="caption" muted style={{ paddingVertical: 10 }}>
                          {t('qa.need2')}
                        </T>
                      )}
                    </ScrollView>
                  </>
                ) : (
                  <>
                    <Label>{t('qa.cat')}</Label>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                      {kindCats.map((c) => (
                        <Chip
                          key={c.id}
                          active={categoryId === c.id}
                          onPress={() => {
                            Haptics.selectionAsync();
                            setCategoryId(c.id);
                          }}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Ionicons
                              name={c.icon as any}
                              size={16}
                              color={categoryId === c.id ? colors.primary : colors.muted}
                            />
                            <T v="label">{nm(c.name)}</T>
                          </View>
                        </Chip>
                      ))}
                    </ScrollView>
                  </>
                )}
              </>
            )}

            {/* Tanggal + catatan */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: colors.background,
                  borderRadius: 14,
                }}
              >
                <Pressable onPress={() => setDayOffset((o) => Math.max(-365, o - 1))} style={{ padding: 10 }}>
                  <Ionicons name="chevron-back" size={16} color={colors.muted} />
                </Pressable>
                <T v="label" style={{ minWidth: 64, textAlign: 'center' }}>
                  {dayLabel}
                </T>
                <Pressable
                  onPress={() => setDayOffset((o) => Math.min(0, o + 1))}
                  disabled={dayOffset >= 0}
                  style={{ padding: 10, opacity: dayOffset >= 0 ? 0.3 : 1 }}
                >
                  <Ionicons name="chevron-forward" size={16} color={colors.muted} />
                </Pressable>
              </View>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder={t('qa.note')}
                placeholderTextColor={colors.muted}
                style={{
                  flex: 1,
                  marginLeft: 8,
                  backgroundColor: colors.background,
                  borderRadius: 14,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  color: colors.text,
                  fontFamily: font.medium,
                }}
              />
            </View>

            {/* Keypad */}
            <View style={{ marginTop: 14, gap: 8 }}>
              {keys.map((row, i) => (
                <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
                  {row.map((k) => (
                    <Pressable
                      key={k}
                      onPress={() => press(k)}
                      onLongPress={k === 'del' ? () => setDigits('') : undefined}
                      style={({ pressed }) => ({
                        flex: 1,
                        height: 52,
                        borderRadius: 16,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: pressed ? colors.primarySoft : colors.background,
                      })}
                    >
                      {k === 'del' ? (
                        <Ionicons name="backspace-outline" size={24} color={colors.text} />
                      ) : (
                        <T v="title" style={{ fontSize: 22 }}>
                          {k}
                        </T>
                      )}
                    </Pressable>
                  ))}
                </View>
              ))}
            </View>

            {/* Simpan */}
            <Pressable onPress={onSave} style={{ marginTop: 14 }}>
              <LinearGradient
                colors={[colors.primary, colors.primaryDeep]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}
              >
                <T v="title" color="#fff">
                  {editing ? t('qa.sEdit') : kind === 'expense' ? t('qa.sOut') : kind === 'income' ? t('qa.sIn') : t('qa.sTr')}
                </T>
              </LinearGradient>
            </Pressable>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
