import { useState } from 'react';
import { appAlert } from '../components/AppDialog';
import { View, Pressable, ScrollView, Alert, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../theme/useColors';
import T from '../components/T';
import Card from '../components/Card';
import PinPad from '../components/PinPad';
import { useLock, DELAYS } from '../context/Lock';
import { getPrivacy, setPrivacy } from '../utils/privacy';

type Flow = null | 'setup' | 'change' | 'disable';
type Step = 'verify' | 'new' | 'confirm';

export default function KeamananScreen() {
  const colors = useColors();
  const lock = useLock();
  const [priv, setPriv] = useState(getPrivacy());

  const [flow, setFlow] = useState<Flow>(null);
  const [step, setStep] = useState<Step>('new');
  const [first, setFirst] = useState('');
  const [err, setErr] = useState('');

  const start = (f: Exclude<Flow, null>) => {
    setFlow(f);
    setStep(f === 'setup' ? 'new' : 'verify');
    setFirst('');
    setErr('');
  };

  const onPin = async (pin: string) => {
    if (step === 'verify') {
      const r = await lock.verifyPin(pin);
      if (!r.ok) {
        setErr(r.wait > 0 ? 'Terlalu banyak percobaan. Coba lagi ' + r.wait + ' detik.' : 'PIN salah');
        return;
      }
      setErr('');
      if (flow === 'disable') {
        await lock.disable();
        setFlow(null);
        appAlert('Kunci aplikasi dimatikan');
      } else {
        setStep('new');
      }
      return;
    }
    if (step === 'new') {
      setFirst(pin);
      setErr('');
      setStep('confirm');
      return;
    }
    if (pin !== first) {
      setErr('PIN tidak sama, ulangi dari awal');
      setFirst('');
      setStep('new');
      return;
    }
    try {
      await lock.setPin(pin);
      const wasChange = flow === 'change';
      setFlow(null);
      appAlert('Berhasil', wasChange ? 'PIN berhasil diganti.' : 'Kunci aplikasi aktif.');
    } catch (e) {
      appAlert('Gagal menyimpan PIN', String(e));
    }
  };

  const onBioToggle = async (v: boolean) => {
    const ok = await lock.toggleBio(v);
    if (v && !ok) {
      appAlert(
        'Sidik jari tidak aktif',
        'Biometrik belum diatur di HP ini, atau verifikasinya dibatalkan.'
      );
    }
  };

  if (flow) {
    const title =
      step === 'verify' ? 'Masukkan PIN sekarang' : step === 'new' ? 'Buat PIN baru' : 'Ulangi PIN baru';
    const subtitle = step === 'verify' ? undefined : '6 digit angka';
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center' }}>
        <PinPad title={title} subtitle={subtitle} error={err} onComplete={onPin} onCancel={() => setFlow(null)} />
      </View>
    );
  }

  const rowStyle = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
    marginBottom: 10,
  };

  const iconBox = (name: keyof typeof Ionicons.glyphMap, color: string, bg: string) => (
    <View
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
      }}
    >
      <Ionicons name={name} size={22} color={color} />
    </View>
  );

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: 16 }}>
      <Card style={{ alignItems: 'center', paddingVertical: 24, marginBottom: 16 }}>
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 12,
          }}
        >
          <Ionicons
            name={lock.enabled ? 'lock-closed' : 'lock-open-outline'}
            size={28}
            color={colors.primary}
          />
        </View>
        <T v="title">{lock.enabled ? 'Kunci aplikasi aktif' : 'Kunci aplikasi nonaktif'}</T>
        <T v="body" muted style={{ textAlign: 'center', marginTop: 4 }}>
          {lock.enabled
            ? 'Dompet Simkuring minta PIN setiap dibuka.'
            : 'Lindungi data keuanganmu dengan PIN 6 digit.'}
        </T>
      </Card>

      {!lock.enabled ? (
        <Pressable
          onPress={() => start('setup')}
          style={{
            backgroundColor: colors.primary,
            borderRadius: 16,
            paddingVertical: 14,
            alignItems: 'center',
          }}
        >
          <T v="label" color="#fff">
            Aktifkan kunci aplikasi
          </T>
        </Pressable>
      ) : (
        <>
          <Pressable onPress={() => start('change')} style={rowStyle}>
            {iconBox('key-outline', colors.primary, colors.primarySoft)}
            <View style={{ flex: 1 }}>
              <T v="label">Ubah PIN</T>
              <T v="caption" muted>
                Ganti dengan PIN 6 digit yang baru
              </T>
            </View>
          </Pressable>

          <View style={rowStyle}>
            {iconBox('finger-print', colors.primary, colors.primarySoft)}
            <View style={{ flex: 1 }}>
              <T v="label">Buka dengan sidik jari</T>
              <T v="caption" muted>
                {lock.bioAvailable ? 'PIN tetap bisa dipakai kapan saja' : 'Belum diatur di HP ini'}
              </T>
            </View>
            <Switch
              value={lock.bioEnabled}
              onValueChange={onBioToggle}
              disabled={!lock.bioAvailable}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#fff"
            />
          </View>

          <View style={rowStyle}>
            {iconBox('eye-off', colors.primary, colors.primarySoft)}
            <View style={{ flex: 1 }}>
              <T v="label">Layar blank di recent apps</T>
              <T v="caption" muted>
                Isi app disembunyikan saat keluar. Screenshot tetap bisa
              </T>
            </View>
            <Switch
              value={priv}
              onValueChange={(v) => {
                setPriv(v);
                setPrivacy(v);
              }}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#fff"
            />
          </View>

          <T v="caption" muted style={{ marginTop: 8, marginBottom: 8 }}>
            Kunci otomatis setelah aplikasi di latar belakang
          </T>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 20 }}>
            {DELAYS.map((d) => {
              const active = lock.delayMs === d.ms;
              return (
                <Pressable
                  key={d.ms}
                  onPress={() => lock.setDelayMs(d.ms)}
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
                    {d.label}
                  </T>
                </Pressable>
              );
            })}
          </View>

          <Pressable onPress={() => start('disable')} style={rowStyle}>
            {iconBox('lock-open-outline', colors.expense, colors.card)}
            <View style={{ flex: 1 }}>
              <T v="label" color={colors.expense}>
                Matikan kunci aplikasi
              </T>
              <T v="caption" muted>
                Perlu memasukkan PIN dulu
              </T>
            </View>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}
