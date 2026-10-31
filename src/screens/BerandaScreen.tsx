import { useCallback, useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { useColors } from '../theme/useColors';
import BudgetSummaryCard from '../components/BudgetSummaryCard';
import SavingsSummaryCard from '../components/SavingsSummaryCard';
import { formatRupiah } from '../utils/format';
import { monthPrefix, monthLabel } from '../utils/date';
import { getWallets } from '../db/walletRepo';
import { getMonthSummary, type MonthSummary } from '../db/summaryRepo';
import { getTransactions, type TxRow } from '../db/transactionRepo';

export default function BerandaScreen() {
  const db = useSQLiteContext();
  const colors = useColors();
  const navigation = useNavigation();

  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<MonthSummary>({ income: 0, expense: 0 });
  const [recent, setRecent] = useState<TxRow[]>([]);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const wallets = await getWallets(db);
        setTotal(wallets.reduce((s, w) => s + w.balance, 0));
        setSummary(await getMonthSummary(db, monthPrefix()));
        setRecent(await getTransactions(db, 5));
      })();
    }, [db])
  );

  const card = {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  };
  const selisih = summary.income - summary.expense;

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
    >
      <View style={[card, { backgroundColor: colors.primary, borderWidth: 0 }]}>
        <Text style={{ color: '#fff', opacity: 0.85 }}>Total saldo</Text>
        <Text style={{ color: '#fff', fontSize: 28, fontWeight: '700', marginTop: 4 }}>
          {formatRupiah(total)}
        </Text>
      </View>

      <Text style={{ color: colors.muted, marginBottom: 8 }}>{monthLabel()}</Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={[card, { flex: 1 }]}>
          <Text style={{ color: colors.muted, fontSize: 12 }}>Pemasukan</Text>
          <Text style={{ color: colors.primary, fontWeight: '700', marginTop: 4 }}>
            {formatRupiah(summary.income)}
          </Text>
        </View>
        <View style={[card, { flex: 1 }]}>
          <Text style={{ color: colors.muted, fontSize: 12 }}>Pengeluaran</Text>
          <Text style={{ color: '#DC2626', fontWeight: '700', marginTop: 4 }}>
            {formatRupiah(summary.expense)}
          </Text>
        </View>
      </View>
      <View style={card}>
        <Text style={{ color: colors.muted, fontSize: 12 }}>Selisih bulan ini</Text>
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

      <BudgetSummaryCard />
      <SavingsSummaryCard />

      <Pressable
        onPress={() => navigation.navigate('Transaksi' as never)}
        style={{ backgroundColor: colors.primary, borderRadius: 12, padding: 12, marginBottom: 16 }}
      >
        <Text style={{ color: '#fff', textAlign: 'center', fontWeight: '600' }}>
          + Tambah transaksi
        </Text>
      </Pressable>

      <Text style={{ color: colors.text, fontWeight: '600', marginBottom: 8 }}>
        Transaksi terbaru
      </Text>
      {recent.length === 0 && <Text style={{ color: colors.muted }}>Belum ada transaksi.</Text>}
      {recent.map((r) => {
        const isTransfer = r.type === 'transfer';
        const sign = r.type === 'income' ? '+' : r.type === 'expense' ? '-' : '';
        const amountColor =
          r.type === 'income' ? colors.primary : r.type === 'expense' ? '#DC2626' : colors.text;
        return (
          <View key={r.id} style={card}>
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
            </Text>
          </View>
        );
      })}
    </ScrollView>
  );
}
