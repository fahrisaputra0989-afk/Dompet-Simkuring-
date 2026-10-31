import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const PALETTE = [
  '#E8743B',
  '#2E86AB',
  '#8E5BD0',
  '#D9483B',
  '#D98A1F',
  '#16834A',
  '#C2549A',
  '#4A7BD0',
  '#2BA39B',
];

export function categoryColor(seed: string | number | null | undefined): string {
  const s = String(seed ?? '');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

type Props = {
  icon?: string | null;
  seed?: string | number | null;
  transfer?: boolean;
  size?: number;
};

export function CategoryIcon({ icon, seed, transfer, size = 42 }: Props) {
  const glyphs = (Ionicons as any).glyphMap || {};
  const valid = icon && glyphs[icon] ? icon : 'pricetag-outline';
  const name = transfer ? 'swap-horizontal' : valid;
  const tint = transfer ? '#6B746E' : categoryColor(seed);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: tint + '1F',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={name as any} size={Math.round(size * 0.48)} color={tint} />
    </View>
  );
}
