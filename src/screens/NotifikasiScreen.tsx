import { useState } from 'react';
import { View, Pressable, ScrollView, Alert, Switch } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../theme/useColors';
import T from '../components/T';
import {
  getNotifSettings,
  setNotifFlag,
  setDailyHour,
  requestNotifPermission,
  syncNotifications,
  checkBudgetAlerts,
  sendTestNotification,
  type NotifFlag,
} from '../utils/notify';

const HOURS = [
  { h: 8, label: 'Pagi 08.00' },
  { h: 12, label: 'Siang 12.00' },
  { h: 20, label: 'Malam 20.00' },
];

export default function NotifikasiScreen() {
  const db = useSQLiteContext();
  const colors = useColors();
  const [s, setS] = useState(getNotifSettings);

  const toggle = async (k: NotifFlag, v: boolean) => {
    try {
      if (k === 'on' && v) {
        const ok = await requestNotifPermission();
        if (!ok) {
          Alert.alert(
            'Izin notifikasi ditolak',
            'Aktifkan izin notifikasi untuk aplikasi ini di Setelan HP, lalu coba lagi.'
          );
          return;
        }
      }
      setNotifFlag(k, v);
      // anggaran yang sudah terlanjur jebol tidak ikut dikirim, hanya yang baru
      if (v && (k === 'on' || k === 'budget')) await checkBudgetAlerts(db, new Date(), true);
      setS(getNotifSettings());
      await syncNotifications(db, true);
    } catch (e) {
      Alert.alert('Gagal mengubah pengaturan', String(e));
    }
  };

  const onHour = async (h: number) => {
    setDailyHour(h);
    setS(getNotifSettings());
    try {
      await syncNotifications(db, true);
    } catch {}
  };

  const onTest = async () => {
    try {
      const ok = await requestNotifPermission();
      if (!ok) {
        Alert.alert('Izin notifikasi ditolak', 'Aktifkan izin notifikasi di Setelan HP dulu.');
        return;
      }
      await sendTestNotification();
      Alert.alert(
        'Notifikasi uji dikirim',
        'Harusnya muncul sekitar 3 detik lagi. Kalau tidak muncul, cek izin notifikasi dan pengaturan hemat baterai di HP.'
      );
    } catch (e) {
      Alert.alert('Gagal mengirim notifikasi uji', String(e));
    }
  };

  const row = (
    icon: keyof typeof Ionicons.glyphMap,
    title: string,
    desc: string,
    k: NotifFlag
  ) => (
    <View
      key={k}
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
        <Ionicons name={icon} size={22} color={colors.primary} />
      </View>
      <View style={{ flex: 1, paddingRight: 8 }}>
        <T v="label">{title}</T>
        <T v="caption" muted>
          {desc}
        </T>
      </View>
      <Switch
        value={s[k]}
        onValueChange={(v) => toggle(k, v)}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor="#fff"
      />
    </View>
  );

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {row('notifications-outline', 'Aktifkan notifikasi', 'Pengingat dan peringatan dari MyWallet', 'on')}

      {s.on && (
        <>
          <T v="caption" muted style={{ marginTop: 10, marginBottom: 8 }}>
            Jenis notifikasi
          </T>
          {row('repeat-outline', 'Transaksi berulang', 'Pengingat H-1 dan hari-H jam 08.00', 'due')}
          {row('pie-chart-outline', 'Anggaran', 'Saat pemakaian mencapai 80% dan melewati batas', 'budget')}
          {row('flag-outline', 'Target tabungan', 'Pengingat 7 hari dan 1 hari sebelum tanggal target', 'goal')}
          {row('alarm-outline', 'Pengingat harian', 'Ingatkan untuk mencatat transaksi', 'daily')}

          {s.daily && (
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              {HOURS.map((o) => {
                const active = s.dailyHour === o.h;
                return (
                  <Pressable
                    key={o.h}
                    onPress={() => onHour(o.h)}
                    style={{
                      paddingVertical: 8,
                      paddingHorizontal: 14,
                      borderRadius: 16,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.primarySoft : colors.card,
                    }}
                  >
                    <T v="label" color={active ? colors.primary : colors.muted}>
                      {o.label}
                    </T>
                  </Pressable>
                );
              })}
            </View>
          )}

          <Pressable
            onPress={onTest}
            style={{
              marginTop: 10,
              alignItems: 'center',
              paddingVertical: 12,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.primary,
            }}
          >
            <T v="label" color={colors.primary}>
              Kirim notifikasi uji
            </T>
          </Pressable>
        </>
      )}

      <T v="caption" muted style={{ marginTop: 18, textAlign: 'center' }}>
        Transaksi berulang tetap dicatat otomatis saat MyWallet dibuka. Notifikasi hanya pengingat.
      </T>
    </ScrollView>
  );
}
