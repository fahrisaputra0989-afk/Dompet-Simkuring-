import { useCallback, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { useColors } from '../theme/useColors';
import { formatRupiah, usageColor } from '../utils/format';
import { monthPrefix } from '../utils/date';
import { getBudgets, type BudgetRow } from '../db/budgetRepo';

export default function BudgetSummaryCard() {
  const db = useSQLiteContext();
  const colors = useColors();
  const navigation = useNavigation();
  const [budgets, setBudgets] = useState<BudgetRow[]>([]);

  useFocusEffect(
    useCallback(() => {
      getBudgets(db, monthPrefix()).then(setBudgets);
    }, [db])
  );

  const totalLimit = budgets.reduce((s, b) => s + b.limit_amount, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const over = budgets.filter((b) => b.spent > b.limit_amount).length;
  const pct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
  const color = usageColor(pct, colors.primary);

  return (
    <Pressable
      onPress={() => navigation.navigate('Anggaran' as never)}
      style={{
        backgroundColor: colors.card,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ color: colors.text, fontWeight: '600' }}>Anggaran bulan ini</Text>
        <Text style={{ color: colors.primary }}>Kelola ›</Text>
      </View>

      {budgets.length === 0 ? (
        <Text style={{ color: colors.muted, marginTop: 8 }}>
          Belum ada anggaran. Ketuk untuk membuat.
        </Text>
      ) : (
        <>
          <Text style={{ color: colors.muted, marginTop: 8 }}>
            {formatRupiah(totalSpent)} dari {formatRupiah(totalLimit)} ({pct}%)
          </Text>
          <View
            style={{
              height: 8,
              borderRadius: 4,
              backgroundColor: colors.primarySoft,
              marginTop: 8,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                height: 8,
                width: `${Math.min(100, pct)}%`,
                backgroundColor: color,
              }}
            />
          </View>
          {over > 0 && (
            <Text style={{ color: '#DC2626', marginTop: 8 }}>
              {over} kategori melebihi batas
            </Text>
          )}
        </>
      )}
    </Pressable>
  );
}
