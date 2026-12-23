import { useState, type ReactNode } from 'react';
import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../theme/useColors';
import T from './T';
import { useLang } from '../i18n';

export const PIN_LENGTH = 6;

type Props = {
  title: string;
  subtitle?: string;
  error?: string;
  onComplete: (pin: string) => void;
  onBio?: () => void;
  onCancel?: () => void;
};

export default function PinPad({ title, subtitle, error, onComplete, onBio, onCancel }: Props) {
  const colors = useColors();
  const { t } = useLang();
  const [value, setValue] = useState('');

  const press = (d: string) => {
    if (value.length >= PIN_LENGTH) return;
    const next = value + d;
    setValue(next);
    if (next.length === PIN_LENGTH) {
      setTimeout(() => {
        setValue('');
        onComplete(next);
      }, 120);
    }
  };

  const back = () => {
    if (value.length >= PIN_LENGTH) return;
    setValue((v) => v.slice(0, -1));
  };

  const key = (k: string, content: ReactNode, onPress: () => void) => (
    <Pressable
      key={k}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 72,
        height: 72,
        borderRadius: 36,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? colors.primarySoft : colors.card,
        borderWidth: 1,
        borderColor: colors.border,
      })}
    >
      {content}
    </Pressable>
  );

  const digit = (d: string) =>
    key(
      d,
      <T v="title" style={{ fontSize: 24 }}>
        {d}
      </T>,
      () => press(d)
    );

  const rows = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
  ];

  return (
    <View style={{ alignItems: 'center', paddingHorizontal: 24 }}>
      <T v="title" style={{ fontSize: 20, textAlign: 'center' }}>
        {title}
      </T>
      <T v="body" muted style={{ textAlign: 'center', marginTop: 4, minHeight: 22 }}>
        {subtitle ?? ' '}
      </T>

      <View style={{ flexDirection: 'row', gap: 14, marginTop: 22, marginBottom: 10 }}>
        {Array.from({ length: PIN_LENGTH }).map((_, i) => (
          <View
            key={i}
            style={{
              width: 14,
              height: 14,
              borderRadius: 7,
              borderWidth: 1.5,
              borderColor: i < value.length ? colors.primary : colors.border,
              backgroundColor: i < value.length ? colors.primary : 'transparent',
            }}
          />
        ))}
      </View>

      <T v="caption" color={colors.expense} style={{ minHeight: 20, textAlign: 'center', marginBottom: 14 }}>
        {error ? error : ' '}
      </T>

      {rows.map((r) => (
        <View key={r[0]} style={{ flexDirection: 'row', gap: 18, marginBottom: 18 }}>
          {r.map((d) => digit(d))}
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 18 }}>
        {onBio ? (
          key('bio', <Ionicons name="finger-print" size={28} color={colors.primary} />, onBio)
        ) : (
          <View style={{ width: 72, height: 72 }} />
        )}
        {digit('0')}
        {key('back', <Ionicons name="backspace-outline" size={26} color={colors.text} />, back)}
      </View>

      {onCancel && (
        <Pressable onPress={onCancel} hitSlop={12} style={{ marginTop: 24 }}>
          <T v="label" muted>{t('pin.cancel')}</T>
        </Pressable>
      )}
    </View>
  );
}
