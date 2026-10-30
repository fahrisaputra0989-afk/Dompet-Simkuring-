import { useCallback, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { useColors } from '../theme/useColors';
import { formatRupiah, parseRupiah } from '../utils/format';
import {
  getWallets,
  addWallet,
  archiveWallet,
  type Wallet,
  type WalletType,
} from '../db/walletRepo';

const TYPES: { key: WalletType; label: string }[] = [
  { key: 'cash', label: 'Tunai' },
  { key: 'bank', label: 'Bank' },
  { key: 'ewallet', label: 'E-Wallet' },
];

export default function DompetScreen() {
  const db = useSQLiteContext();
  const colors = useColors();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [name, setName] = useState('');
  const [type, setType] = useState<WalletType>('cash');
  const [balance, setBalance] = useState('');

  const load = useCallback(async () => {
    setWallets(await getWallets(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onAdd = async () => {
    if (!name.trim()) {
      Alert.alert('Nama dompet wajib diisi');
      return;
    }
    await addWallet(db, name, type, parseRupiah(balance));
    setName('');
    setBalance('');
    load();
  };

  const onArchive = (w: Wallet) => {
    Alert.alert('Arsipkan dompet?', `"${w.name}" disembunyikan, riwayatnya tetap aman.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Arsipkan',
        style: 'destructive',
        onPress: async () => {
          await archiveWallet(db, w.id);
          load();
        },
      },
    ]);
  };

  const total = wallets.reduce((sum, w) => sum + w.balance, 0);
  const card = {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[card, { backgroundColor: colors.primary }]}>
        <Text style={{ color: '#fff', opacity: 0.85 }}>Total saldo</Text>
        <Text style={{ color: '#fff', fontSize: 26, fontWeight: '700', marginTop: 4 }}>
          {formatRupiah(total)}
        </Text>
      </View>

      {wallets.map((w) => (
        <View key={w.id} style={card}>
          <Text style={{ color: colors.muted, fontSize: 12 }}>
            {TYPES.find((t) => t.key === w.type)?.label}
          </Text>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '600' }}>{w.name}</Text>
          <Text style={{ color: colors.primary, fontSize: 16, marginTop: 4 }}>
            {formatRupiah(w.balance)}
          </Text>
          <Pressable onPress={() => onArchive(w)} style={{ marginTop: 8 }}>
            <Text style={{ color: colors.muted }}>Arsipkan</Text>
          </Pressable>
        </View>
      ))}

      <View style={card}>
        <Text style={{ color: colors.text, fontWeight: '600', marginBottom: 8 }}>
          Tambah dompet
        </Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Nama dompet"
          placeholderTextColor={colors.muted}
          style={{
            color: colors.text,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: 12,
            padding: 10,
            marginBottom: 8,
          }}
        />
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
          {TYPES.map((t) => (
            <Pressable
              key={t.key}
              onPress={() => setType(t.key)}
              style={{
                paddingVertical: 8,
                paddingHorizontal: 14,
                borderRadius: 12,
                backgroundColor: type === t.key ? colors.primary : colors.primarySoft,
              }}
            >
              <Text style={{ color: type === t.key ? '#fff' : colors.text }}>{t.label}</Text>
            </Pressable>
          ))}
        </View>
        <TextInput
          value={balance}
          onChangeText={setBalance}
          placeholder="Saldo awal (Rp)"
          placeholderTextColor={colors.muted}
          keyboardType="numeric"
          style={{
            color: colors.text,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: 12,
            padding: 10,
            marginBottom: 12,
          }}
        />
        <Pressable
          onPress={onAdd}
          style={{ backgroundColor: colors.primary, borderRadius: 12, padding: 12 }}
        >
          <Text style={{ color: '#fff', textAlign: 'center', fontWeight: '600' }}>Simpan</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
