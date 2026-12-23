import { useState } from 'react';
import { appAlert } from '../components/AppDialog';
import { View, Pressable, ScrollView, Alert } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../theme/useColors';
import { useNavigation } from '@react-navigation/native';
import { useLock } from '../context/Lock';
import { ACCENTS } from '../theme/colors';
import { useAccent } from '../context/Accent';
import T from '../components/T';
import { todayStr } from '../utils/date';
import { migrateDbIfNeeded } from '../db/migrations';
import { useLang } from '../i18n';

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

function fromBase64(s: string): Uint8Array {
  const clean = s.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = B64.indexOf(clean[i]);
    const b = B64.indexOf(clean[i + 1]);
    const c = i + 2 < clean.length ? B64.indexOf(clean[i + 2]) : -1;
    const d = i + 3 < clean.length ? B64.indexOf(clean[i + 3]) : -1;
    out[o++] = (a << 2) | (b >> 4);
    if (c >= 0) out[o++] = ((b & 15) << 4) | (c >> 2);
    if (d >= 0) out[o++] = ((c & 3) << 6) | d;
  }
  return out.subarray(0, o);
}

function Row({
  icon,
  title,
  desc,
  onPress,
  busy,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  desc: string;
  onPress: () => void;
  busy: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.card,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: 20,
        padding: 14,
        marginBottom: 10,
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
        <Ionicons name={icon} size={22} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <T v="label">{title}</T>
        <T v="caption" muted>
          {desc}
        </T>
      </View>
    </Pressable>
  );
}

