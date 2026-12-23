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
import { useLang } from '../i18n';

type Flow = null | 'setup' | 'change' | 'disable';
type Step = 'verify' | 'new' | 'confirm';

export default function KeamananScreen() {
  const colors = useColors();
  const lock = useLock();
  const { t } = useLang();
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
        setErr(r.wait > 0 ? t('sec.tooMany').replace('{n}', String(r.wait)) : t('sec.wrong'));
        return;
      }
      setErr('');
      if (flow === 'disable') {
        await lock.disable();
        setFlow(null);
        appAlert(t('sec.off'));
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
      setErr(t('sec.mismatch'));
      setFirst('');
      setStep('new');
      return;
    }
    try {
      await lock.setPin(pin);
      const wasChange = flow === 'change';
      setFlow(null);
      appAlert(t('sec.ok'), wasChange ? t('sec.changed') : t('sec.active'));
    } catch (e) {
      appAlert(t('sec.saveFail'), String(e));
    }
  };

  const onBioToggle = async (v: boolean) => {
    const ok = await lock.toggleBio(v);
    if (v && !ok) {
      appAlert(t('sec.bioOff'), t('sec.bioOffD'));
    }
  };

  if (flow) {
    const title =
      step === 'verify' ? t('sec.tVerify') : step === 'new' ? t('sec.tNew') : t('sec.tConfirm');
    const subtitle = step === 'verify' ? undefined : t('sec.digits');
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
        <T v="title">{lock.enabled ? t('sec.hOn') : t('sec.hOff')}</T>
        <T v="body" muted style={{ textAlign: 'center', marginTop: 4 }}>
          {lock.enabled
            ? t('sec.dOn')
            : t('sec.dOff')}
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
          <T v="label" color="#fff">{t('sec.enable')}</T>
        </Pressable>
      ) : (
        <>
          <Pressable onPress={() => start('change')} style={rowStyle}>
            {iconBox('key-outline', colors.primary, colors.primarySoft)}
            <View style={{ flex: 1 }}>
              <T v="label">{t('sec.change')}</T>
              <T v="caption" muted>{t('sec.changeD')}</T>
            </View>
          </Pressable>

          <View style={rowStyle}>
            {iconBox('finger-print', colors.primary, colors.primarySoft)}
            <View style={{ flex: 1 }}>
              <T v="label">{t('sec.bio')}</T>
              <T v="caption" muted>
                {lock.bioAvailable ? t('sec.bioOk') : t('sec.bioNo')}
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
              <T v="label">{t('sec.blank')}</T>
              <T v="caption" muted>{t('sec.blankD')}</T>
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

          <T v="caption" muted style={{ marginTop: 8, marginBottom: 8 }}>{t('sec.auto')}</T>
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
                    {t('dly.' + d.ms)}
                  </T>
                </Pressable>
              );
            })}
          </View>

          <Pressable onPress={() => start('disable')} style={rowStyle}>
            {iconBox('lock-open-outline', colors.expense, colors.card)}
            <View style={{ flex: 1 }}>
              <T v="label" color={colors.expense}>{t('sec.disable')}</T>
              <T v="caption" muted>{t('sec.disableD')}</T>
            </View>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}
