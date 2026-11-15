import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Easing, Image, ImageSourcePropType, Modal, Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '../theme/useColors';
import { font } from '../theme/fonts';
import T from './T';

export type DialogButton = {
  text?: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
};
type Opts = { cancelable?: boolean; onDismiss?: () => void; image?: ImageSourcePropType; align?: 'left' | 'center' };
type Req = { title: string; message?: string; buttons: DialogButton[]; cancelable: boolean; image?: ImageSourcePropType; align?: 'left' | 'center' };
type Active = Req & { id: number };

let show: ((r: Req) => void) | null = null;

// Pengganti Alert.alert: tanda tangan sama, tampilan mengikuti tema.
export function appAlert(title: string, message?: string, buttons?: DialogButton[], options?: Opts) {
  if (!show) {
    Alert.alert(title, message, buttons);
    return;
  }
  const list = buttons && buttons.length ? buttons : [{ text: 'OK' }];
  show({ title, message, buttons: list, cancelable: options?.cancelable === true, image: options?.image, align: options?.align });
}

function DialogCard({ req, onDone }: { req: Active; onDone: (b?: DialogButton) => void }) {
  const colors = useColors();
  const enter = useRef(new Animated.Value(0)).current;
  const busy = useRef(false);
  const destructive = req.buttons.some((b) => b.style === 'destructive');
  const cancelBtn = req.buttons.find((b) => b.style === 'cancel');
  const ordered = [...req.buttons.filter((b) => b.style === 'cancel'), ...req.buttons.filter((b) => b.style !== 'cancel')];
  const accent = destructive ? colors.expense : colors.primary;
  const icon = destructive ? 'warning' : cancelBtn ? 'help-circle' : 'information-circle';
  const column = ordered.length > 2;

  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 240, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start();
    if (destructive) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  }, []);

  const pick = (b?: DialogButton) => {
    if (busy.current) return;
    busy.current = true;
    Animated.timing(enter, { toValue: 0, duration: 140, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => onDone(b));
  };
  const dismiss = () => {
    if (cancelBtn) pick(cancelBtn);
    else if (req.cancelable) pick();
  };

  const op = enter.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const scale = enter.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] });
  const lift = enter.interpolate({ inputRange: [0, 1], outputRange: [18, 0] });

  return (
    <Modal transparent animationType="none" statusBarTranslucent onRequestClose={dismiss}>
      <View style={{ flex: 1, justifyContent: 'center', padding: 28 }}>
        <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', opacity: op }}>
          <Pressable style={{ flex: 1 }} onPress={dismiss} />
        </Animated.View>
        <Animated.View
          style={{
            backgroundColor: colors.card,
            borderRadius: 26,
            padding: 22,
            alignItems: 'center',
            opacity: op,
            transform: [{ scale }, { translateY: lift }],
          }}
        >
          {req.image ? (
            <Image source={req.image} style={{ width: 64, height: 64, borderRadius: 16, marginBottom: 14 }} />
          ) : (
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: accent + '22', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
            <Ionicons name={icon as any} size={28} color={accent} />
          </View>
          )}
          <T v="title" style={{ textAlign: 'center' }}>
            {req.title}
          </T>
          {req.message ? (
            <ScrollView style={{ maxHeight: 240, marginTop: 8, alignSelf: 'stretch' }}>
              <T v="body" muted style={{ textAlign: req.align === 'left' ? 'left' : 'center' }}>
                {req.message}
              </T>
            </ScrollView>
          ) : null}
          <View style={{ flexDirection: column ? 'column' : 'row', gap: 10, marginTop: 22, alignSelf: 'stretch' }}>
            {ordered.map((b, i) => {
              const isCancel = b.style === 'cancel';
              const bg = isCancel ? colors.background : b.style === 'destructive' ? colors.expense : colors.primary;
              return (
                <Pressable
                  key={i}
                  onPress={() => pick(b)}
                  style={{
                    flex: column ? 0 : 1,
                    paddingVertical: 13,
                    borderRadius: 14,
                    alignItems: 'center',
                    backgroundColor: bg,
                    borderWidth: isCancel ? 1 : 0,
                    borderColor: colors.border,
                  }}
                >
                  <T v="label" color={isCancel ? colors.text : '#fff'} style={{ fontFamily: font.bold, fontSize: 15 }}>
                    {b.text ?? 'OK'}
                  </T>
                </Pressable>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

export default function DialogHost() {
  const [req, setReq] = useState<Active | null>(null);
  const idRef = useRef(0);
  useEffect(() => {
    show = (r) => setReq({ ...r, id: ++idRef.current });
    return () => {
      show = null;
    };
  }, []);
  if (!req) return null;
  return (
    <DialogCard
      key={req.id}
      req={req}
      onDone={(b) => {
        if (idRef.current === req.id) setReq(null);
        b?.onPress?.();
      }}
    />
  );
}
