import Constants from 'expo-constants';
import { ToastAndroid } from 'react-native';
import { appAlert } from '../components/AppDialog';
import { checkUpdate, downloadAndInstall, UpdateInfo } from './updater';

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
    'Ada update baru! 🚀',
    'Versi ' + info.versionName + ' udah rilis nih (kamu masih di ' + now + ').' +
      (info.notes ? '\n\n🎉 Yang baru:\n' + rapiin(info.notes) : '') +
      '\n\nData kamu aman kok, tenang aja 👌',
    [
      { text: 'Nanti', style: 'cancel' },
      {
        text: 'Perbarui',
        onPress: async () => {
          hooks.onStart?.();
          try {
            await downloadAndInstall(info, (p) => hooks.onProgress?.(p));
            hooks.onDone?.();
          } catch (e) {
            hooks.onError?.(e instanceof Error ? e.message : 'kesalahan tidak diketahui');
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
      onStart: () => ToastAndroid.show('Mengunduh pembaruan...', ToastAndroid.SHORT),
      onError: (m) => appAlert('Pembaruan gagal', m),
    });
  } catch (e) { console.log('[UPDATE] gagal:', e); }
}
