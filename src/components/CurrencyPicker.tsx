import { useLang } from '../i18n';
import { useState } from 'react';
import { FlatList, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '../theme/useColors';
import { CURRENCIES } from '../utils/pasar';

export const ALL_CUR = [{ code: 'IDR', name: 'Rupiah Indonesia', flag: '🇮🇩' }, ...CURRENCIES];

export function flagOf(code: string): string {
  return ALL_CUR.find((c) => c.code === code)?.flag ?? '🏳️';
}

type Props = {
  visible: boolean;
  selected: string;
  onClose: () => void;
  onPick: (code: string) => void;
};

export default function CurrencyPicker({ visible, selected, onClose, onPick }: Props) {
  const { t } = useLang();
  const colors = useColors();
  const [q, setQ] = useState('');
  const key = q.trim().toLowerCase();
  const list = key
    ? ALL_CUR.filter((c) => c.code.toLowerCase().includes(key) || c.name.toLowerCase().includes(key))
    : ALL_CUR;

  const close = () => {
    setQ('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' }} onPress={close} />
        <View
          style={{
            backgroundColor: colors.card,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            height: '75%',
            paddingTop: 16,
          }}
        >
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 18, textAlign: 'center' }}>
            {t('qa.cur')}
          </Text>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t('qa.find')}
            placeholderTextColor={colors.muted}
            autoCorrect={false}
            style={{
              color: colors.text,
              borderColor: colors.border,
              borderWidth: 1,
              borderRadius: 12,
              padding: 10,
              margin: 16,
            }}
          />
          <FlatList
            data={list}
            keyExtractor={(c) => c.code}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 24 }}>{t('qa.none')}</Text>
            }
            renderItem={({ item }) => {
              const on = item.code === selected;
              return (
                <Pressable
                  onPress={() => {
                    setQ('');
                    onPick(item.code);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 12,
                    paddingHorizontal: 20,
                    backgroundColor: on ? colors.primarySoft : 'transparent',
                  }}
                >
                  <Text style={{ width: 44, fontSize: 24 }}>{item.flag}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontWeight: '600' }}>{item.name}</Text>
                    <Text style={{ color: colors.muted, fontSize: 12 }}>{item.code}</Text>
                  </View>
                  {on && <Ionicons name="checkmark-circle" size={22} color={colors.primary} />}
                </Pressable>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}
