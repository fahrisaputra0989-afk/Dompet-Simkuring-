import { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useColors } from '../theme/useColors';

export default function BerandaScreen() {
  const db = useSQLiteContext();
  const colors = useColors();
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM categories').then((r) =>
      setCount(r?.n ?? 0)
    );
  }, [db]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
      <Text style={{ color: colors.text, fontSize: 20, fontWeight: '600' }}>Beranda</Text>
      <Text style={{ color: colors.muted, marginTop: 8 }}>
        Kategori di database: {count ?? '...'}
      </Text>
    </View>
  );
}
