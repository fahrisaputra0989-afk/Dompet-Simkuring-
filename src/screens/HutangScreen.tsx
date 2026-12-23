import { useCallback, useEffect, useState } from 'react';
import { View, Pressable, ScrollView, TextInput, Alert } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import T from '../components/T';
import { useColors } from '../theme/useColors';
import { useLang } from '../i18n';

type Debt = { id: number; kind: 'hutang' | 'piutang'; name: string; amount: number; is_paid: number };
const rp = (n: number) => 'Rp ' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export default function HutangScreen() {
  const db = useSQLiteContext();
  const c = useColors();
  const { t } = useLang();
  const [rows, setRows] = useState<Debt[]>([]);
  const [kind, setKind] = useState<Debt['kind']>('hutang');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');

  const load = useCallback(async () => {
    await db.execAsync("CREATE TABLE IF NOT EXISTS debts (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, name TEXT NOT NULL, amount INTEGER NOT NULL, is_paid INTEGER NOT NULL DEFAULT 0)");
    setRows(await db.getAllAsync<Debt>('SELECT * FROM debts ORDER BY is_paid, id DESC'));
  }, [db]);
  useEffect(() => { load(); }, [load]);

  const run = async (sql: string, ...args: (string | number)[]) => {
    await db.runAsync(sql, ...args);
    await load();
  };
  const save = async () => {
    const n = Number(amount);
    if (!name.trim() || !n) return;
    await run('INSERT INTO debts (kind, name, amount) VALUES (?, ?, ?)', kind, name.trim(), n);
    setName('');
    setAmount('');
  };
  const input = { backgroundColor: c.card, color: c.text, borderRadius: 14, padding: 14, marginTop: 10 };
  const list = rows.filter((r) => r.kind === kind);

  return (
    <ScrollView style={{ backgroundColor: c.background }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['hutang', 'piutang'] as const).map((k) => (
          <Pressable key={k} onPress={() => setKind(k)} style={{ flex: 1, padding: 12, borderRadius: 14, alignItems: 'center', backgroundColor: kind === k ? c.primarySoft : c.card }}>
            <T v="label">{t(k === 'hutang' ? 'debt.owe' : 'debt.lend')}</T>
          </Pressable>
        ))}
      </View>
      <T v="display" style={{ marginTop: 14 }}>{rp(list.reduce((a, r) => a + (r.is_paid ? 0 : r.amount), 0))}</T>
      <TextInput value={name} onChangeText={setName} placeholder={t('debt.name')} placeholderTextColor={c.muted} style={input} />
      <TextInput value={amount} onChangeText={(v) => setAmount(v.replace(/\D/g, ''))} keyboardType="number-pad" placeholder={t('debt.amount')} placeholderTextColor={c.muted} style={input} />
      <Pressable onPress={save} style={{ backgroundColor: c.primary, borderRadius: 14, padding: 14, alignItems: 'center', marginVertical: 10 }}>
        <T color="#fff">{t('debt.save')}</T>
      </Pressable>
      {!list.length && <T muted>{t('debt.empty')}</T>}
      {list.map((r) => (
        <Pressable
          key={r.id}
          onPress={() => run('UPDATE debts SET is_paid = 1 - is_paid WHERE id = ?', r.id)}
          onLongPress={() => Alert.alert(t('debt.del') + '?', r.name, [
            { text: t('debt.cancel'), style: 'cancel' },
            { text: t('debt.del'), style: 'destructive', onPress: () => run('DELETE FROM debts WHERE id = ?', r.id) },
          ])}
          style={{ backgroundColor: c.card, borderRadius: 14, padding: 14, marginTop: 8, opacity: r.is_paid ? 0.5 : 1 }}
        >
          <T>{r.name}{r.is_paid ? ' · ' + t('debt.paid') : ''}</T>
          <T v="title">{rp(r.amount)}</T>
        </Pressable>
      ))}
    </ScrollView>
  );
}
