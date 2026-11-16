import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useColorScheme } from 'react-native';
import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import RootTabs from './src/navigation/RootTabs';
import AnggaranScreen from './src/screens/AnggaranScreen';
import TabunganScreen from './src/screens/TabunganScreen';
import PengaturanScreen from './src/screens/PengaturanScreen';
import RecurringScreen from './src/screens/RecurringScreen';
import KeamananScreen from './src/screens/KeamananScreen';
import NotifikasiScreen from './src/screens/NotifikasiScreen';
import PasarScreen from './src/screens/PasarScreen';
import TentangScreen from './src/screens/TentangScreen';
import { QuickAddProvider } from './src/context/QuickAdd';
import { migrateDbIfNeeded } from './src/db/migrations';
import { runRecurring } from './src/db/recurringRepo';
import { syncNotifications } from './src/utils/notify';
import { useColors } from './src/theme/useColors';
import { AccentProvider } from './src/context/Accent';
import { LockProvider } from './src/context/Lock';
import { font } from './src/theme/fonts';
import AnimatedSplash from './src/components/AnimatedSplash';
import DialogHost from './src/components/AppDialog';
import PrivacyShield from './src/components/PrivacyShield';
import { useEffect } from 'react';
import { autoCheckUpdate } from './src/utils/updatePrompt';

async function initDb(db: SQLiteDatabase) {
  await migrateDbIfNeeded(db);
  try {
    await runRecurring(db);
  } catch {}
  try {
    await syncNotifications(db, true);
  } catch {}
}

const Stack = createNativeStackNavigator();

function AppInner() {
  const [loaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const scheme = useColorScheme();
  const colors = useColors();
  const [splashDone, setSplashDone] = useState(false);
  useEffect(() => {
    if (!splashDone) return;
    const t = setTimeout(autoCheckUpdate, 1000);
    return () => clearTimeout(t);
  }, [splashDone]);

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.border,
      primary: colors.primary,
    },
  };
  const header = {
    headerStyle: { backgroundColor: colors.background },
    headerTintColor: colors.text,
    headerTitleStyle: { fontFamily: font.bold },
    headerShadowVisible: false,
  };

  return (
    <>
    {loaded && (
    <SafeAreaProvider>
    <LockProvider>
    <SQLiteProvider databaseName="dompetku.db" onInit={initDb}>
      <QuickAddProvider>
        <NavigationContainer theme={theme}>
          <Stack.Navigator screenOptions={{ animation: 'slide_from_right' }}>
            <Stack.Screen name="Tabs" component={RootTabs} options={{ headerShown: false }} />
            <Stack.Screen name="Anggaran" component={AnggaranScreen} options={{ title: 'Anggaran', ...header }} />
            <Stack.Screen name="Tabungan" component={TabunganScreen} options={{ title: 'Target Tabungan', ...header }} />
            <Stack.Screen name="Pengaturan" component={PengaturanScreen} options={{ title: 'Pengaturan', ...header }} />
            <Stack.Screen name="Berulang" component={RecurringScreen} options={{ title: 'Transaksi Berulang', ...header }} />
            <Stack.Screen name="Keamanan" component={KeamananScreen} options={{ title: 'Keamanan', ...header }} />
            <Stack.Screen name="Notifikasi" component={NotifikasiScreen} options={{ title: 'Notifikasi', ...header }} />
            <Stack.Screen name="PasarMarket" component={PasarScreen} options={{ title: 'Pasar', ...header }} />
            <Stack.Screen name="Tentang" component={TentangScreen} options={{ title: "Tentang Aplikasi", ...header }} />
          </Stack.Navigator>
          <StatusBar style="auto" />
        </NavigationContainer>
        <DialogHost />
        <PrivacyShield />
      </QuickAddProvider>
    </SQLiteProvider>
    </LockProvider>
    </SafeAreaProvider>
    )}
    {!splashDone && <AnimatedSplash ready={loaded} onFinish={() => setSplashDone(true)} />}
    </>
  );
}

export default function App() {
  return (
    <AccentProvider>
      <AppInner />
    </AccentProvider>
  );
}
