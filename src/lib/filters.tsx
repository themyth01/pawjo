import { Ionicons } from '@expo/vector-icons';
import { ReactNode, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { Text, tr } from './i18n';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, font, Input, useTheme } from './ui';

/** بحث + زر الفرز (الثلاث شحطات) وتحته لوحة الخيارات */
export function SearchBar({ label, value, onChange, active, count, onReset, children }: {
  label: string; value: string; onChange: (v: string) => void; active: number; count: number; onReset: () => void; children: ReactNode;
}) {
  const t = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      <View style={{ flex: 1 }}><Input icon="search" label={label} value={value} onChangeText={onChange} /></View>
      <Pressable accessibilityRole="button" accessibilityLabel={tr(active ? tr`فرز وتصفية، ${active} مفعّل` : 'فرز وتصفية')} onPress={() => setOpen(true)}
        style={{ width: 50, height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? t.primary : t.card, borderWidth: 1, borderColor: active ? t.primary : t.line }}>
        <Ionicons name="options" size={24} color={active ? t.onPrimary : t.primary} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable accessibilityLabel={tr("إغلاق")} onPress={() => setOpen(false)} style={{ flex: 1, backgroundColor: '#0007' }} />
        <View style={{ maxHeight: '85%', backgroundColor: t.bg, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingBottom: bottom + 16, gap: 12 }}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>{children}</ScrollView>
          <Button title={tr`عرض ${count} نتيجة`} onPress={() => setOpen(false)} />
          <Button title="مسح الخيارات" kind="link" onPress={onReset} />
        </View>
      </Modal>
    </View>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontFamily: font.heading, fontSize: 17, color: t.text }}>{title}</Text>
      {children}
    </View>
  );
}
