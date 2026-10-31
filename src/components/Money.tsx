import { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';
import T from './T';
import { formatRupiah } from '../utils/format';

type Props = { value: number; hidden?: boolean; color?: string; size?: number };

export default function Money({ value, hidden, color, size = 34 }: Props) {
  const anim = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const id = anim.addListener(({ value: v }) => setShown(Math.round(v)));
    Animated.timing(anim, { toValue: value, duration: 700, useNativeDriver: false }).start();
    return () => anim.removeListener(id);
  }, [value, anim]);

  return (
    <T v="display" color={color} style={{ fontSize: size }}>
      {hidden ? 'Rp ••••••' : formatRupiah(shown)}
    </T>
  );
}
