import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';

const MIN_MS = 1600;

type Props = { ready: boolean; onFinish: () => void };

export default function AnimatedSplash({ ready, onFinish }: Props) {
  const pop = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const textIn = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const [minDone, setMinDone] = useState(false);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }),
      Animated.timing(textIn, { toValue: 1, duration: 500, delay: 400, useNativeDriver: true }),
    ]).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    const t = setTimeout(() => setMinDone(true), MIN_MS);
    return () => {
      loop.stop();
      clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    if (!ready || !minDone) return;
    Animated.timing(fade, { toValue: 0, duration: 350, useNativeDriver: true }).start(() => onFinish());
  }, [ready, minDone]);

  const scale = Animated.multiply(
    Animated.multiply(
      pop.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }),
      pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] })
    ),
    fade.interpolate({ inputRange: [0, 1], outputRange: [1.15, 1] })
  );

  return (
    <Animated.View style={[styles.root, { opacity: fade }]}>
      <Animated.Image source={require('../../assets/splash-icon.png')} style={[styles.logo, { transform: [{ scale }] }]} />
      <Animated.Text style={[styles.name, { opacity: textIn }]}>Dompet Simkuring</Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', zIndex: 10, elevation: 10 },
  logo: { width: 200, height: 200 },
  name: { position: 'absolute', top: '50%', marginTop: 118, fontSize: 18, fontWeight: '700', letterSpacing: 0.5, color: '#16834A' },
});
