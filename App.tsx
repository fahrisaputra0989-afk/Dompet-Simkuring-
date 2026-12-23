import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useState, useEffect } from 'react';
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
import KalkulatorScreen from './src/screens/KalkulatorScreen';
import HutangScreen from './src/screens/HutangScreen';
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
import { autoCheckUpdate } from './src/utils/updatePrompt';
import { useLang } from './src/i18n';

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
  const { t } = useLang();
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
    const tm = setTimeout(autoCheckUpdate, 1000);
    return () => clearTimeout(tm);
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
                    <Stack.Screen name="Anggaran" component={AnggaranScreen} options={{ title: t('bud.budget'), ...header }} />
                    <Stack.Screen name="Tabungan" component={TabunganScreen} options={{ title: t('nav.goals'), ...header }} />
                    <Stack.Screen name="Pengaturan" component={PengaturanScreen} options={{ title: t('nav.settings'), ...header }} />
                    <Stack.Screen name="Berulang" component={RecurringScreen} options={{ title: t('set.recur'), ...header }} />
                    <Stack.Screen name="Keamanan" component={KeamananScreen} options={{ title: t('set.security'), ...header }} />
                    <Stack.Screen name="Notifikasi" component={NotifikasiScreen} options={{ title: t('set.notif'), ...header }} />
                    <Stack.Screen name="PasarMarket" component={PasarScreen} options={{ title: t('seg.pasar'), ...header }} />
                    <Stack.Screen name="Hutang" component={HutangScreen} options={{ title: t('debt.title'), ...header }} />
                    <Stack.Screen name="Kalkulator" component={KalkulatorScreen} options={{ title: t('tool.calc'), ...header }} />
                    <Stack.Screen name="Tentang" component={TentangScreen} options={{ title: t('set.about'), ...header }} />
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
