import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { SQLiteProvider } from 'expo-sqlite';
import RootTabs from './src/navigation/RootTabs';
import AnggaranScreen from './src/screens/AnggaranScreen';
import { migrateDbIfNeeded } from './src/db/migrations';
import { useColors } from './src/theme/useColors';

const Stack = createNativeStackNavigator();

export default function App() {
  const scheme = useColorScheme();
  const colors = useColors();
  return (
    <SQLiteProvider databaseName="dompetku.db" onInit={migrateDbIfNeeded}>
      <NavigationContainer theme={scheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack.Navigator>
          <Stack.Screen name="Tabs" component={RootTabs} options={{ headerShown: false }} />
          <Stack.Screen
            name="Anggaran"
            component={AnggaranScreen}
            options={{
              title: 'Anggaran',
              headerStyle: { backgroundColor: colors.card },
              headerTintColor: colors.text,
            }}
          />
        </Stack.Navigator>
        <StatusBar style="auto" />
      </NavigationContainer>
    </SQLiteProvider>
  );
}
