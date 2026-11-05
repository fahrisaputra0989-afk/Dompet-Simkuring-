import { useCallback, useContext, useRef, useState } from 'react';
import { appAlert } from '../components/AppDialog';
import { View, Pressable, ScrollView, TextInput, RefreshControl, ActivityIndicator, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { HeaderHeightContext } from '@react-navigation/elements';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../theme/useColors';
import T from '../components/T';
import Card from '../components/Card';
import {
  CURRENCIES,
  CRYPTOS,
  MAX_WATCH,
  fmtNum,
  fmtRp,
  fmtPct,
  rateDigits,
  relTime,
  parseAmount,
  idrPer,
  normTicker,
  getWatchlist,
  addWatch,
  removeWatch,
  loadKursCache,
  refreshKurs,
  loadQuoteCache,
  refreshQuote,
  loadCryptoCache,
  refreshCrypto,
  type Cached,
  type KursData,
  type Quote,
  type CryptoData,
} from '../utils/pasar';

type Sec<D> = { cache: Cached<D> | null; error: string | null; loading: boolean };

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

export default function PasarScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const headerH = useContext(HeaderHeightContext) ?? 0;
  const topPad = headerH > 0 ? 12 : insets.top + 12;

  const [kurs, setKurs] = useState<Sec<KursData>>(() => ({ cache: loadKursCache(), error: null, loading: false }));
  const [crypto, setCrypto] = useState<Sec<CryptoData>>(() => ({
    cache: loadCryptoCache(),
    error: null,
    loading: false,
  }));
  const [watch, setWatch] = useState<string[]>(getWatchlist);
  const [quotes, setQuotes] = useState<Record<string, Cached<Quote>>>(() => {
    const o: Record<string, Cached<Quote>> = {};
    for (const t of getWatchlist()) {
      const c = loadQuoteCache(t);
      if (c) o[t] = c;
    }
    return o;
  });
  const [sahamErr, setSahamErr] = useState<string | null>(null);
  const [sahamLoading, setSahamLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [amountText, setAmountText] = useState('');
  const [code, setCode] = useState('USD');
  const [rev, setRev] = useState(false); // false: mata uang -> Rupiah, true: Rupiah -> mata uang

  const [tickerText, setTickerText] = useState('');
  const [adding, setAdding] = useState(false);

  const watchRef = useRef(watch);
  watchRef.current = watch;
  const lastRun = useRef(0);

  const doKurs = useCallback(async () => {
    setKurs((s) => ({ ...s, loading: true }));
    try {
      const c = await refreshKurs();
      setKurs({ cache: c, error: null, loading: false });
    } catch (e) {
      setKurs((s) => ({ ...s, error: msg(e), loading: false }));
    }
  }, []);

  const doCrypto = useCallback(async () => {
    setCrypto((s) => ({ ...s, loading: true }));
    try {
      const c = await refreshCrypto();
      setCrypto({ cache: c, error: null, loading: false });
    } catch (e) {
      setCrypto((s) => ({ ...s, error: msg(e), loading: false }));
    }
  }, []);

  const doSaham = useCallback(async () => {
    setSahamLoading(true);
    const list = watchRef.current;
    const results = await Promise.all(
      list.map(async (t) => {
        try {
          return { t, c: await refreshQuote(t), err: null as string | null };
        } catch (e) {
          return { t, c: null, err: msg(e) };
        }
      })
    );
    setQuotes((prev) => {
      const next = { ...prev };
      for (const r of results) if (r.c) next[r.t] = r.c;
      return next;
    });
    setSahamErr(results.find((r) => r.err)?.err ?? null);
    setSahamLoading(false);
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([doKurs(), doSaham(), doCrypto()]);
  }, [doKurs, doSaham, doCrypto]);

  useFocusEffect(
    useCallback(() => {
      if (Date.now() - lastRun.current > 60000) {
        lastRun.current = Date.now();
        refreshAll();
      }
    }, [refreshAll])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    lastRun.current = Date.now();
    await refreshAll();
    setRefreshing(false);
  };

  const onAdd = async () => {
    const t = normTicker(tickerText);
    if (!t) {
      appAlert('Kode saham tidak valid', 'Contoh: BBCA, TLKM, GOTO');
      return;
    }
    if (watch.includes(t)) {
      appAlert('Sudah ada di daftar pantauan');
      return;
    }
    if (watch.length >= MAX_WATCH) {
      appAlert('Daftar penuh', 'Maksimal ' + MAX_WATCH + ' saham. Hapus salah satu dulu.');
      return;
    }
    setAdding(true);
    try {
      const c = await refreshQuote(t);
      addWatch(t);
      setWatch(getWatchlist());
      setQuotes((p) => ({ ...p, [t]: c }));
      setTickerText('');
    } catch (e) {
      appAlert('Gagal menambah saham', msg(e));
    } finally {
      setAdding(false);
    }
  };

  const onRemove = (t: string) => {
    appAlert('Hapus ' + t + ' dari pantauan?', undefined, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: () => {
          removeWatch(t);
          setWatch(getWatchlist());
        },
      },
    ]);
  };

  const head = (title: string, at?: number, loading?: boolean) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 22,
        marginBottom: 8,
      }}
    >
      <T v="title">{title}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {loading ? <ActivityIndicator size="small" color={colors.primary} /> : null}
        {at ? (
          <T v="caption" muted>
            {relTime(at)}
          </T>
        ) : null}
      </View>
    </View>
  );

  const errLine = (e: string | null, at?: number) =>
    e ? (
      <T v="caption" color={colors.expense} style={{ marginBottom: 8 }}>
        {'Gagal memperbarui: ' + e + (at ? '. Menampilkan data ' + relTime(at) + '.' : '.')}
      </T>
    ) : null;

  const changeColor = (v: number | null) => (v == null ? colors.muted : v >= 0 ? colors.income : colors.expense);

  const rates = kurs.cache?.data.rates;
  const convRate = rates ? idrPer(rates, code) : null;
  const amount = parseAmount(amountText);
  let convText = '-';
  if (amount > 0 && convRate) {
    convText = rev ? fmtNum(amount / convRate, 2) + ' ' + code : fmtRp(amount * convRate, 0);
  }

  const oldestQuote = watch.map((t) => quotes[t]?.at).filter((x): x is number => !!x);
  const sahamAt = oldestQuote.length ? Math.min(...oldestQuote) : undefined;

  const inputStyle = {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    color: colors.text,
    backgroundColor: colors.background,
    fontSize: 15,
  } as const;

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad, paddingHorizontal: 16, paddingBottom: 32 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
      }
    >
      <T v="caption" muted>
        Tarik ke bawah untuk memperbarui
      </T>

      {/* ---- Kurs ---- */}
      {head('Kurs ke Rupiah', kurs.cache?.at, kurs.loading)}
      {errLine(kurs.error, kurs.cache?.at)}
      {rates ? (
        <Card style={{ padding: 6 }}>
          {CURRENCIES.filter((c) => idrPer(rates, c.code) != null).map((c, i, arr) => {
            const v = idrPer(rates, c.code) as number;
            return (
              <Pressable
                key={c.code}
                onPress={() => setCode(c.code)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 11,
                  paddingHorizontal: 10,
                  borderBottomWidth: i === arr.length - 1 ? 0 : 1,
                  borderBottomColor: colors.border,
                }}
              >
                <T v="label" style={{ width: 34, fontSize: 20 }}>
                  {c.flag}
                </T>
                <View style={{ flex: 1 }}>
                  <T v="label">{c.code}</T>
                  <T v="caption" muted numberOfLines={1}>
                    {c.name}
                  </T>
                </View>
                <T v="label">{fmtRp(v, rateDigits(v))}</T>
              </Pressable>
            );
          })}
        </Card>
      ) : (
        !kurs.loading && (
          <Card>
            <T v="body" muted>
              Belum ada data kurs.
            </T>
          </Card>
        )
      )}

      {/* ---- Konverter ---- */}
      {rates && (
        <>
          {head('Konverter')}
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <TextInput
                value={amountText}
                onChangeText={setAmountText}
                keyboardType="decimal-pad"
                placeholder={rev ? 'Jumlah Rupiah' : 'Jumlah ' + code}
                placeholderTextColor={colors.muted}
                style={[inputStyle, { flex: 1 }]}
              />
              <Pressable
                onPress={() => setRev((r) => !r)}
                hitSlop={8}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: colors.primarySoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="swap-horizontal" size={22} color={colors.primary} />
              </Pressable>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, marginTop: 12 }}
            >
              {CURRENCIES.filter((c) => rates[c.code] != null).map((c) => {
                const active = code === c.code;
                return (
                  <Pressable
                    key={c.code}
                    onPress={() => setCode(c.code)}
                    style={{
                      paddingVertical: 6,
                      paddingHorizontal: 12,
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.primarySoft : colors.card,
                    }}
                  >
                    <T v="label" color={active ? colors.primary : colors.muted}>
                      {c.code}
                    </T>
                  </Pressable>
                );
              })}
            </ScrollView>
            <T v="caption" muted style={{ marginTop: 12 }}>
              {rev ? 'Rupiah ke ' + code : code + ' ke Rupiah'}
            </T>
            <T v="title" style={{ fontSize: 22 }} numberOfLines={1} adjustsFontSizeToFit>
              {convText}
            </T>
          </Card>
        </>
      )}

      {/* ---- Saham ---- */}
      {head('Saham (IDX)', sahamAt, sahamLoading)}
      {errLine(sahamErr, sahamAt)}
      <Card style={{ padding: 6 }}>
        {watch.length === 0 && (
          <T v="body" muted style={{ padding: 12 }}>
            Belum ada saham. Tambahkan kodenya di bawah.
          </T>
        )}
        {watch.map((t, i) => {
          const q = quotes[t]?.data;
          const diff = q && q.prev ? q.price - q.prev : null;
          const pct = q && q.prev ? ((q.price - q.prev) / q.prev) * 100 : null;
          return (
            <Pressable
              key={t}
              onLongPress={() => onRemove(t)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 11,
                paddingHorizontal: 10,
                borderBottomWidth: i === watch.length - 1 ? 0 : 1,
                borderBottomColor: colors.border,
              }}
            >
              <View style={{ flex: 1, paddingRight: 8 }}>
                <T v="label">{t}</T>
                <T v="caption" muted numberOfLines={1}>
                  {q ? q.name : 'Menunggu data...'}
                </T>
              </View>
              {q ? (
                <View style={{ alignItems: 'flex-end' }}>
                  <T v="label">{fmtRp(q.price, q.price < 100 ? 2 : 0)}</T>
                  <T v="caption" color={changeColor(pct)}>
                    {pct == null || diff == null
                      ? '-'
                      : (diff >= 0 ? '▲ ' : '▼ ') + fmtNum(Math.abs(diff), q.price < 100 ? 2 : 0) + ' (' + fmtPct(pct) + ')'}
                  </T>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </Card>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <TextInput
          value={tickerText}
          onChangeText={setTickerText}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="Kode saham, mis. GOTO"
          placeholderTextColor={colors.muted}
          style={[inputStyle, { flex: 1 }]}
        />
        <Pressable
          onPress={onAdd}
          disabled={adding}
          style={{
            paddingHorizontal: 18,
            borderRadius: 14,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: adding ? 0.6 : 1,
          }}
        >
          {adding ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <T v="label" color="#fff">
              Tambah
            </T>
          )}
        </Pressable>
      </View>
      <T v="caption" muted style={{ marginTop: 6 }}>
        Tahan lama pada satu saham untuk menghapusnya.
      </T>

      {/* ---- Kripto ---- */}
      {head('Kripto', crypto.cache?.at, crypto.loading)}
      {errLine(crypto.error, crypto.cache?.at)}
      {crypto.cache ? (
        <Card style={{ padding: 6 }}>
          {CRYPTOS.filter((c) => crypto.cache?.data[c.id]).map((c, i, arr) => {
            const d = (crypto.cache as Cached<CryptoData>).data[c.id];
            return (
              <View
                key={c.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 11,
                  paddingHorizontal: 10,
                  borderBottomWidth: i === arr.length - 1 ? 0 : 1,
                  borderBottomColor: colors.border,
                }}
              >
                <View style={{ flex: 1 }}>
                  <T v="label">{c.sym}</T>
                  <T v="caption" muted>
                    {c.name}
                  </T>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T v="label">{fmtRp(d.price, 0)}</T>
                  <T v="caption" color={changeColor(d.change)}>
                    {d.change == null ? '-' : (d.change >= 0 ? '▲ ' : '▼ ') + fmtPct(d.change) + ' (24 jam)'}
                  </T>
                </View>
              </View>
            );
          })}
        </Card>
      ) : (
        !crypto.loading && (
          <Card>
            <T v="body" muted>
              Belum ada data kripto.
            </T>
          </Card>
        )
      )}

      <T v="caption" muted style={{ marginTop: 22, textAlign: 'center' }}>
        Kurs: ExchangeRate-API · Saham: Yahoo Finance (bisa tertunda) · Kripto: CoinGecko. Hanya informasi, bukan saran investasi.
      </T>
    </ScrollView>
  );
}
