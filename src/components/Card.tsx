import { View, type ViewProps } from 'react-native';
import { useColors } from '../theme/useColors';

export default function Card({ style, ...rest }: ViewProps) {
  const colors = useColors();
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: colors.card,
          borderRadius: 22,
          padding: 18,
          marginBottom: 12,
          borderWidth: 1,
          borderColor: colors.border,
        },
        style,
      ]}
    />
  );
}
