import { useCallback, useState } from 'react';
import { appAlert } from '../components/AppDialog';
import { View, TextInput, Pressable, ScrollView, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useColors } from '../theme/useColors';
import T from '../components/T';
import { formatRupiah, parseRupiah } from '../utils/format';
import {
  getWallets,
  addWallet,
  archiveWallet,
  unarchiveWallet,
  getArchivedWallets,
  type Wallet,
  type WalletType,
} from '../db/walletRepo';

const TYPES: { key: WalletType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'cash', label: 'Tunai', icon: 'cash-outline' },
  { key: 'bank', label: 'Bank', icon: 'business-outline' },
  { key: 'ewallet', label: 'E-Wallet', icon: 'phone-portrait-outline' },
];

export default function DompetScreen() {
  const db = useSQLiteContext();
  const colors = useColors();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [archived, setArchived] = useState<Wallet[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<WalletType>('cash');
  const [balance, setBalance] = useState('');

  const load = useCallback(async () => {
    setWallets(await getWallets(db));
    setArchived(await getArchivedWallets(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onAdd = async () => {
    if (!name.trim()) {
      appAlert('Nama dompet wajib diisi');
      return;
    }
    await addWallet(db, name, type, parseRupiah(balance));
    setName('');
    setBalance('');
    setType('cash');
    setShowForm(false);
    load();
  };

  const onArchive = (w: Wallet) => {
    appAlert('Arsipkan dompet?', `"${w.name}" disembunyikan, riwayatnya tetap aman.`, [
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
  const input = {
    color: colors.text,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    >
      <LinearGradient
        colors={[colors.primary, colors.primaryDeep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: 24, padding: 20, marginBottom: 16 }}
      >
        <T v="label" color="#fff" style={{ opacity: 0.85 }}>
          Total saldo
        </T>
        <T v="display" color="#fff" style={{ marginTop: 4 }}>
          {formatRupiah(total)}
        </T>
        <T v="caption" color="#fff" style={{ opacity: 0.8, marginTop: 6 }}>
          {wallets.length} dompet aktif
        </T>
      </LinearGradient>

      {wallets.map((w) => {
        const t = TYPES.find((x) => x.key === w.type);
        return (
          <View
            key={w.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: 20,
              padding: 14,
              marginBottom: 10,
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
              <Ionicons name={t?.icon ?? 'wallet-outline'} size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <T v="label" numberOfLines={1}>
                {w.name}
              </T>
              <T v="caption" muted>
                {t?.label}
              </T>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <T v="title" color={w.balance < 0 ? colors.expense : colors.text}>
                {formatRupiah(w.balance)}
              </T>
              <Pressable onPress={() => onArchive(w)} hitSlop={10} style={{ marginTop: 6 }}>
                <Ionicons name="archive-outline" size={18} color={colors.muted} />
              </Pressable>
            </View>
          </View>
        );
      })}

      {!showForm ? (
        <Pressable
          onPress={() => setShowForm(true)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: colors.primary,
            borderRadius: 20,
            padding: 14,
            marginTop: 4,
          }}
        >
          <Ionicons name="add" size={20} color={colors.primary} />
          <T v="label" color={colors.primary} style={{ marginLeft: 6 }}>
            Tambah dompet
          </T>
        </Pressable>
      ) : (
        <View
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: 20,
            padding: 16,
            marginTop: 4,
          }}
        >
          <T v="title" style={{ marginBottom: 10 }}>
            Tambah dompet
          </T>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Nama dompet"
            placeholderTextColor={colors.muted}
            style={input}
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
                <T v="label" color={type === t.key ? '#fff' : colors.text}>
                  {t.label}
                </T>
              </Pressable>
            ))}
          </View>
          <TextInput
            value={balance}
            onChangeText={setBalance}
            placeholder="Saldo awal (Rp)"
            placeholderTextColor={colors.muted}
            keyboardType="numeric"
            style={input}
          />
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
            <Pressable
              onPress={() => setShowForm(false)}
              style={{ flex: 1, borderRadius: 12, padding: 12, backgroundColor: colors.primarySoft }}
            >
              <T v="label" style={{ textAlign: 'center' }}>
                Batal
              </T>
            </Pressable>
            <Pressable
              onPress={onAdd}
              style={{ flex: 1, borderRadius: 12, padding: 12, backgroundColor: colors.primary }}
            >
              <T v="label" color="#fff" style={{ textAlign: 'center' }}>
                Simpan
              </T>
            </Pressable>
          </View>
        </View>
      )}

      <View style={{ marginTop: 20 }}>
        <Pressable
          onPress={() => setShowArchived((v) => !v)}
          style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}
        >
          <Ionicons name={showArchived ? 'chevron-down' : 'chevron-forward'} size={16} color={colors.muted} />
          <T v="label" muted style={{ marginLeft: 6 }}>
            Dompet diarsipkan ({archived.length})
          </T>
        </Pressable>
        {showArchived && archived.length === 0 && (
          <T v="caption" muted style={{ marginTop: 4 }}>
            Belum ada dompet yang diarsipkan.
          </T>
        )}
        {showArchived &&
          archived.map((w) => (
            <View
              key={w.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: 16,
                padding: 12,
                marginTop: 8,
              }}
            >
              <View style={{ flex: 1 }}>
                <T v="label" numberOfLines={1}>
                  {w.name}
                </T>
                <T v="caption" muted>
                  {formatRupiah(w.balance)}
                </T>
              </View>
              <Pressable
                onPress={async () => {
                  await unarchiveWallet(db, w.id);
                  load();
                }}
                style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.primarySoft }}
              >
                <T v="label" color={colors.primary}>
                  Pulihkan
                </T>
              </Pressable>
            </View>
          ))}
      </View>
    </ScrollView>
  );
}
