import { useState } from 'react';
import { appAlert } from '../components/AppDialog';
import { View, Pressable, ScrollView, Alert, Switch } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../theme/useColors';
import T from '../components/T';
import {
  getNotifSettings,
  setNotifFlag,
  setDailyHour,
  requestNotifPermission,
  syncNotifications,
  checkBudgetAlerts,
  type NotifFlag,
} from '../utils/notify';
import { useLang } from '../i18n';

const HOURS = [
  { h: 8, label: 'not.hMorning' },
  { h: 12, label: 'not.hNoon' },
  { h: 20, label: 'not.hNight' },
];

export default function NotifikasiScreen() {
  const db = useSQLiteContext();
  const colors = useColors();
  const { t } = useLang();
  const [s, setS] = useState(getNotifSettings);

  const toggle = async (k: NotifFlag, v: boolean) => {
    try {
      if (k === 'on' && v) {
        const ok = await requestNotifPermission();
        if (!ok) {
          appAlert(t('not.denied'), t('not.deniedD'));
          return;
        }
      }
      setNotifFlag(k, v);
      // anggaran yang sudah terlanjur jebol tidak ikut dikirim, hanya yang baru
      if (v && (k === 'on' || k === 'budget')) await checkBudgetAlerts(db, new Date(), true);
      setS(getNotifSettings());
      await syncNotifications(db, true);
    } catch (e) {
      appAlert(t('not.fail'), String(e));
    }
  };

  const onHour = async (h: number) => {
    setDailyHour(h);
    setS(getNotifSettings());
    try {
      await syncNotifications(db, true);
    } catch {}
  };

  const row = (
    icon: keyof typeof Ionicons.glyphMap,
    title: string,
    desc: string,
    k: NotifFlag
  ) => (
    <View
      key={k}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.card,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: 20,
        padding: 14,
        marginBottom: 10,
      }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 12,
        }}
      >
        <Ionicons name={icon} size={22} color={colors.primary} />
      </View>
      <View style={{ flex: 1, paddingRight: 8 }}>
        <T v="label">{title}</T>
        <T v="caption" muted>
          {desc}
        </T>
      </View>
      <Switch
        value={s[k]}
        onValueChange={(v) => toggle(k, v)}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor="#fff"
      />
    </View>
  );

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {row('notifications-outline', t('not.enable'), t('not.enableD'), 'on')}

      {s.on && (
        <>
          <T v="caption" muted style={{ marginTop: 10, marginBottom: 8 }}>{t('not.types')}</T>
          {row('repeat-outline', t('not.due'), t('not.dueD'), 'due')}
          {row('pie-chart-outline', t('not.budget'), t('not.budgetD'), 'budget')}
          {row('flag-outline', t('not.goal'), t('not.goalD'), 'goal')}
          {row('alarm-outline', t('not.daily'), t('not.dailyD'), 'daily')}

          {s.daily && (
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              {HOURS.map((o) => {
                const active = s.dailyHour === o.h;
                return (
                  <Pressable
                    key={o.h}
                    onPress={() => onHour(o.h)}
                    style={{
                      paddingVertical: 8,
                      paddingHorizontal: 14,
                      borderRadius: 16,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.primarySoft : colors.card,
                    }}
                  >
                    <T v="label" color={active ? colors.primary : colors.muted}>
                      {t(o.label)}
                    </T>
                  </Pressable>
                );
              })}
            </View>
          )}

        </>
      )}

      <T v="caption" muted style={{ marginTop: 18, textAlign: 'center' }}>
        {t('not.foot')}
      </T>
    </ScrollView>
  );
}