export default function PengaturanScreen() {
  const db = useSQLiteContext();
  const navigation = useNavigation();
  const lock = useLock();
  const colors = useColors();
  const { accent, setAccent, mode, setMode } = useAccent();
  const [busy, setBusy] = useState(false);
  const { lang, t, setLang } = useLang();

  const onBackup = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (!(await Sharing.isAvailableAsync())) {
        appAlert(t('set.shareNA'));
        return;
      }
      const data = await db.serializeAsync();
      const uri = `${FileSystem.cacheDirectory}dompet-simkuring-${todayStr()}.db`;
      await FileSystem.writeAsStringAsync(uri, toBase64(data), {
        encoding: FileSystem.EncodingType.Base64,
      });
      await Sharing.shareAsync(uri, { dialogTitle: t('set.backupDialog') });
    } catch (e) {
      appAlert(t('set.backupFail'), String(e));
    } finally {
      setBusy(false);
    }
  };

  const doRestore = async (uri: string) => {
    setBusy(true);
    const tmp = FileSystem.cacheDirectory + 'restore-tmp.db';
    const nativePath = decodeURI(tmp.replace('file://', ''));
    let attached = false;
    try {
      await FileSystem.deleteAsync(tmp, { idempotent: true });
      await FileSystem.copyAsync({ from: uri, to: tmp });

      await db.execAsync("ATTACH DATABASE '" + nativePath.replace(/'/g, "''") + "' AS bak");
      attached = true;

      const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA bak.user_version');
      const bakTables = await db.getAllAsync<{ name: string }>(
        "SELECT name FROM bak.sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      );
      if (!v || v.user_version < 1 || bakTables.length === 0) {
        throw new Error(t('set.notBackup') + ' (versi=' + (v ? v.user_version : 'null') + ', tabel=' + bakTables.length + ')');
      }
      const cur = await db.getFirstAsync<{ user_version: number }>('PRAGMA main.user_version');
      if (v.user_version > (cur?.user_version ?? 0)) {
        throw new Error(t('set.newerBackup'));
      }

      const snap = await db.serializeAsync();
      await FileSystem.writeAsStringAsync(
        FileSystem.documentDirectory + 'dompetku-sebelum-restore.db',
        toBase64(snap),
        { encoding: FileSystem.EncodingType.Base64 }
      );

      const mainTables = await db.getAllAsync<{ name: string }>(
        "SELECT name FROM main.sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      );
      const bakSet = new Set(bakTables.map((t) => t.name));

      await db.execAsync('PRAGMA foreign_keys = OFF;');
      await db.withTransactionAsync(async () => {
        for (const t of mainTables) {
          await db.execAsync('DELETE FROM main."' + t.name + '"');
          if (!bakSet.has(t.name)) continue;
          const mainCols = await db.getAllAsync<{ name: string }>('PRAGMA main.table_info("' + t.name + '")');
          const bakCols = await db.getAllAsync<{ name: string }>('PRAGMA bak.table_info("' + t.name + '")');
          const have = new Set(bakCols.map((c) => c.name));
          const cols = mainCols.map((c) => c.name).filter((n) => have.has(n)).map((n) => '"' + n + '"').join(',');
          if (cols) {
            await db.execAsync(
              'INSERT INTO main."' + t.name + '" (' + cols + ') SELECT ' + cols + ' FROM bak."' + t.name + '"'
            );
          }
        }
      });
      await db.execAsync('PRAGMA foreign_keys = ON;');
      appAlert(t('set.ok'), t('set.restoreOk'));
    } catch (e) {
      try {
        await db.execAsync('PRAGMA foreign_keys = ON;');
      } catch {}
      appAlert(t('set.restoreFail'), String(e));
    } finally {
      if (attached) {
        try {
          await db.execAsync('DETACH DATABASE bak');
        } catch {}
      }
      for (const suffix of ['', '-wal', '-shm']) {
        try {
          await FileSystem.deleteAsync(tmp + suffix, { idempotent: true });
        } catch {}
      }
      setBusy(false);
    }
  };

  const onRestore = async () => {
    if (busy) return;
    try {
      const pick = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: false,
      });
      if (pick.canceled) return;
      const uri = pick.assets[0].uri;
      appAlert(
        t('set.restoreQ'),
        t('set.restoreQD'),
        [
          { text: t('set.cancel'), style: 'cancel' },
          { text: t('set.restoreBtn'), style: 'destructive', onPress: () => doRestore(uri) },
        ]
      );
    } catch (e) {
      appAlert(t('set.pickFail'), String(e));
    }
  };

  const doReset = async () => {
    setBusy(true);
    try {
      await db.execAsync('PRAGMA foreign_keys = OFF;');
      const tables = await db.getAllAsync<{ name: string }>(
        "SELECT name FROM main.sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      );
      await db.withTransactionAsync(async () => {
        for (const t of tables) {
          if (t.name === 'categories') {
            await db.execAsync('DELETE FROM categories WHERE is_default = 0');
            await db.execAsync('UPDATE categories SET is_archived = 0');
          } else {
            await db.execAsync('DELETE FROM "' + t.name + '"');
          }
        }
      });
      await db.execAsync('PRAGMA foreign_keys = ON;');
      appAlert(t('set.ok'), t('set.resetOk'));
    } catch (e) {
      try {
        await db.execAsync('PRAGMA foreign_keys = ON;');
      } catch {}
      appAlert(t('set.resetFail'), String(e));
    } finally {
      setBusy(false);
    }
  };

  const onReset = () => {
    if (busy) return;
    appAlert(
      t('set.resetQ'),
      t('set.resetQD'),
      [
        { text: t('set.cancel'), style: 'cancel' },
        {
          text: t('set.continue'),
          style: 'destructive',
          onPress: () =>
            appAlert(t('set.sure'), t('set.sureD'), [
              { text: t('set.cancel'), style: 'cancel' },
              { text: t('set.deleteAll'), style: 'destructive', onPress: doReset },
            ]),
        },
      ]
    );
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: 16 }}>
      <T v="caption" muted style={{ marginBottom: 8 }}>
        {t('lang.title')}
      </T>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 20,
          padding: 4,
          marginBottom: 20,
        }}
      >
        {([
          ['id', 'Indonesia'],
          ['en', 'English'],
          ['zh', '中文'],
          ['hi', 'हिन्दी'],
          ['es', 'Español'],
          ['ar', 'العربية'],
          ['fr', 'Français'],
          ['jv', 'Basa Jawa'],
          ['su', 'Basa Sunda'],
        ] as const).map(([key, label]) => (
          <Pressable
            key={key}
            onPress={() => setLang(key)}
            style={{
              flexGrow: 1,
              minWidth: '30%',
              alignItems: 'center',
              paddingVertical: 10,
              borderRadius: 16,
              backgroundColor: lang === key ? colors.primary : 'transparent',
            }}
          >
            <T v="label" color={lang === key ? '#fff' : colors.muted}>{label}</T>
          </Pressable>
        ))}
      </View>
      <T v="caption" muted style={{ marginBottom: 8 }}>
        {t('set.theme')}
      </T>
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 20,
          padding: 4,
          marginBottom: 20,
        }}
      >
        {([
          ['sistem', t('set.mSystem'), 'phone-portrait-outline'],
          ['terang', t('set.mLight'), 'sunny-outline'],
          ['gelap', t('set.mDark'), 'moon-outline'],
        ] as const).map(([key, label, icon]) => {
          const active = mode === key;
          return (
            <Pressable
              key={key}
              onPress={() => setMode(key)}
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                paddingVertical: 10,
                borderRadius: 16,
                backgroundColor: active ? colors.primary : 'transparent',
              }}
            >
              <Ionicons name={icon} size={16} color={active ? '#fff' : colors.muted} />
              <T v="label" color={active ? '#fff' : colors.muted}>
                {label}
              </T>
            </Pressable>
          );
        })}
      </View>
      <T v="caption" muted style={{ marginBottom: 8 }}>
        {t('set.accent')}
      </T>
      <View
        style={{
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 20,
          paddingVertical: 12,
          marginBottom: 20,
        }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 14, gap: 12 }}
        >
          {ACCENTS.map((a) => {
            const active = a.key === accent;
            return (
              <Pressable
                key={a.key}
                onPress={() => setAccent(a.key)}
                hitSlop={6}
                style={{ alignItems: 'center', width: 48 }}
              >
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    backgroundColor: a.light.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: active ? 2.5 : 0,
                    borderColor: colors.text,
                  }}
                >
                  {active && <Ionicons name="checkmark" size={18} color="#fff" />}
                </View>
                <T v="caption" muted style={{ marginTop: 4, fontSize: 11 }} numberOfLines={1}>
                  {t('accent.' + a.key, a.label)}
                </T>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <T v="caption" muted style={{ marginBottom: 8 }}>
        {t('set.security')}
      </T>
      <Row
        icon="lock-closed-outline"
        title={t('set.lock')}
        desc={lock.enabled ? t('set.lockOn') : t('set.lockOff')}
        onPress={() => navigation.navigate('Keamanan' as never)}
        busy={false}
      />
      <View style={{ height: 10 }} />
      <T v="caption" muted style={{ marginBottom: 8 }}>
        {t('set.auto')}
      </T>
      <Row
        icon="repeat-outline"
        title={t('set.recur')}
        desc={t('set.recurD')}
        onPress={() => navigation.navigate('Berulang' as never)}
        busy={false}
      />
      <Row
        icon="notifications-outline"
        title={t('set.notif')}
        desc={t('set.notifD')}
        onPress={() => navigation.navigate('Notifikasi' as never)}
        busy={false}
      />
      <View style={{ height: 10 }} />
      <T v="caption" muted style={{ marginBottom: 8 }}>
        {t('set.data')}
      </T>
      <Row
        icon="cloud-upload-outline"
        title={t('set.backup')}
        desc={t('set.backupD')}
        onPress={onBackup}
        busy={busy}
      />
      <Row
        icon="cloud-download-outline"
        title={t('set.restore')}
        desc={t('set.restoreD')}
        onPress={onRestore}
        busy={busy}
      />
      <Row
        icon="trash-outline"
        title={t('set.reset')}
        desc={t('set.resetD')}
        onPress={onReset}
        busy={busy}
      />
      <View style={{ height: 10 }} />
      <T v="caption" muted style={{ marginBottom: 8 }}>
        {t('set.info')}
      </T>
      <Row
        icon="information-circle-outline"
        title={t('set.about')}
        desc={t('set.aboutD')}
        onPress={() => navigation.navigate('Tentang' as never)}
        busy={false}
      />
    </ScrollView>
  );
}
