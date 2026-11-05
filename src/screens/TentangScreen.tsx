import { View, Pressable, ScrollView, Linking, Image } from 'react-native';
import { appAlert } from '../components/AppDialog';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useColors } from '../theme/useColors';
import T from '../components/T';
import Card from '../components/Card';
import { useState } from 'react';
import { checkUpdate, downloadAndInstall } from '../utils/updater';

const EMAIL = 'hoshiumifahri@gmail.com';
const SOCIALS: { icon: keyof typeof Ionicons.glyphMap; url: string }[] = [
  { icon: 'logo-github', url: 'https://github.com/fahrisaputra0989-afk' },
  { icon: 'logo-instagram', url: 'https://www.instagram.com/mufhri_' },
  { icon: 'logo-tiktok', url: 'https://www.tiktok.com/@mufhri' },
  { icon: 'logo-youtube', url: 'https://youtube.com/@mufhri' },
  { icon: 'mail-outline', url: 'mailto:' + EMAIL },
];
const WHATS_NEW = [
  'Catat pemasukan, pengeluaran, dan transfer antar dompet',
  'Anggaran, target tabungan, dan transaksi berulang',
  'Analisis dengan grafik, perbandingan periode, dan insight',
  'Pasar: kurs, saham IDX, dan kripto dengan cache offline',
  'Kunci aplikasi, notifikasi, serta cadangkan dan pulihkan data',
  'Pembaruan langsung dari dalam aplikasi',
];

export default function TentangScreen() {
  const colors = useColors();
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const [upStatus, setUpStatus] = useState('');
  const [upBusy, setUpBusy] = useState(false);

  const onCek = async () => {
    if (upBusy) return;
    setUpBusy(true);
    setUpStatus('Memeriksa pembaruan...');
    try {
      const info = await checkUpdate();
      if (!info) {
        setUpStatus('Kamu sudah memakai versi terbaru.');
        setUpBusy(false);
        return;
      }
      setUpStatus('');
      setUpBusy(false);
      appAlert(
        'Versi ' + info.versionName + ' tersedia',
        (info.notes ? info.notes + '\n\n' : '') + 'Unduh dan pasang sekarang? Datamu tetap aman.',
        [
          { text: 'Nanti', style: 'cancel' },
          {
            text: 'Perbarui',
            onPress: async () => {
              setUpBusy(true);
              setUpStatus('Mengunduh 0%');
              try {
                await downloadAndInstall(info, (p) => setUpStatus('Mengunduh ' + Math.round(p * 100) + '%'));
                setUpStatus('Ikuti layar pemasangan Android.');
              } catch (e) {
                setUpStatus('Gagal: ' + (e instanceof Error ? e.message : 'kesalahan tidak diketahui'));
              }
              setUpBusy(false);
            },
          },
        ]
      );
    } catch (e) {
      setUpStatus('Gagal memeriksa: ' + (e instanceof Error ? e.message : 'kesalahan tidak diketahui'));
      setUpBusy(false);
    }
  };

  const open = (url: string) => {
    Linking.openURL(url).catch(() => appAlert('Gagal membuka tautan', url));
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
    >
      <View style={{ alignItems: 'center', marginTop: 8, marginBottom: 20 }}>
        <View
          style={{
            width: 84,
            height: 84,
            borderRadius: 26,
            overflow: 'hidden',
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 12,
          }}
        >
          <Image source={require('../../assets/icon.png')} style={{ width: '100%', height: '100%' }} />
        </View>
        <T v="title">Dompet Simkuring</T>
        <T v="caption" muted style={{ textAlign: 'center', marginTop: 6, paddingHorizontal: 12 }}>
          Aplikasi ini dibuat untuk memudahkan pencatatan transaksi keuangan pribadi maupun kelompok supaya lebih terencana dan tercatat dengan baik.
        </T>
        <T v="caption" muted style={{ marginTop: 8 }}>
          Versi {version}
        </T>
      </View>

      <Card>
        <T v="label" style={{ marginBottom: 8 }}>
          Yang baru di versi {version}
        </T>
        {WHATS_NEW.map((w) => (
          <View key={w} style={{ flexDirection: 'row', marginBottom: 6 }}>
            <T v="body" color={colors.primary} style={{ marginRight: 8 }}>
              •
            </T>
            <T v="body" style={{ flex: 1 }}>
              {w}
            </T>
          </View>
        ))}
      </Card>

      <Card>
        <T v="label">Pembaruan</T>
        <T v="caption" muted style={{ marginTop: 2, marginBottom: 12 }}>
          {upStatus || 'Cek apakah ada versi Dompet Simkuring yang lebih baru.'}
        </T>
        <Pressable
          onPress={onCek}
          disabled={upBusy}
          style={{
            paddingVertical: 12,
            borderRadius: 14,
            backgroundColor: colors.primary,
            alignItems: 'center',
            opacity: upBusy ? 0.6 : 1,
          }}
        >
          <T v="label" color="#FFFFFF">
            {upBusy ? 'Sedang diproses...' : 'Cek pembaruan'}
          </T>
        </Pressable>
      </Card>

      <Card>
        <T v="caption" muted>
          Dikembangkan oleh
        </T>
        <T v="label" style={{ marginTop: 4 }}>
          Mufhri
        </T>
        <T v="caption" muted>
          Beginner Developer
        </T>
      </Card>

      <Card>
        <T v="label">Kontak developer</T>
        <T v="caption" muted style={{ marginTop: 2, marginBottom: 12 }}>
          {EMAIL}
        </T>
        <View style={{ flexDirection: 'row' }}>
          <Pressable
            onPress={() =>
              open('mailto:' + EMAIL + '?subject=' + encodeURIComponent('Laporan masalah Dompet Simkuring v' + version))
            }
            style={{
              flex: 1,
              paddingVertical: 12,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              marginRight: 8,
            }}
          >
            <T v="label">Laporkan masalah</T>
          </Pressable>
          <Pressable
            onPress={() => open('mailto:' + EMAIL)}
            style={{
              flex: 1,
              paddingVertical: 12,
              borderRadius: 14,
              backgroundColor: colors.primary,
              alignItems: 'center',
            }}
          >
            <T v="label" color="#FFFFFF">
              Kirim email
            </T>
          </Pressable>
        </View>
      </Card>

      <T v="caption" muted style={{ textAlign: 'center', marginTop: 8, marginBottom: 10 }}>
        Ikuti saya
      </T>
      <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
        {SOCIALS.map((s) => (
          <Pressable
            key={s.icon}
            onPress={() => open(s.url)}
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: colors.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
              marginHorizontal: 6,
            }}
          >
            <Ionicons name={s.icon} size={22} color={colors.primary} />
          </Pressable>
        ))}
      </View>

      <T v="caption" muted style={{ textAlign: 'center', marginTop: 24 }}>
        ©2026 MuFahri (Muhammad Fahri). Hak Cipta Dilindungi
      </T>
    </ScrollView>
  );
}
