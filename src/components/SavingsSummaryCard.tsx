import { useCallback, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { useColors } from '../theme/useColors';
import { formatRupiah } from '../utils/format';
import { getGoals, type Goal } from '../db/savingsRepo';

export default function SavingsSummaryCard() {
  const db = useSQLiteContext();
  const colors = useColors();
  const navigation = useNavigation();
  const [goals, setGoals] = useState<Goal[]>([]);

  useFocusEffect(
    useCallback(() => {
      getGoals(db).then(setGoals);
    }, [db])
  );

  const active = goals.filter((g) => g.status === 'active');
  const done = goals.filter((g) => g.status === 'completed').length;
  const saved = active.reduce((s, g) => s + Math.max(0, g.saved), 0);
  const target = active.reduce((s, g) => s + g.target_amount, 0);
  const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;

  return (
    <Pressable
      onPress={() => navigation.navigate('Tabungan' as never)}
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
        <Text style={{ color: colors.text, fontWeight: '600' }}>Target tabungan</Text>
        <Text style={{ color: colors.primary }}>Kelola ›</Text>
      </View>
      {goals.length === 0 ? (
        <Text style={{ color: colors.muted, marginTop: 8 }}>Belum ada target. Ketuk untuk membuat.</Text>
      ) : (
        <>
          <Text style={{ color: colors.muted, marginTop: 8 }}>
            {active.length} aktif · {done} tercapai
          </Text>
          {active.length > 0 && (
            <>
              <Text style={{ color: colors.muted, marginTop: 4 }}>
                {formatRupiah(saved)} dari {formatRupiah(target)} ({pct}%)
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
                <View style={{ height: 8, width: `${pct}%`, backgroundColor: colors.primary }} />
              </View>
            </>
          )}
        </>
      )}
    </Pressable>
  );
}
