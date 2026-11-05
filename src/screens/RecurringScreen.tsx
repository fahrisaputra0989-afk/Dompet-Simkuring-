import { useCallback, useState } from 'react';
import { appAlert } from '../components/AppDialog';
import { View, Pressable, ScrollView, TextInput, Alert, Switch } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../theme/useColors';
import T from '../components/T';
import Card from '../components/Card';
import { CategoryIcon } from '../components/CategoryIcon';
import { formatRupiah } from '../utils/format';
import { todayStr, isValidDate } from '../utils/date';
import {
  getRules,
  addRule,
  setRuleActive,
  deleteRule,
  runRecurring,
  scheduleLabel,
  type RuleRow,
  type Freq,
} from '../db/recurringRepo';
import { syncNotifications } from '../utils/notify';

type Wallet = { id: number; name: string };
type Cat = { id: number; name: string; icon: string; type: 'income' | 'expense' };

const FREQ: { key: Freq; label: string }[] = [
  { key: 'daily', label: 'Harian' },
  { key: 'weekly', label: 'Mingguan' },
  { key: 'monthly', label: 'Bulanan' },
];

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: active ? colors.primary : colors.border,
        backgroundColor: active ? colors.primarySoft : colors.card,
      }}
    >
      <T v="label" color={active ? colors.primary : colors.muted}>
        {label}
      </T>
    </Pressable>
  );
}

