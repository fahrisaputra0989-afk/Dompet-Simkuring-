import { useCallback, useRef, useState, type ReactNode } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { useColors } from '../theme/useColors';
import { formatRupiah, parseRupiah } from '../utils/format';
import { todayStr, monthPrefix, isValidDate } from '../utils/date';
import { getWallets, type Wallet } from '../db/walletRepo';
import { getAllCategories, type Category } from '../db/categoryRepo';
import {
  addTransaction,
  addTransfer,
  updateTransaction,
  updateTransfer,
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

function Chip({
  label,
  active,
  onPress,
  disabled,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      style={{
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 12,
        marginRight: 8,
        marginBottom: 8,
        opacity: disabled && !active ? 0.4 : 1,
        backgroundColor: active ? colors.primary : colors.primarySoft,
      }}
    >
      <Text style={{ color: active ? '#fff' : colors.text }}>{label}</Text>
    </Pressable>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{children}</View>;
}

export default function TransaksiScreen() {
  const db = useSQLiteContext();
  const colors = useColors();
  const scrollRef = useRef<ScrollView>(null);

  // data
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [rows, setRows] = useState<TxRow[]>([]);

  // form
  const [editingId, setEditingId] = useState<number | null>(null);
  const [type, setType] = useState<TxType>('expense');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(todayStr());
  const [walletId, setWalletId] = useState<number | null>(null);
  const [toWalletId, setToWalletId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);

  // filter
  const [showFilter, setShowFilter] = useState(false);
  const [search, setSearch] = useState('');
  const [fType, setFType] = useState<TxType | null>(null);
  const [fCat, setFCat] = useState<number | null>(null);
  const [fFrom, setFFrom] = useState('');
  const [fTo, setFTo] = useState('');

  const formCategories = allCategories.filter((c) => c.type === type);
  const hasFilter = !!(fType || fCat || fFrom || fTo);

  const loadForm = useCallback(async () => {
    const w = await getWallets(db);
    setWallets(w);
    setAllCategories(await getAllCategories(db));
    setWalletId((cur) => cur ?? w[0]?.id ?? null);
  }, [db]);

  const loadRows = useCallback(async () => {
    setRows(
      await getTransactions(db, 100, {
        search,
        type: fType,
        categoryId: fCat,
        dateFrom: isValidDate(fFrom) ? fFrom : undefined,
        dateTo: isValidDate(fTo) ? fTo : undefined,
      })
    );
  }, [db, search, fType, fCat, fFrom, fTo]);

  useFocusEffect(
    useCallback(() => {
      loadForm();
    }, [loadForm])
  );
  useFocusEffect(
    useCallback(() => {
      loadRows();
    }, [loadRows])
  );

  const resetForm = () => {
    setEditingId(null);
    setAmount('');
    setNote('');
    setDate(todayStr());
    setCategoryId(null);
    setToWalletId(null);
  };

  const changeType = (t: TxType) => {
    setType(t);
    setCategoryId(null);
  };

  const onEdit = (r: TxRow) => {
    setEditingId(r.id);
    setType(r.type);
    setAmount(String(r.amount));
    setNote(r.note ?? '');
    setDate(r.transaction_date);
    setWalletId(r.type === 'transfer' ? r.from_wallet_id : r.wallet_id);
    setToWalletId(r.to_wallet_id);
    setCategoryId(r.category_id);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  const onSave = async () => {
    const nominal = parseRupiah(amount);
    if (nominal <= 0) return Alert.alert('Nominal harus lebih dari nol');
    if (!isValidDate(date)) return Alert.alert('Format tanggal harus YYYY-MM-DD', 'Contoh: 2026-10-30');
    if (!walletId) return Alert.alert('Pilih dompet dulu (buat di tab Dompet)');

    if (type === 'transfer') {
      if (!toWalletId) return Alert.alert('Pilih dompet tujuan');
      if (toWalletId === walletId) return Alert.alert('Dompet asal dan tujuan harus beda');
      const p = { amount: nominal, fromId: walletId, toId: toWalletId, date, note };
      if (editingId) await updateTransfer(db, editingId, p);
      else await addTransfer(db, p);
    } else {
      if (!categoryId) return Alert.alert('Pilih kategori');
      const p = { amount: nominal, walletId, categoryId, date, note };
      if (editingId) await updateTransaction(db, editingId, p);
      else await addTransaction(db, { type, ...p });
    }
    resetForm();
    loadRows();
  };

  const onDelete = (r: TxRow) => {
    Alert.alert('Hapus transaksi?', 'Saldo akan dihitung ulang otomatis.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await deleteTransaction(db, r.id);
          if (editingId === r.id) resetForm();
          loadRows();
        },
      },
    ]);
  };

  const resetFilter = () => {
    setSearch('');
    setFType(null);
    setFCat(null);
    setFFrom('');
    setFTo('');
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
  const editing = editingId !== null;

  return (
    <ScrollView
      ref={scrollRef}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      {/* ===== FORM ===== */}
      <View style={card}>
        <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 8 }}>
          {editing ? 'Edit transaksi' : 'Tambah transaksi'}
        </Text>
        <Row>
          {TYPES.map((t) => (
            <Chip
              key={t.key}
              label={t.label}
              active={type === t.key}
              disabled={editing}
              onPress={() => changeType(t.key)}
            />
          ))}
        </Row>
        {editing && (
          <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 8 }}>
            Tipe tidak bisa diubah saat edit. Hapus lalu buat baru kalau salah tipe.
          </Text>
        )}

        <TextInput
          value={amount}
          onChangeText={setAmount}
          placeholder="Nominal (Rp)"
          placeholderTextColor={colors.muted}
          keyboardType="numeric"
          style={input}
        />
        <TextInput
          value={date}
          onChangeText={setDate}
          placeholder="Tanggal (YYYY-MM-DD)"
          placeholderTextColor={colors.muted}
          keyboardType="numbers-and-punctuation"
          style={input}
        />

        <Text style={label}>{type === 'transfer' ? 'Dari dompet' : 'Dompet'}</Text>
        {wallets.length === 0 && (
          <Text style={{ color: colors.muted, marginBottom: 8 }}>
            Belum ada dompet. Buat di tab Dompet.
          </Text>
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
                <Chip
                  key={w.id}
                  label={w.name}
                  active={toWalletId === w.id}
                  onPress={() => setToWalletId(w.id)}
                />
              ))}
            </Row>
          </>
        ) : (
          <>
            <Text style={label}>Kategori</Text>
            <Row>
              {formCategories.map((c) => (
                <Chip
                  key={c.id}
                  label={c.name}
                  active={categoryId === c.id}
                  onPress={() => setCategoryId(c.id)}
                />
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
          <Text style={{ color: '#fff', textAlign: 'center', fontWeight: '600' }}>
            {editing ? 'Simpan perubahan' : 'Simpan'}
          </Text>
        </Pressable>
        {editing && (
          <Pressable onPress={resetForm} style={{ padding: 12 }}>
            <Text style={{ color: colors.muted, textAlign: 'center' }}>Batal edit</Text>
          </Pressable>
        )}
      </View>

      {/* ===== RIWAYAT + CARI + FILTER ===== */}
      <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 8 }}>Riwayat</Text>
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Cari catatan, kategori, atau dompet"
        placeholderTextColor={colors.muted}
        style={[input, { backgroundColor: colors.card }]}
      />
      <Pressable onPress={() => setShowFilter((v) => !v)} style={{ marginBottom: 8 }}>
        <Text style={{ color: colors.primary, fontWeight: '600' }}>
          {showFilter ? '▴' : '▾'} Filter lanjutan{hasFilter ? ' (aktif)' : ''}
        </Text>
      </Pressable>

      {showFilter && (
        <View style={card}>
          <Text style={label}>Tipe</Text>
          <Row>
            <Chip label="Semua" active={fType === null} onPress={() => setFType(null)} />
            {TYPES.map((t) => (
              <Chip
                key={t.key}
                label={t.label}
                active={fType === t.key}
                onPress={() => setFType(t.key)}
              />
            ))}
          </Row>

          <Text style={label}>Kategori</Text>
          <Row>
            <Chip label="Semua" active={fCat === null} onPress={() => setFCat(null)} />
            {allCategories.map((c) => (
              <Chip
                key={c.id}
                label={`${c.name} · ${c.type === 'income' ? 'masuk' : 'keluar'}`}
                active={fCat === c.id}
                onPress={() => setFCat(c.id)}
              />
            ))}
          </Row>

          <Text style={label}>Rentang tanggal</Text>
          <Row>
            <Chip
              label="Bulan ini"
              active={fFrom === `${monthPrefix()}-01` && fTo === `${monthPrefix()}-31`}
              onPress={() => {
                setFFrom(`${monthPrefix()}-01`);
                setFTo(`${monthPrefix()}-31`);
              }}
            />
          </Row>
          <TextInput
            value={fFrom}
            onChangeText={setFFrom}
            placeholder="Dari (YYYY-MM-DD)"
            placeholderTextColor={colors.muted}
            keyboardType="numbers-and-punctuation"
            style={input}
          />
          <TextInput
            value={fTo}
            onChangeText={setFTo}
            placeholder="Sampai (YYYY-MM-DD)"
            placeholderTextColor={colors.muted}
            keyboardType="numbers-and-punctuation"
            style={input}
          />
          <Pressable onPress={resetFilter}>
            <Text style={{ color: colors.muted, textAlign: 'center' }}>Reset semua filter</Text>
          </Pressable>
        </View>
      )}

      <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 8 }}>
        {rows.length} transaksi · ketuk untuk edit, tekan lama untuk hapus
      </Text>
      {rows.length === 0 && <Text style={{ color: colors.muted }}>Tidak ada transaksi.</Text>}

      {rows.map((r) => {
        const isTransfer = r.type === 'transfer';
        const sign = r.type === 'income' ? '+' : r.type === 'expense' ? '-' : '';
        const amountColor =
          r.type === 'income' ? colors.primary : r.type === 'expense' ? '#DC2626' : colors.text;
        return (
          <Pressable
            key={r.id}
            onPress={() => onEdit(r)}
            onLongPress={() => onDelete(r)}
            style={[card, r.id === editingId && { borderColor: colors.primary, borderWidth: 2 }]}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: colors.text, fontWeight: '600' }}>
                {isTransfer ? 'Transfer' : r.category_name}
              </Text>
              <Text style={{ color: amountColor, fontWeight: '600' }}>
                {sign}
                {formatRupiah(r.amount)}
              </Text>
            </View>
            <Text style={{ color: colors.muted, marginTop: 2 }}>
              {isTransfer ? `${r.from_name} → ${r.to_name}` : r.wallet_name} · {r.transaction_date}
              {r.note ? ` · ${r.note}` : ''}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
