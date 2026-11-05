import { useCallback, useState } from 'react';
import { appAlert } from '../components/AppDialog';
import { View, Text, TextInput, Pressable, ScrollView, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { useColors } from '../theme/useColors';
import { formatRupiah, parseRupiah, usageColor } from '../utils/format';
import { monthPrefix, monthLabel } from '../utils/date';
import { getCategories, type Category } from '../db/categoryRepo';
import { getBudgets, saveBudget, deleteBudget, type BudgetRow } from '../db/budgetRepo';

export default function AnggaranScreen() {
  const db = useSQLiteContext();
  const colors = useColors();

  const [budgets, setBudgets] = useState<BudgetRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [limit, setLimit] = useState('');

  const load = useCallback(async () => {
    setBudgets(await getBudgets(db, monthPrefix()));
    setCategories(await getCategories(db, 'expense'));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onSave = async () => {
    const nominal = parseRupiah(limit);
    if (!categoryId) return appAlert('Pilih kategori dulu');
    if (nominal <= 0) return appAlert('Batas anggaran harus lebih dari nol');
    await saveBudget(db, categoryId, monthPrefix(), nominal);
    setCategoryId(null);
    setLimit('');
    load();
  };

  const onPick = (b: BudgetRow) => {
    setCategoryId(b.category_id);
    setLimit(String(b.limit_amount));
  };

  const onDelete = (b: BudgetRow) => {
    appAlert('Hapus anggaran?', `Anggaran "${b.category_name}" dihapus. Transaksi tetap aman.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await deleteBudget(db, b.id);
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
  const existing = budgets.find((b) => b.category_id === categoryId);

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={{ color: colors.muted, marginBottom: 8 }}>{monthLabel()}</Text>

      <View style={card}>
        <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 8 }}>
          {existing ? 'Ubah batas anggaran' : 'Tambah anggaran'}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {categories.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => setCategoryId(c.id)}
              style={{
                paddingVertical: 8,
                paddingHorizontal: 14,
                borderRadius: 12,
                marginRight: 8,
                marginBottom: 8,
                backgroundColor: categoryId === c.id ? colors.primary : colors.primarySoft,
              }}
            >
              <Text style={{ color: categoryId === c.id ? '#fff' : colors.text }}>{c.name}</Text>
            </Pressable>
          ))}
        </View>
        <TextInput
          value={limit}
          onChangeText={setLimit}
          placeholder="Batas pengeluaran (Rp)"
          placeholderTextColor={colors.muted}
          keyboardType="numeric"
          style={{
            color: colors.text,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: 12,
            padding: 10,
            marginBottom: 12,
          }}
        />
        <Pressable
          onPress={onSave}
          style={{ backgroundColor: colors.primary, borderRadius: 12, padding: 12 }}
        >
          <Text style={{ color: '#fff', textAlign: 'center', fontWeight: '600' }}>Simpan</Text>
        </Pressable>
      </View>

      <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 8 }}>
        Ketuk untuk ubah, tekan lama untuk hapus
      </Text>
      {budgets.length === 0 && (
        <Text style={{ color: colors.muted }}>Belum ada anggaran bulan ini.</Text>
      )}

      {budgets.map((b) => {
        const pct = Math.round((b.spent / b.limit_amount) * 100);
        const sisa = b.limit_amount - b.spent;
        const color = usageColor(pct, colors.primary);
        return (
          <Pressable key={b.id} onPress={() => onPick(b)} onLongPress={() => onDelete(b)} style={card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: colors.text, fontWeight: '600' }}>{b.category_name}</Text>
              <Text style={{ color, fontWeight: '600' }}>{pct}%</Text>
            </View>
            <View
              style={{
                height: 8,
                borderRadius: 4,
                backgroundColor: colors.primarySoft,
                marginTop: 8,
                overflow: 'hidden',
              }}
            >
              <View style={{ height: 8, width: `${Math.min(100, pct)}%`, backgroundColor: color }} />
            </View>
            <Text style={{ color: colors.muted, marginTop: 8 }}>
              Terpakai {formatRupiah(b.spent)} dari {formatRupiah(b.limit_amount)}
            </Text>
            <Text style={{ color: sisa >= 0 ? colors.muted : '#DC2626' }}>
              {sisa >= 0 ? `Sisa ${formatRupiah(sisa)}` : `Lebih ${formatRupiah(-sisa)}`}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
