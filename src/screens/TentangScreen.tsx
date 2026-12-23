import { View, Pressable, ScrollView, Linking, Image } from 'react-native';
import { appAlert } from '../components/AppDialog';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useColors } from '../theme/useColors';
import T from '../components/T';
import Card from '../components/Card';
import { useState } from 'react';
import { checkUpdate } from '../utils/updater';
import { promptUpdate } from '../utils/updatePrompt';
import { useLang } from '../i18n';

const EMAIL = 'hoshiumifahri@gmail.com';
const SOCIALS: { icon: keyof typeof Ionicons.glyphMap; url: string }[] = [
  { icon: 'logo-github', url: 'https://github.com/fahrisaputra0989-afk' },
  { icon: 'logo-instagram', url: 'https://www.instagram.com/mufhri_' },
  { icon: 'logo-tiktok', url: 'https://www.tiktok.com/@mufhri' },
  { icon: 'logo-youtube', url: 'https://youtube.com/@mufhri' },
  { icon: 'mail-outline', url: 'mailto:' + EMAIL },
];
const WHATS_NEW = [
  'abt.w1',
  'abt.w2',
  'abt.w3',
  'abt.w4',
];

export default function TentangScreen() {
  const colors = useColors();
  const { t } = useLang();
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const [upStatus, setUpStatus] = useState('');
  const [upBusy, setUpBusy] = useState(false);

  const onCek = async () => {
    if (upBusy) return;
    setUpBusy(true);
    setUpStatus(t('abt.chk'));
    try {
      const info = await checkUpdate();
      if (!info) {
        setUpStatus(t('abt.latest'));
        setUpBusy(false);
        return;
      }
      setUpStatus('');
      setUpBusy(false);
      promptUpdate(info, {
        onStart: () => { setUpBusy(true); setUpStatus(t('abt.dl') + ' 0%'); },
        onProgress: (p) => setUpStatus(t('abt.dl') + ' ' + Math.round(p * 100) + '%'),
        onDone: () => { setUpStatus(t('abt.install')); setUpBusy(false); },
        onError: (m) => { setUpStatus(t('abt.fail') + ' ' + m); setUpBusy(false); },
      });
    } catch (e) {
      setUpStatus(t('abt.chkFail') + ' ' + (e instanceof Error ? e.message : t('abt.unknown')));
      setUpBusy(false);
    }
  };

  const open = (url: string) => {
    Linking.openURL(url).catch(() => appAlert(t('abt.linkFail'), url));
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
        <T v="caption" muted style={{ textAlign: 'center', marginTop: 6, paddingHorizontal: 12 }}>{t('abt.desc')}</T>
        <T v="caption" muted style={{ marginTop: 8 }}>{t('abt.ver')} {version}</T>
      </View>

      <Card>
        <T v="label" style={{ marginBottom: 8 }}>{t('abt.new')} {version}</T>
        {WHATS_NEW.map((w) => (
          <View key={w} style={{ flexDirection: 'row', marginBottom: 6 }}>
            <T v="body" color={colors.primary} style={{ marginRight: 8 }}>
              •
            </T>
            <T v="body" style={{ flex: 1 }}>{t(w)}</T>
          </View>
        ))}
      </Card>

      <Card>
        <T v="label">{t('abt.upd')}</T>
        <T v="caption" muted style={{ marginTop: 2, marginBottom: 12 }}>
          {upStatus || t('abt.updD')}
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
            {upBusy ? t('abt.busy') : t('abt.check')}
          </T>
        </Pressable>
      </Card>

      <Card>
        <T v="caption" muted>{t('abt.devBy')}</T>
        <T v="label" style={{ marginTop: 4 }}>
          Mufhri
        </T>
        <T v="caption" muted>{t('abt.role')}</T>
      </Card>

      <Card>
        <T v="label">{t('abt.contact')}</T>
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
            <T v="label">{t('abt.report')}</T>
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
            <T v="label" color="#FFFFFF">{t('abt.mail')}</T>
          </Pressable>
        </View>
      </Card>

      <T v="caption" muted style={{ textAlign: 'center', marginTop: 8, marginBottom: 10 }}>{t('abt.follow')}</T>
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

      <T v="caption" muted style={{ textAlign: 'center', marginTop: 24 }}>©2026 MuFahri (Muhammad Fahri). {t('abt.rights')}</T>
    </ScrollView>
  );
}
