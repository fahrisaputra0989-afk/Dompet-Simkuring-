import { useEffect, useRef } from 'react';
import { Animated, Pressable } from 'react-native';
import { useColors } from '../theme/useColors';
import T from './T';

type Props = {
  message: string | null;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
  bottom?: number;
};

export default function Snackbar({ message, actionLabel, onAction, onDismiss, bottom = 100 }: Props) {
  const colors = useColors();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!message) return;
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 180, useNativeDriver: false }).start();
    const t = setTimeout(onDismiss, 4500);
    return () => clearTimeout(t);
  }, [message]);

  if (!message) return null;
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom,
        zIndex: 10,
        elevation: 10,
        opacity: anim,
        backgroundColor: colors.text,
        borderRadius: 14,
        paddingVertical: 12,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <T v="label" color={colors.background} style={{ flex: 1 }}>
        {message}
      </T>
      {actionLabel && onAction ? (
        <Pressable
          onPressIn={() => {
            onAction();
            onDismiss();
          }}
          hitSlop={{ top: 16, bottom: 16, left: 24, right: 24 }}
        >
          <T v="label" color={colors.primary}>
            {actionLabel}
          </T>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}
