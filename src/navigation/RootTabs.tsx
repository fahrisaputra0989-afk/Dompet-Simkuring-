import { type ComponentType } from 'react';
import { View, Pressable } from 'react-native';
import { createBottomTabNavigator, type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../theme/useColors';
import { font } from '../theme/fonts';
import T from '../components/T';
import { useQuickAdd } from '../context/QuickAdd';
import BerandaScreen from '../screens/BerandaScreen';
import TransaksiScreen from '../screens/TransaksiScreen';
import DompetScreen from '../screens/DompetScreen';
import AnalisisPasarScreen from '../screens/AnalisisPasarScreen';
import { useLang } from '../i18n';

const Tab = createBottomTabNavigator();

// Setiap kali transaksi disimpan dari tombol +, layar di-mount ulang supaya datanya segar.
function withRefresh(Screen: ComponentType<any>) {
  return function Wrapped(props: any) {
    const { version } = useQuickAdd();
    return <Screen key={version} {...props} />;
  };
}
const Beranda = withRefresh(BerandaScreen);
const Transaksi = withRefresh(TransaksiScreen);
const Dompet = withRefresh(DompetScreen);
const Analisis = withRefresh(AnalisisPasarScreen);

const ICONS: Record<string, [string, string]> = {
  Beranda: ['home', 'home-outline'],
  Transaksi: ['swap-horizontal', 'swap-horizontal-outline'],
  Dompet: ['wallet', 'wallet-outline'],
  Analisis: ['stats-chart', 'stats-chart-outline'],
};

function TabBar({ state, navigation }: BottomTabBarProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { open } = useQuickAdd();
  const { t } = useLang();

  const tabs = state.routes.map((route, index) => {
    const focused = state.index === index;
    const [on, off] = ICONS[route.name] ?? ['ellipse', 'ellipse-outline'];
    const onPress = () => {
      const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
      if (!focused && !e.defaultPrevented) {
        Haptics.selectionAsync();
        navigation.navigate(route.name as never);
      }
    };
    return (
      <Pressable key={route.key} onPress={onPress} style={{ flex: 1, alignItems: 'center' }}>
        <View
          style={{
            width: 46,
            height: 30,
            borderRadius: 15,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: focused ? colors.primarySoft : 'transparent',
          }}
        >
          <Ionicons name={(focused ? on : off) as any} size={22} color={focused ? colors.primary : colors.muted} />
        </View>
        <T
          numberOfLines={1}
          v="caption"
          color={focused ? colors.primary : colors.muted}
          style={{ fontSize: 11, marginTop: 2, fontFamily: focused ? font.bold : font.medium }}
        >
          {t('tab.' + route.name)}
        </T>
      </Pressable>
    );
  });

  const centerSlot = (
    <View key="center" style={{ width: 62, alignItems: 'center' }}>
      <View style={{ height: 30 }} />
      <T v="caption" muted style={{ fontSize: 11, marginTop: 2 }}>
        {t('tab.Catat')}
      </T>
    </View>
  );

  const items = [
    <View key="left" style={{ flex: 1, flexDirection: 'row' }}>{tabs.slice(0, 2)}</View>,
    centerSlot,
    <View key="right" style={{ flex: 1, flexDirection: 'row' }}>{tabs.slice(2)}</View>,
  ];

  return (
    <View style={{ backgroundColor: colors.background }}>
      <View
        style={{
          marginTop: 26,
          flexDirection: 'row',
          backgroundColor: colors.card,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingTop: 8,
          paddingBottom: insets.bottom + 6,
        }}
      >
        {items}
      </View>
      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' }}>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            open();
          }}
          style={{
            width: 62,
            height: 62,
            borderRadius: 31,
            borderWidth: 5,
            borderColor: colors.background,
            backgroundColor: colors.primary,
            elevation: 8,
            shadowColor: colors.primary,
            shadowOpacity: 0.35,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 6 },
          }}
        >
          <LinearGradient
            colors={[colors.primary, colors.primaryDeep]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ flex: 1, borderRadius: 26, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="add" size={32} color="#fff" />
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

export default function RootTabs() {
  const colors = useColors();
  const { t } = useLang();
  return (
    <Tab.Navigator
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { fontFamily: font.bold, color: colors.text, fontSize: 20 },
        headerTitleAlign: 'left',
        headerShadowVisible: false,
        animation: 'shift',
      }}
    >
      <Tab.Screen name="Beranda" component={Beranda} options={{ headerShown: false }} />
      <Tab.Screen name="Transaksi" component={Transaksi} />
      <Tab.Screen name="Dompet" component={Dompet} />
      <Tab.Screen name="Analisis" component={Analisis} options={{ headerShown: false }} />
    </Tab.Navigator>
  );
}
