import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { SQLiteProvider } from 'expo-sqlite';
import RootTabs from './src/navigation/RootTabs';
import { migrateDbIfNeeded } from './src/db/migrations';

export default function App() {
  const scheme = useColorScheme();
  return (
    <SQLiteProvider databaseName="dompetku.db" onInit={migrateDbIfNeeded}>
      <NavigationContainer theme={scheme === 'dark' ? DarkTheme : DefaultTheme}>
        <RootTabs />
        <StatusBar style="auto" />
      </NavigationContainer>
    </SQLiteProvider>
  );
}
