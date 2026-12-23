import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../theme/useColors';
import { useLang } from '../i18n';

const rp = (n: number) => 'Rp ' + Math.round(n).toLocaleString('id-ID');

function Bar({ pct, color }: { pct: number; color: string }) {
  const colors = useColors();
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.primarySoft, overflow: 'hidden' }}>
      <View style={{ width: `${Math.min(100, Math.max(2, pct))}%`, height: 8, borderRadius: 4, backgroundColor: color }} />
    </View>
  );
}

function IconBubble({ name, color }: { name: any; color: string }) {
  return (
    <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: color + '22', alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={name} size={20} color={color} />
    </View>
  );
}

export function CompareCard({ current, previous }: { current: number; previous: number }) {
  const colors = useColors();
  const { t } = useLang();
  const card = {
    backgroundColor: colors.card, borderRadius: 20, borderWidth: 1,
    borderColor: colors.border, padding: 16, marginBottom: 12,
  } as const;

  if (previous === 0) {
    return (
      <View style={[card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
        <IconBubble name="analytics-outline" color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{t('ana.vs')}</Text>
          <Text style={{ color: colors.muted, marginTop: 2 }}>{t('ana.base')}</Text>
        </View>
      </View>
    );
  }

  const diff = ((current - previous) / previous) * 100;
  const up = diff > 0;
  const color = up ? colors.expense : colors.income;
  const max = Math.max(current, previous);

  return (
    <View style={card}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: colors.text, fontWeight: '700', flex: 1 }}>{t('ana.vs')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: color + '22', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, gap: 4 }}>
          <Ionicons name={up ? 'trending-up' : 'trending-down'} size={14} color={color} />
          <Text style={{ color, fontWeight: '700' }}>{Math.abs(diff).toFixed(0)}%</Text>
        </View>
      </View>

      <View style={{ marginTop: 14, gap: 10 }}>
        <View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
            <Text style={{ color: colors.muted }}>{t('ana.thisP')}</Text>
            <Text style={{ color: colors.text }}>{rp(current)}</Text>
          </View>
          <Bar pct={(current / max) * 100} color={color} />
        </View>
        <View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
            <Text style={{ color: colors.muted }}>{t('ana.prevP')}</Text>
            <Text style={{ color: colors.text }}>{rp(previous)}</Text>
          </View>
          <Bar pct={(previous / max) * 100} color={colors.muted} />
        </View>
      </View>

      <Text style={{ color: colors.muted, marginTop: 12 }}>
        {t(up ? 'ana.up' : 'ana.down').replace('{x}', rp(Math.abs(current - previous)))}
      </Text>
    </View>
  );
}

export function InsightCard(props: { topName: string; topPct: number; topColor: string; avgPerDay: number }) {
  const colors = useColors();
  const { t } = useLang();
  const card = {
    backgroundColor: colors.card, borderRadius: 20, borderWidth: 1,
    borderColor: colors.border, padding: 16, marginBottom: 12,
  } as const;

  return (
    <View style={card}>
      <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 14 }}>{t('ana.insight')}</Text>

      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <IconBubble name="flame" color={props.topColor} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.muted }}>{t('ana.biggest')}</Text>
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>
            {props.topName}{' '}
            <Text style={{ color: props.topColor }}>· {props.topPct}%</Text>
          </Text>
          <View style={{ marginTop: 6 }}>
            <Bar pct={props.topPct} color={props.topColor} />
          </View>
        </View>
      </View>

      <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 14 }} />

      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <IconBubble name="calendar" color={colors.warn} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.muted }}>{t('ana.avg')}</Text>
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>{rp(props.avgPerDay)}</Text>
        </View>
      </View>
    </View>
  );
}
