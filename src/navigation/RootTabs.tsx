import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../theme/useColors';
import BerandaScreen from '../screens/BerandaScreen';
import TransaksiScreen from '../screens/TransaksiScreen';
import DompetScreen from '../screens/DompetScreen';
import AnalisisScreen from '../screens/AnalisisScreen';
import PasarScreen from '../screens/PasarScreen';

const Tab = createBottomTabNavigator();

const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
  Beranda: 'home-outline',
  Transaksi: 'swap-horizontal-outline',
  Dompet: 'wallet-outline',
  Analisis: 'stats-chart-outline',
  Pasar: 'trending-up-outline',
};

export default function RootTabs() {
  const colors = useColors();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.card },
        headerTitleStyle: { color: colors.text },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        tabBarIcon: ({ color, size }) => (
          <Ionicons name={icons[route.name]} size={size} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Beranda" component={BerandaScreen} />
      <Tab.Screen name="Transaksi" component={TransaksiScreen} />
      <Tab.Screen name="Dompet" component={DompetScreen} />
      <Tab.Screen name="Analisis" component={AnalisisScreen} />
      <Tab.Screen name="Pasar" component={PasarScreen} />
    </Tab.Navigator>
  );
}
