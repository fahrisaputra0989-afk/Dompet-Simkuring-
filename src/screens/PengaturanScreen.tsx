import { useState } from 'react';
import { View, Pressable, ScrollView, Alert } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../theme/useColors';
import T from '../components/T';
import { todayStr } from '../utils/date';

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)];
    out += i + 1 < bytes.length ? B64[((b & 15) << 2) | (c >> 6)] : '=';
    out += i + 2 < bytes.length ? B64[c & 63] : '=';
  }
  return out;
}

export default function PengaturanScreen() {
  const db = useSQLiteContext();
  const colors = useColors();
  const [busy, setBusy] = useState(false);

  const onBackup = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Berbagi file tidak tersedia di perangkat ini');
        return;
      }
      const data = await db.serializeAsync();
      const uri = `${FileSystem.cacheDirectory}dompetku-${todayStr()}.db`;
      await FileSystem.writeAsStringAsync(uri, toBase64(data), {
        encoding: FileSystem.EncodingType.Base64,
      });
      await Sharing.shareAsync(uri, { dialogTitle: 'Simpan cadangan DompetKu' });
    } catch (e) {
      Alert.alert('Gagal membuat cadangan', String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: 16 }}>
      <T v="caption" muted style={{ marginBottom: 8 }}>
        Data
      </T>
      <Pressable
        onPress={onBackup}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 20,
          padding: 14,
          opacity: busy ? 0.6 : 1,
        }}
      >
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}
        >
          <Ionicons name="cloud-upload-outline" size={22} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <T v="label">Cadangkan data</T>
          <T v="caption" muted>
            Simpan semua data ke file, kirim ke Drive atau WhatsApp
          </T>
        </View>
      </Pressable>
    </ScrollView>
  );
}
