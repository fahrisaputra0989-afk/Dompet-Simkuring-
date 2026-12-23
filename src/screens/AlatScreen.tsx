import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import T from '../components/T';
import { useColors } from '../theme/useColors';
import { useLang } from '../i18n';

// Tambah alat baru: daftarkan di sini, lalu tambahkan Stack.Screen-nya di App.tsx.
const TOOLS = [
  { route: 'Hutang', icon: 'people-outline', title: 'debt.title', desc: 'debt.desc' },
  { route: 'Kalkulator', icon: 'calculator-outline', title: 'tool.calc', desc: 'tool.calcD' },
] as const;

export default function AlatScreen() {
  const c = useColors();
  const { t } = useLang();
  const navigation = useNavigation();
  return (
    <View style={{ gap: 10, marginBottom: 20 }}>
      {TOOLS.map((x) => (
        <Pressable
          key={x.route}
          onPress={() => navigation.navigate(x.route as never)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 18, backgroundColor: c.card }}
        >
          <View style={{ padding: 10, borderRadius: 24, backgroundColor: c.primarySoft }}>
            <Ionicons name={x.icon} size={24} color={c.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <T v="label">{t(x.title)}</T>
            <T v="caption" muted>{t(x.desc)}</T>
          </View>
          <Ionicons name="chevron-forward" size={20} color={c.muted} />
        </Pressable>
      ))}
    </View>
  );
}
