import { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { lightColors, darkColors, ACCENTS } from './colors';
import { useAccent } from '../context/Accent';

export function useColors() {
  const scheme = useColorScheme();
  const { accent } = useAccent();
  return useMemo(() => {
    const base = scheme === 'dark' ? darkColors : lightColors;
    const a = ACCENTS.find((x) => x.key === accent) ?? ACCENTS[0];
    return { ...base, ...(scheme === 'dark' ? a.dark : a.light) };
  }, [scheme, accent]);
}
