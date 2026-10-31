import { Text, type TextProps, type TextStyle } from 'react-native';
import { useColors } from '../theme/useColors';
import { font } from '../theme/fonts';

type Variant = 'display' | 'title' | 'body' | 'label' | 'caption';

const variants: Record<Variant, TextStyle> = {
  display: { fontFamily: font.extrabold, fontSize: 34, letterSpacing: -0.8 },
  title: { fontFamily: font.bold, fontSize: 18, letterSpacing: -0.2 },
  body: { fontFamily: font.medium, fontSize: 15 },
  label: { fontFamily: font.semibold, fontSize: 13 },
  caption: { fontFamily: font.medium, fontSize: 12 },
};

type Props = TextProps & { v?: Variant; muted?: boolean; color?: string };

export default function T({ v = 'body', muted, color, style, ...rest }: Props) {
  const colors = useColors();
  return (
    <Text
      {...rest}
      style={[variants[v], { color: color ?? (muted ? colors.muted : colors.text) }, style]}
    />
  );
}
