import { useCallback, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../theme/useColors';
import T from './T';
import { flagOf } from './CurrencyPicker';
import Card from './Card';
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
  const pct = active.length > 0
    ? Math.round(
        (active.reduce((sum, g) => sum + (g.target_amount > 0 ? Math.min(1, Math.max(0, g.saved) / g.target_amount) : 0), 0) /
          active.length) * 100
      )
    : 0;
  const flags = Array.from(new Set(active.map((g) => g.currency ?? 'IDR'))).slice(0, 4);

  return (
    <Pressable onPress={() => navigation.navigate('Tabungan' as never)} style={{ flex: 1 }}>
      <Card style={{ marginBottom: 0, padding: 14, height: 138, justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: colors.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="flag-outline" size={16} color={colors.primary} />
          </View>
          <T v="label">Tabungan</T>
        </View>

        {goals.length === 0 ? (
          <View>
            <T v="label" muted>
              Belum ada target
            </T>
            <T v="label" color={colors.primary}>
              Buat target ›
            </T>
          </View>
        ) : active.length === 0 ? (
          <View>
            <T v="title" color={colors.primary} style={{ fontSize: 20 }}>
              Tercapai ✓
            </T>
            <T v="caption" muted>
              {done} target selesai
            </T>
          </View>
        ) : (
          <View>
            <T v="title" color={colors.primary} style={{ fontSize: 24 }}>
              {pct}%
            </T>
            <T v="caption" muted numberOfLines={1}>
              {active.length} target aktif · {flags.map(flagOf).join(' ')}
            </T>
          </View>
        )}

        <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.primarySoft, overflow: 'hidden' }}>
          <View style={{ height: 6, width: `${active.length === 0 && goals.length > 0 ? 100 : pct}%`, backgroundColor: colors.primary }} />
        </View>
      </Card>
    </Pressable>
  );
}
