import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import { getContentUriAsync } from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';

const REPO = 'fahrisaputra0989-afk/Dompet-Simkuring-releases';
const OLD_REPO = 'fahrisaputra0989-afk/MyWallet-releases';
const VERSION_URL = 'https://raw.githubusercontent.com/' + REPO + '/main/version.json';
const APK_PREFIXES = [REPO, OLD_REPO].map((r) => 'https://github.com/' + r + '/releases/download/');

export type UpdateInfo = {
  versionCode: number;
  versionName: string;
  apkUrl: string;
  sha256: string;
  notes: string;
};

export function currentVersionCode(): number {
  return Constants.expoConfig?.android?.versionCode ?? 0;
}

// Mengembalikan info update, atau null kalau sudah versi terbaru.
export async function checkUpdate(): Promise<UpdateInfo | null> {
  const res = await fetch(VERSION_URL + '?t=' + Date.now());
  if (!res.ok) throw new Error('Server rilis tidak merespons (' + res.status + ')');
  const j = await res.json();
  const code = Number(j.versionCode);
  if (!Number.isFinite(code) || typeof j.apkUrl !== 'string' || typeof j.sha256 !== 'string') {
    throw new Error('Data versi tidak valid');
  }
  if (code <= currentVersionCode()) return null;
  if (!APK_PREFIXES.some((x) => j.apkUrl.startsWith(x))) throw new Error('Alamat unduhan tidak dipercaya');
  return {
    versionCode: code,
    versionName: String(j.versionName ?? code),
    apkUrl: j.apkUrl,
    sha256: j.sha256,
    notes: String(j.notes_id ?? j.notes ?? ''),
  };
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// onProgress menerima angka 0..1. Melempar Error kalau gagal.
export async function downloadAndInstall(info: UpdateInfo, onProgress: (p: number) => void): Promise<void> {
  const dest = new File(Paths.cache, 'MyWallet-update.apk');
  if (dest.exists) dest.delete();

  const task = File.createDownloadTask(info.apkUrl, dest, {
    onProgress: ({ bytesWritten, totalBytes }) => {
      if (totalBytes > 0) onProgress(bytesWritten / totalBytes);
    },
  });
  const file = await task.downloadAsync();
  if (!file) throw new Error('Unduhan dibatalkan');

  const hash = toHex(await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, await file.arrayBuffer()));
  if (hash !== info.sha256.toLowerCase()) {
    file.delete();
    throw new Error('Checksum tidak cocok, file dibuang demi keamanan');
  }

  const uri = await getContentUriAsync(file.uri);
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: uri,
    flags: 268435457, // GRANT_READ_URI_PERMISSION | NEW_TASK
    type: 'application/vnd.android.package-archive',
  });
}