export default function RecurringScreen() {
  const db = useSQLiteContext();
  const colors = useColors();

  const [rules, setRules] = useState<RuleRow[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [adding, setAdding] = useState(false);

  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amountText, setAmountText] = useState('');
  const [walletId, setWalletId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [freq, setFreq] = useState<Freq>('monthly');
  const [startDate, setStartDate] = useState(todayStr());
  const [note, setNote] = useState('');

  const amount = parseInt(amountText.replace(/\D/g, ''), 10) || 0;
  const catsOfType = cats.filter((c) => c.type === type);

  const load = useCallback(async () => {
    try {
      await runRecurring(db);
    } catch {}
    setRules(await getRules(db));
    setWallets(await db.getAllAsync<Wallet>('SELECT id, name FROM wallets WHERE is_archived = 0 ORDER BY id'));
    setCats(
      await db.getAllAsync<Cat>(
        'SELECT id, name, icon, type FROM categories WHERE is_archived = 0 ORDER BY id'
      )
    );
    setLoaded(true);
    syncNotifications(db, true).catch(() => {});
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const openForm = () => {
    setType('expense');
    setAmountText('');
    setWalletId(wallets[0]?.id ?? null);
    setCategoryId(cats.find((c) => c.type === 'expense')?.id ?? null);
    setFreq('monthly');
    setStartDate(todayStr());
    setNote('');
    setAdding(true);
  };

  const changeType = (t: 'income' | 'expense') => {
    setType(t);
    setCategoryId(cats.find((c) => c.type === t)?.id ?? null);
  };

  const onSave = async () => {
    if (amount <= 0) {
      appAlert('Isi nominal dulu ya');
      return;
    }
    if (!walletId) {
      appAlert('Pilih dompet dulu');
      return;
    }
    if (!categoryId) {
      appAlert('Pilih kategori dulu');
      return;
    }
    if (!isValidDate(startDate)) {
      appAlert('Tanggal mulai tidak valid', 'Pakai format TTTT-BB-HH, contoh 2026-12-25');
      return;
    }
    try {
      await addRule(db, { type, amount, walletId, categoryId, note, frequency: freq, startDate });
      const n = await runRecurring(db);
      setAdding(false);
      await load();
      if (n > 0) appAlert('Tersimpan', n + ' transaksi langsung dicatat sampai hari ini.');
    } catch (e) {
      appAlert('Gagal menyimpan', String(e));
    }
  };

  const onToggle = async (id: number, active: boolean) => {
    try {
      await setRuleActive(db, id, active);
      await load();
    } catch (e) {
      appAlert('Gagal mengubah', String(e));
    }
  };

  const onDelete = (r: RuleRow) => {
    appAlert('Hapus aturan ini?', 'Transaksi yang sudah tercatat tidak ikut terhapus.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteRule(db, r.id);
            await load();
          } catch (e) {
            appAlert('Gagal menghapus', String(e));
          }
        },
      },
    ]);
  };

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

  const label = (text: string) => (
    <T v="caption" muted style={{ marginTop: 14, marginBottom: 6 }}>
      {text}
    </T>
  );

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    >
      {!adding && (
        <Pressable
          onPress={openForm}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            backgroundColor: colors.primary,
            borderRadius: 16,
            paddingVertical: 14,
            marginBottom: 16,
          }}
        >
          <Ionicons name="add" size={20} color="#fff" />
          <T v="label" color="#fff">
            Tambah aturan
          </T>
        </Pressable>
      )}

      {adding && (
        <Card style={{ marginBottom: 16 }}>
          <T v="title">Aturan baru</T>

          {label('Jenis')}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip label="Pengeluaran" active={type === 'expense'} onPress={() => changeType('expense')} />
            <Chip label="Pemasukan" active={type === 'income'} onPress={() => changeType('income')} />
          </View>

          {label('Nominal')}
          <TextInput
            value={amountText}
            onChangeText={setAmountText}
            keyboardType="number-pad"
            placeholder="Contoh: 1500000"
            placeholderTextColor={colors.muted}
            style={inputStyle}
          />
          <T v="caption" muted style={{ marginTop: 4 }}>
            {amount > 0 ? formatRupiah(amount) : ' '}
          </T>

          {label('Dompet')}
          {wallets.length === 0 ? (
            <T v="caption" muted>
              Belum ada dompet. Buat dompet dulu di tab Dompet.
            </T>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {wallets.map((w) => (
                <Chip key={w.id} label={w.name} active={walletId === w.id} onPress={() => setWalletId(w.id)} />
              ))}
            </ScrollView>
          )}

          {label('Kategori')}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {catsOfType.map((c) => (
              <Chip key={c.id} label={c.name} active={categoryId === c.id} onPress={() => setCategoryId(c.id)} />
            ))}
          </ScrollView>

          {label('Diulang')}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {FREQ.map((f) => (
              <Chip key={f.key} label={f.label} active={freq === f.key} onPress={() => setFreq(f.key)} />
            ))}
          </View>

          {label('Tanggal mulai (TTTT-BB-HH)')}
          <TextInput
            value={startDate}
            onChangeText={setStartDate}
            keyboardType="numbers-and-punctuation"
            placeholder="2026-12-25"
            placeholderTextColor={colors.muted}
            style={inputStyle}
          />
          <T v="caption" muted style={{ marginTop: 4 }}>
            Kalau tanggalnya sudah lewat, transaksinya langsung dicatat sampai hari ini.
          </T>

          {label('Catatan (opsional)')}
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Contoh: Gaji, Kos, Internet"
            placeholderTextColor={colors.muted}
            style={inputStyle}
          />

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
            <Pressable
              onPress={() => setAdding(false)}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingVertical: 12,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <T v="label" muted>
                Batal
              </T>
            </Pressable>
            <Pressable
              onPress={onSave}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingVertical: 12,
                borderRadius: 14,
                backgroundColor: colors.primary,
              }}
            >
              <T v="label" color="#fff">
                Simpan
              </T>
            </Pressable>
          </View>
        </Card>
      )}

      {loaded && rules.length === 0 && !adding ? (
        <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: colors.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 12,
            }}
          >
            <Ionicons name="repeat-outline" size={28} color={colors.primary} />
          </View>
          <T v="title">Belum ada aturan</T>
          <T v="body" muted style={{ textAlign: 'center', marginTop: 4 }}>
            Tambahkan gaji bulanan atau tagihan rutin, nanti dicatat otomatis.
          </T>
        </Card>
      ) : (
        rules.map((r) => {
          const isIncome = r.type === 'income';
          return (
            <Card key={r.id} style={{ marginBottom: 10, opacity: r.is_active ? 1 : 0.55 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ marginRight: 12 }}>
                  <CategoryIcon icon={r.category_icon} seed={r.category_name} transfer={false} />
                </View>
                <View style={{ flex: 1 }}>
                  <T v="label" numberOfLines={1}>
                    {r.note || r.category_name || 'Tanpa kategori'}
                  </T>
                  <T v="caption" muted numberOfLines={1}>
                    {scheduleLabel(r) + ' · ' + (r.wallet_name ?? '-')}
                  </T>
                </View>
                <T v="label" color={isIncome ? colors.income : colors.expense}>
                  {(isIncome ? '+' : '-') + formatRupiah(r.amount)}
                </T>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: 10,
                }}
              >
                <T v="caption" muted>
                  {r.is_active ? 'Berikutnya ' + r.next_date : 'Dijeda'}
                </T>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                  <Switch
                    value={!!r.is_active}
                    onValueChange={(v) => onToggle(r.id, v)}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor="#fff"
                  />
                  <Pressable onPress={() => onDelete(r)} hitSlop={10}>
                    <Ionicons name="trash-outline" size={20} color={colors.expense} />
                  </Pressable>
                </View>
              </View>
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}
