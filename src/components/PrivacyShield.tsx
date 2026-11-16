import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';
import { getPrivacy, subscribePrivacy } from '../utils/privacy';

const KEY = 'privacy';
const allow = () => ScreenCapture.allowScreenCaptureAsync(KEY).catch(() => {});
const block = () => ScreenCapture.preventScreenCaptureAsync(KEY).catch(() => {});

// Layar jadi blank di recent apps. Saat app aktif, screenshot tetap bebas.
export default function PrivacyShield() {
  const [on, setOn] = useState(getPrivacy());
  useEffect(() => subscribePrivacy(setOn), []);
  useEffect(() => {
    allow();
    if (!on) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') allow();
      else block();
    });
    return () => {
      sub.remove();
      allow();
    };
  }, [on]);
  return null;
}
