import { useState } from 'react';
import { View, Pressable } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useColors } from '../theme/useColors';
import T from '../components/T';

function calc(src: string): number {
  const s = src.replace(/×/g, '*').replace(/÷/g, '/');
  let i = 0;
  const num = (): number => {
    const m = /^(\d+(\.\d*)?|\.\d+)/.exec(s.slice(i));
    if (!m) throw new Error('x');
    i += m[0].length;
    return parseFloat(m[0]);
  };
  const pct = (): number => {
    let v = num();
    while (s[i] === '%') { i++; v /= 100; }
    return v;
  };
  const unary = (): number => (s[i] === '-' ? (i++, -unary()) : pct());
  const term = (): number => {
    let v = unary();
    while (s[i] === '*' || s[i] === '/') {
      const o = s[i++];
      const r = unary();
      v = o === '*' ? v * r : v / r;
    }
    return v;
  };
  const expr = (): number => {
    let v = term();
    while (s[i] === '+' || s[i] === '-') {
      const o = s[i++];
      const r = term();
      v = o === '+' ? v + r : v - r;
    }
    return v;
  };
  const v = expr();
  if (i !== s.length || !isFinite(v)) throw new Error('x');
  return v;
}

const KEYS = [
  ['AC', '⌫', '%', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '-'],
  ['1', '2', '3', '+'],
  ['0', '.', '='],
];
const OPS = ['+', '-', '×', '÷'];

export default function KalkulatorScreen() {
  const colors = useColors();
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState('');

  const press = (k: string) => {
    Haptics.selectionAsync();
    if (k === 'AC') { setExpr(''); setResult(''); return; }
    if (k === '⌫') { setExpr((e) => e.slice(0, -1)); setResult(''); return; }
    if (k === '=') {
      try {
        const r = String(Number(calc(expr).toFixed(8)));
        setResult(r);
        setExpr(r);
      } catch {
        setResult('Error');
      }
      return;
    }
    setResult('');
    setExpr((e) => {
      const last = e.slice(-1);
      if (OPS.includes(k) && OPS.includes(last)) return e.slice(0, -1) + k;
      if (OPS.includes(k) && e === '' && k !== '-') return e;
      return e + k;
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, padding: 16 }}>
      <View
        style={{
          flex: 1,
          justifyContent: 'flex-end',
          alignItems: 'flex-end',
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 20,
          padding: 16,
          marginBottom: 12,
        }}
      >
        <T v="caption" muted>{result === 'Error' ? 'Error' : ' '}</T>
        <T v="title" style={{ fontSize: 40 }} numberOfLines={1} adjustsFontSizeToFit>
          {expr || '0'}
        </T>
      </View>
      {KEYS.map((row, ri) => (
        <View key={ri} style={{ flexDirection: 'row', marginBottom: 8 }}>
          {row.map((k) => {
            const isOp = OPS.includes(k) || k === '=';
            return (
              <Pressable
                key={k}
                onPress={() => press(k)}
                style={{
                  flex: k === '=' ? 2 : 1,
                  marginHorizontal: 4,
                  height: 62,
                  borderRadius: 18,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: isOp ? colors.primary : colors.card,
                  borderColor: colors.border,
                  borderWidth: isOp ? 0 : 1,
                }}
              >
                <T v="label" color={isOp ? '#fff' : colors.text} style={{ fontSize: 22 }}>{k}</T>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
