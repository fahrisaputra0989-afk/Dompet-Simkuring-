import { useCallback, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { useColors } from '../theme/useColors';
import { formatRupiah, parseRupiah } from '../utils/format';
import { todayStr } from '../utils/date';
import { getWallets, type Wallet } from '../db/walletRepo';
import { getCategories, type Category } from '../db/categoryRepo';
import {
  addTransaction,
  addTransfer,
  getTransactions,
  deleteTransaction,
  type TxRow,
  type TxType,
} from '../db/transactionRepo';

const TYPES: { key: TxType; label: string }[] = [
  { key: 'expense', label: 'Pengeluaran' },
  { key: 'income', label: 'Pemasukan' },
  { key: 'transfer', label: 'Transfer' },
];

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 12,
        marginRight: 8,
        marginBottom: 8,
        backgroundColor: active ? colors.primary : colors.primarySoft,
      }}
    >
      <Text style={{ color: active ? '#fff' : colors.text }}>{label}</Text>
    </Pressable>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{children}</View>;
}

export default function TransaksiScreen() {
  const db = useSQLiteContext();
  const colors = useColors();

  const [type, setType] = useState<TxType>('expense');
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [rows, setRows] = useState<TxRow[]>([]);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [walletId, setWalletId] = useState<number | null>(null);
  const [toWalletId, setToWalletId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);

  const loadCategories = useCallback(
    async (t: TxType) => {
      if (t === 'transfer') {
        setCategories([]);
        return;
      }
      setCategories(await getCategories(db, t));
    },
    [db]
  );

  const load = useCallback(async () => {
    const w = await getWallets(db);
    setWallets(w);
    setRows(await getTransactions(db));
    await loadCategories(type);
    setWalletId((cur) => cur ?? w[0]?.id ?? null);
  }, [db, type, loadCategories]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const changeType = (t: TxType) => {
    setType(t);
    setCategoryId(null);
    loadCategories(t);
  };

  const onSave = async () => {
    const nominal = parseRupiah(amount);
    if (nominal <= 0) return Alert.alert('Nominal harus lebih dari nol');
    if (!walletId) return Alert.alert('Pilih dompet dulu (buat di tab Dompet)');

    if (type === 'transfer') {
      if (!toWalletId) return Alert.alert('Pilih dompet tujuan');
      if (toWalletId === walletId) return Alert.alert('Dompet asal dan tujuan harus beda');
      await addTransfer(db, { amount: nominal, fromId: walletId, toId: toWalletId, date: todayStr(), note });
    } else {
      if (!categoryId) return Alert.alert('Pilih kategori');
      await addTransaction(db, {
        type,
        amount: nominal,
        walletId,
        categoryId,
        date: todayStr(),
        note,
      });
    }
    setAmount('');
    setNote('');
    load();
  };

  const onDelete = (r: TxRow) => {
    Alert.alert('Hapus transaksi?', 'Saldo akan dihitung ulang otomatis.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await deleteTransaction(db, r.id);
          load();
        },
      },
    ]);
  };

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
  const label = { color: colors.muted, fontSize: 12, marginBottom: 6, marginTop: 4 };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={card}>
        <Row>
          {TYPES.map((t) => (
            <Chip key={t.key} label={t.label} active={type === t.key} onPress={() => changeType(t.key)} />
          ))}
        </Row>

        <TextInput
          value={amount}
          onChangeText={setAmount}
          placeholder="Nominal (Rp)"
          placeholderTextColor={colors.muted}
          keyboardType="numeric"
          style={input}
        />

        <Text style={label}>{type === 'transfer' ? 'Dari dompet' : 'Dompet'}</Text>
        {wallets.length === 0 && (
          <Text style={{ color: colors.muted, marginBottom: 8 }}>Belum ada dompet. Buat di tab Dompet.</Text>
        )}
        <Row>
          {wallets.map((w) => (
            <Chip key={w.id} label={w.name} active={walletId === w.id} onPress={() => setWalletId(w.id)} />
          ))}
        </Row>

        {type === 'transfer' ? (
          <>
            <Text style={label}>Ke dompet</Text>
            <Row>
              {wallets.map((w) => (
                <Chip key={w.id} label={w.name} active={toWalletId === w.id} onPress={() => setToWalletId(w.id)} />
              ))}
            </Row>
          </>
        ) : (
          <>
            <Text style={label}>Kategori</Text>
            <Row>
              {categories.map((c) => (
                <Chip key={c.id} label={c.name} active={categoryId === c.id} onPress={() => setCategoryId(c.id)} />
              ))}
            </Row>
          </>
        )}

        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Catatan (opsional)"
          placeholderTextColor={colors.muted}
          style={input}
        />

        <Pressable onPress={onSave} style={{ backgroundColor: colors.primary, borderRadius: 12, padding: 12 }}>
          <Text style={{ color: '#fff', textAlign: 'center', fontWeight: '600' }}>Simpan</Text>
        </Pressable>
      </View>

      <Text style={{ color: colors.text, fontWeight: '600', marginBottom: 8 }}>Riwayat</Text>
      {rows.length === 0 && <Text style={{ color: colors.muted }}>Belum ada transaksi.</Text>}
      {rows.map((r) => {
        const isTransfer = r.type === 'transfer';
        const sign = r.type === 'income' ? '+' : r.type === 'expense' ? '-' : '';
        const amountColor = r.type === 'income' ? colors.primary : r.type === 'expense' ? '#DC2626' : colors.text;
        const title = isTransfer ? 'Transfer' : r.category_name;
        const sub = isTransfer
          ? `${r.from_name} → ${r.to_name}`
          : r.wallet_name;
        return (
          <Pressable key={r.id} onLongPress={() => onDelete(r)} style={card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: colors.text, fontWeight: '600' }}>{title}</Text>
              <Text style={{ color: amountColor, fontWeight: '600' }}>
                {sign}
                {formatRupiah(r.amount)}
              </Text>
            </View>
            <Text style={{ color: colors.muted, marginTop: 2 }}>
              {sub} · {r.transaction_date}
              {r.note ? ` · ${r.note}` : ''}
            </Text>
          </Pressable>
        );
      })}
      <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 4 }}>
        Tekan lama transaksi untuk menghapus
      </Text>
    </ScrollView>
  );
}
