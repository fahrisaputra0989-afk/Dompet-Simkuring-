import { View, Text } from 'react-native';
import { useColors } from '../theme/useColors';

export type Bucket = { label: string; income: number; expense: number };

export default function BarChart({ data }: { data: Bucket[] }) {
  const colors = useColors();
  const H = 110;
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const barW = data.length > 16 ? 3 : 8;
  const every = data.length > 16 ? 5 : 1;
  const h = (v: number) => (v > 0 ? Math.max(2, Math.round((v / max) * H)) : 0);

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: H }}>
        {data.map((d, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'flex-end',
              justifyContent: 'center',
              gap: 2,
            }}
          >
            <View style={{ width: barW, height: h(d.income), backgroundColor: colors.primary, borderRadius: 2 }} />
            <View style={{ width: barW, height: h(d.expense), backgroundColor: '#DC2626', borderRadius: 2 }} />
          </View>
        ))}
      </View>
      <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 4 }} />
      <View style={{ flexDirection: 'row' }}>
        {data.map((d, i) => (
          <Text
            key={i}
            style={{ flex: 1, textAlign: 'center', fontSize: 10, color: colors.muted }}
            numberOfLines={1}
          >
            {i % every === 0 ? d.label : ''}
          </Text>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
        <Text style={{ color: colors.primary, fontSize: 12 }}>■ Pemasukan</Text>
        <Text style={{ color: '#DC2626', fontSize: 12 }}>■ Pengeluaran</Text>
      </View>
    </View>
  );
}
