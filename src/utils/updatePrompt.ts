import Constants from 'expo-constants';
import { ToastAndroid } from 'react-native';
import { appAlert } from '../components/AppDialog';
import { checkUpdate, downloadAndInstall, UpdateInfo } from './updater';
import { translate } from '../i18n';

type Hooks = {
  onStart?: () => void;
  onProgress?: (p: number) => void;
  onDone?: () => void;
  onError?: (msg: string) => void;
};

function rapiin(notes: string): string {
  return notes
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => '• ' + l.replace(/^[•\-*]\s*/, ''))
    .join('\n');
}

export function promptUpdate(info: UpdateInfo, hooks: Hooks = {}) {
  const now = Constants.expoConfig?.version ?? '?';
  appAlert(
    translate('upd.title'),
    translate('upd.new').replace('{v}', info.versionName).replace('{now}', now) +
      (info.notes ? '\n\n' + translate('upd.whats') + '\n' + rapiin(info.notes) : '') +
      '\n\n' + translate('upd.safe'),
    [
      { text: translate('upd.later'), style: 'cancel' },
      {
        text: translate('upd.do'),
        onPress: async () => {
          hooks.onStart?.();
          try {
            await downloadAndInstall(info, (p) => hooks.onProgress?.(p));
            hooks.onDone?.();
          } catch (e) {
            hooks.onError?.(e instanceof Error ? e.message : translate('abt.unknown'));
          }
        },
      },
    ],
    { image: require('../../assets/icon.png'), align: 'left' }
  );
}

// Dipanggil otomatis saat app dibuka. Diam kalau offline/gagal.
export async function autoCheckUpdate() {
  try {
    const info = await checkUpdate();
    if (!info) return;
    promptUpdate(info, {
      onStart: () => ToastAndroid.show(translate('upd.dling'), ToastAndroid.SHORT),
      onError: (m) => appAlert(translate('upd.failT'), m),
    });
  } catch (e) { console.log('[UPDATE] gagal:', e); }
}
