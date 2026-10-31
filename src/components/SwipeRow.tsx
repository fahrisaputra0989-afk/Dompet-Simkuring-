import { useRef, type ReactNode } from 'react';
import { Animated, PanResponder, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../theme/useColors';

type Props = {
  children: ReactNode;
  onDelete: () => void;
  radiusTop?: number;
  radiusBottom?: number;
};

const THRESHOLD = 90;

export default function SwipeRow({ children, onDelete, radiusTop = 0, radiusBottom = 0 }: Props) {
  const colors = useColors();
  const x = useRef(new Animated.Value(0)).current;
  const cb = useRef(onDelete);
  cb.current = onDelete;

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderMove: (_, g) => {
        x.setValue(Math.min(0, g.dx));
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx < -THRESHOLD) {
          Animated.timing(x, { toValue: -500, duration: 160, useNativeDriver: false }).start(() => {
            cb.current();
            x.setValue(0);
          });
        } else {
          Animated.spring(x, { toValue: 0, useNativeDriver: false }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(x, { toValue: 0, useNativeDriver: false }).start();
      },
    })
  ).current;

  return (
    <View
      style={{
        backgroundColor: colors.expense,
        borderTopLeftRadius: radiusTop,
        borderTopRightRadius: radiusTop,
        borderBottomLeftRadius: radiusBottom,
        borderBottomRightRadius: radiusBottom,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          position: 'absolute',
          right: 20,
          top: 0,
          bottom: 0,
          justifyContent: 'center',
        }}
      >
        <Ionicons name="trash-outline" size={22} color="#fff" />
      </View>
      <Animated.View style={{ transform: [{ translateX: x }] }} {...pan.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}
