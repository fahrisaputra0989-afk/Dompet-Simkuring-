import { useCallback, useState } from 'react';
import { appAlert } from '../components/AppDialog';
import { View, Text, TextInput, Pressable, ScrollView, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { useColors } from '../theme/useColors';
import { formatRupiah, parseRupiah, formatMoney } from '../utils/format';
import { flagOf } from '../components/CurrencyPicker';
import { parseAmount, CURRENCIES, loadKursCache, idrPer, relTime } from '../utils/pasar';
import { todayStr, isValidDate } from '../utils/date';
import { useLang } from '../i18n';
import {
  getGoals,
  addGoal,
  updateGoal,
  deleteGoal,
  addContribution,
  getContributions,
  deleteContribution,
  type Goal,
  type Contribution,
} from '../db/savingsRepo';

export default function TabunganScreen() {
  const db = useSQLiteContext();
  const colors = useColors();
  const { t } = useLang();
  const kurs = loadKursCache();
  const perkiraan = (n: number, code: string): string | null => {
    if (code === 'IDR' || !kurs) return null;
    const r = idrPer(kurs.data.rates, code);
    return r ? formatRupiah(Math.round(n * r)) : null;
  };

  const [goals, setGoals] = useState<Goal[]>([]);
  const [contribs, setContribs] = useState<Contribution[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [currency, setCurrency] = useState('IDR');

  const [cAmount, setCAmount] = useState('');
  const [cNote, setCNote] = useState('');

  const load = useCallback(async () => {
    setGoals(await getGoals(db));
    if (selectedId) setContribs(await getContributions(db, selectedId));
    else setContribs([]);
  }, [db, selectedId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const resetGoalForm = () => {
    setEditingId(null);
    setName('');
    setTarget('');
    setTargetDate('');
    setCurrency('IDR');
  };

  const onSaveGoal = async () => {
    const nominal = currency === 'IDR' ? parseRupiah(target) : parseAmount(target);
    if (!name.trim()) return appAlert(t('sav.nameReq'));
    if (nominal <= 0) return appAlert(t('sav.targetZero'));
    const td = targetDate.trim();
    if (td && !isValidDate(td)) return appAlert(t('sav.dateFmt'), t('sav.dateEx'));

    if (editingId) await updateGoal(db, editingId, name, nominal, td || null);
    else await addGoal(db, name, nominal, td || null, currency);
    resetGoalForm();
    load();
  };

  const onEditGoal = (g: Goal) => {
    setEditingId(g.id);
    setName(g.name);
    setTarget(String(g.target_amount));
    setTargetDate(g.target_date ?? '');
    setCurrency(g.currency ?? 'IDR');
  };

  const onDeleteGoal = (g: Goal) => {
    appAlert(t('sav.delGoalQ'), `"${g.name}" ${t('sav.delGoalD')}`, [
      { text: t('sav.cancel'), style: 'cancel' },
      {
        text: t('sav.delete'),
        style: 'destructive',
        onPress: async () => {
          await deleteGoal(db, g.id);
          if (selectedId === g.id) setSelectedId(null);
          if (editingId === g.id) resetGoalForm();
          load();
        },
      },
    ]);
  };

  const selected = goals.find((g) => g.id === selectedId) ?? null;

  const onContribute = async (type: 'deposit' | 'withdraw') => {
    if (!selected) return;
    const nominal = selected.currency === 'IDR' ? parseRupiah(cAmount) : parseAmount(cAmount);
    if (nominal <= 0) return appAlert(t('sav.amtZero'));
    if (type === 'withdraw' && nominal > selected.saved) {
      return appAlert(t('sav.overW'), `${t('sav.curProg')} ${formatMoney(selected.saved, selected.currency)}`);
    }
    await addContribution(db, selected.id, type, nominal, todayStr(), cNote);
    setCAmount('');
    setCNote('');
    load();
  };

  const onDeleteContribution = (c: Contribution) => {
    if (!selected) return;
    appAlert(t('sav.delContQ'), t('sav.delContD'), [
      { text: t('sav.cancel'), style: 'cancel' },
      {
        text: t('sav.delete'),
        style: 'destructive',
        onPress: async () => {
          await deleteContribution(db, c.id, selected.id);
          load();
        },
      },
    ]);
  };

  const card = {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  };
  const input = {
    color: colors.text,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={card}>
        <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 8 }}>
          {editingId ? t('sav.edit') : t('sav.new')}
        </Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={t('sav.namePh')}
          placeholderTextColor={colors.muted}
          style={input}
        />
        <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 6 }}>
          {t('sav.cur')}{editingId ? ' ' + t('sav.locked') : ''}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginBottom: 8 }}>
          {[{ code: 'IDR', flag: '🇮🇩' }, ...CURRENCIES].map((c) => {
            const on = c.code === currency;
            return (
              <Pressable
                key={c.code}
                onPress={() => {
                  if (!editingId) setCurrency(c.code);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 999,
                  marginRight: 8,
                  borderWidth: 1,
                  borderColor: on ? colors.primary : colors.border,
                  backgroundColor: on ? colors.primary : 'transparent',
                  opacity: editingId && !on ? 0.4 : 1,
                }}
              >
                <Text style={{ fontSize: 18, width: 26 }}>{c.flag}</Text>
                <Text style={{ color: on ? '#fff' : colors.text, fontWeight: '600' }} numberOfLines={1}>
                  {c.code}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <TextInput
          value={target}
          onChangeText={setTarget}
          placeholder={t('sav.targetPh') + ' (' + (currency === 'IDR' ? 'Rp' : currency) + ')'}
          placeholderTextColor={colors.muted}
          keyboardType="numeric"
          style={input}
        />
        <TextInput
          value={targetDate}
          onChangeText={setTargetDate}
          placeholder={t('sav.datePh')}
          placeholderTextColor={colors.muted}
          keyboardType="numbers-and-punctuation"
          style={input}
        />
        <Pressable
          onPress={onSaveGoal}
          style={{ backgroundColor: colors.primary, borderRadius: 12, padding: 12 }}
        >
          <Text style={{ color: '#fff', textAlign: 'center', fontWeight: '600' }}>
            {editingId ? t('sav.saveEdit') : t('sav.create')}
          </Text>
        </Pressable>
        {editingId && (
          <Pressable onPress={resetGoalForm} style={{ padding: 12 }}>
            <Text style={{ color: colors.muted, textAlign: 'center' }}>{t('sav.cancelEdit')}</Text>
          </Pressable>
        )}
      </View>

      <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 8 }}>
        {t('sav.hint')}
      </Text>
      {goals.length === 0 && <Text style={{ color: colors.muted }}>{t('sav.none')}</Text>}

      {goals.map((g) => {
        const pct = Math.max(0, Math.min(100, Math.round((g.saved / g.target_amount) * 100)));
        const done = g.status === 'completed';
        const isSel = g.id === selectedId;
        return (
          <View key={g.id}>
            <Pressable
              onPress={() => setSelectedId(isSel ? null : g.id)}
              onLongPress={() => onDeleteGoal(g)}
              style={[card, isSel && { borderColor: colors.primary, borderWidth: 2 }]}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <Text style={{ fontSize: 20, width: 30 }}>{flagOf(g.currency)}</Text>
                  <Text style={{ color: colors.text, fontWeight: '600', flex: 1 }} numberOfLines={1}>{g.name}</Text>
                </View>
                <Text style={{ color: colors.primary, fontWeight: '600' }}>
                  {done ? t('sav.done') + ' ✓' : `${pct}%`}
                </Text>
              </View>
              <View
                style={{
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: colors.primarySoft,
                  marginTop: 8,
                  overflow: 'hidden',
                }}
              >
                <View style={{ height: 8, width: `${pct}%`, backgroundColor: colors.primary }} />
              </View>
              <Text style={{ color: colors.muted, marginTop: 8 }}>
                {formatMoney(g.saved, g.currency)} {t('sav.of')} {formatMoney(g.target_amount, g.currency)}
              </Text>
              {g.currency !== 'IDR' && (
                <Text style={{ color: colors.muted, fontSize: 12 }}>
                  {kurs
                    ? '≈ ' + perkiraan(g.saved, g.currency) + ' dari ' + perkiraan(g.target_amount, g.currency) + ' · ' + t('sav.rate') + ' ' + relTime(kurs.at)
                    : t('home.fxNone')}
                </Text>
              )}
              {g.target_date && (
                <Text style={{ color: colors.muted }}>{t('sav.target')}: {g.target_date}</Text>
              )}
              <Pressable onPress={() => onEditGoal(g)} style={{ marginTop: 8 }}>
                <Text style={{ color: colors.primary }}>{t('sav.edit')}</Text>
              </Pressable>
            </Pressable>

            {isSel && (
              <View style={[card, { backgroundColor: colors.primarySoft }]}>
                <Text style={{ color: colors.text, fontWeight: '700', marginBottom: 8 }}>
                  {t('sav.contrib')}
                </Text>
                <TextInput
                  value={cAmount}
                  onChangeText={setCAmount}
                  placeholder={t('sav.amount') + ' (' + (g.currency === 'IDR' ? 'Rp' : g.currency) + ')'}
                  placeholderTextColor={colors.muted}
                  keyboardType="numeric"
                  style={[input, { backgroundColor: colors.card }]}
                />
                <TextInput
                  value={cNote}
                  onChangeText={setCNote}
                  placeholder={t('sav.notePh')}
                  placeholderTextColor={colors.muted}
                  style={[input, { backgroundColor: colors.card }]}
                />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Pressable
                    onPress={() => onContribute('deposit')}
                    style={{ flex: 1, backgroundColor: colors.primary, borderRadius: 12, padding: 12 }}
                  >
                    <Text style={{ color: '#fff', textAlign: 'center', fontWeight: '600' }}>{t('sav.deposit')}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => onContribute('withdraw')}
                    style={{
                      flex: 1,
                      borderColor: colors.primary,
                      borderWidth: 1,
                      borderRadius: 12,
                      padding: 12,
                    }}
                  >
                    <Text style={{ color: colors.primary, textAlign: 'center', fontWeight: '600' }}>{t('sav.withdraw')}</Text>
                  </Pressable>
                </View>
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>
                  {t('sav.note')}
                </Text>

                <Text style={{ color: colors.text, fontWeight: '600', marginTop: 12, marginBottom: 6 }}>
                  {t('sav.history')}
                </Text>
                {contribs.length === 0 && <Text style={{ color: colors.muted }}>{t('sav.noRec')}</Text>}
                {contribs.map((c) => (
                  <Pressable
                    key={c.id}
                    onLongPress={() => onDeleteContribution(c)}
                    style={{ paddingVertical: 6 }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ color: colors.text }}>
                        {c.type === 'deposit' ? t('sav.deposit') : t('sav.withdraw')}
                        <Text style={{ color: colors.muted }}> · {c.contribution_date}</Text>
                      </Text>
                      <Text
                        style={{
                          color: c.type === 'deposit' ? colors.primary : '#DC2626',
                          fontWeight: '600',
                        }}
                      >
                        {c.type === 'deposit' ? '+' : '-'}
                        {formatMoney(c.amount, selected?.currency ?? 'IDR')}
                      </Text>
                    </View>
                    {c.note ? <Text style={{ color: colors.muted }}>{c.note}</Text> : null}
                  </Pressable>
                ))}
                {contribs.length > 0 && (
                  <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>
                    {t('sav.holdDel')}
                  </Text>
                )}
              </View>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}
