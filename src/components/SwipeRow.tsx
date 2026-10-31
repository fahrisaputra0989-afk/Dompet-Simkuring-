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

export default function SwipeRow({ children, onDelete, radiusTop = 0, radiusBottom = 0 }: Props) {
  const colors = useColors();
  const x = useRef(new Animated.Value(0)).current;
  const cb = useRef(onDelete);
  cb.current = onDelete;
  const width = useRef(360);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderMove: (_, g) => {
        x.setValue(Math.min(0, g.dx));
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx < -width.current * 0.5) {
          Animated.timing(x, { toValue: -width.current, duration: 160, useNativeDriver: false }).start(() => {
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
      onLayout={(e) => {
        width.current = e.nativeEvent.layout.width;
      }}
      style={{
        borderTopLeftRadius: radiusTop,
        borderTopRightRadius: radiusTop,
        borderBottomLeftRadius: radiusBottom,
        borderBottomRightRadius: radiusBottom,
        overflow: 'hidden',
      }}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          backgroundColor: colors.expense,
          alignItems: 'flex-end',
          justifyContent: 'center',
          paddingRight: 20,
          opacity: x.interpolate({ inputRange: [-12, 0], outputRange: [1, 0], extrapolate: 'clamp' }),
        }}
      >
        <Ionicons name="trash-outline" size={22} color="#fff" />
      </Animated.View>
      <Animated.View style={{ transform: [{ translateX: x }] }} {...pan.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}
