import { useCallback, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../theme/useColors';
import T from './T';
import Card from './Card';
import { formatRupiah } from '../utils/format';
import { monthPrefix } from '../utils/date';
import { getBudgets, type BudgetRow } from '../db/budgetRepo';
import { useLang } from '../i18n';

export default function BudgetSummaryCard() {
  const db = useSQLiteContext();
  const colors = useColors();
  const navigation = useNavigation();
  const { t } = useLang();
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
  const bar = pct >= 100 ? colors.expense : pct >= 80 ? colors.warn : colors.primary;

  return (
    <Pressable onPress={() => navigation.navigate('Anggaran' as never)} style={{ flex: 1 }}>
      <Card style={{ marginBottom: 0, padding: 14, height: 138, justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="pie-chart-outline" size={16} color={colors.primary} />
          </View>
          <T v="label">{t('bud.budget')}</T>
        </View>

        {budgets.length === 0 ? (
          <View>
            <T v="label" muted>{t('card.notSet')}</T>
            <T v="label" color={colors.primary}>{t('card.setNow')} ›</T>
          </View>
        ) : (
          <View>
            <T v="title" color={bar} style={{ fontSize: 24 }}>{pct}%</T>
            <T v="caption" muted numberOfLines={1} adjustsFontSizeToFit>
              {over > 0 ? t('card.over').replace('{n}', String(over)) : `${t('bud.used')} ${formatRupiah(totalSpent)}`}
            </T>
          </View>
        )}

        <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.primarySoft, overflow: 'hidden' }}>
          <View style={{ height: 6, width: `${Math.min(100, pct)}%`, backgroundColor: bar }} />
        </View>
      </Card>
    </Pressable>
  );
}
