import { useEffect, useState } from 'react';
import { View, Pressable } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../theme/useColors';
import T from '../components/T';
import AnalisisScreen from './AnalisisScreen';
import PasarScreen from './PasarScreen';
import { useLang } from '../i18n';

export default function AnalisisPasarScreen() {
  const colors = useColors();
  const { t } = useLang();
  const insets = useSafeAreaInsets();
  const route = useRoute<any>();
  const [seg, setSeg] = useState<'analisis' | 'pasar'>(route.params?.segment === 'pasar' ? 'pasar' : 'analisis');

  useEffect(() => {
    if (route.params?.segment === 'pasar') setSeg('pasar');
    else if (route.params?.segment === 'analisis') setSeg('analisis');
  }, [route.params?.segment]);

  const opts: { key: 'analisis' | 'pasar'; label: string }[] = [
    { key: 'analisis', label: 'tab.Analisis' },
    { key: 'pasar', label: 'seg.pasar' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: 16, paddingBottom: 6 }}>
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: colors.primarySoft,
            borderRadius: 14,
            padding: 4,
          }}
        >
          {opts.map((o) => {
            const active = seg === o.key;
            return (
              <Pressable
                key={o.key}
                onPress={() => setSeg(o.key)}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  paddingVertical: 9,
                  borderRadius: 10,
                  backgroundColor: active ? colors.card : 'transparent',
                }}
              >
                <T v="label" color={active ? colors.primary : colors.muted}>
                  {t(o.label)}
                </T>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={{ flex: 1 }}>{seg === 'analisis' ? <AnalisisScreen /> : <PasarScreen />}</View>
    </View>
  );
}
