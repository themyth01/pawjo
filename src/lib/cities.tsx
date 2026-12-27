import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { Text, tr } from './i18n';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AREAS, OTHER } from './areas.mjs';
import { CITIES, font, useTheme } from './ui';

const TOP = CITIES.slice(0, 3);

/** ثلاث مدن و«المزيد»، وبعد اختيار المدينة قائمة مناطقها. بدون onArea بيختار مدينة فقط */
export function CityPicker({ city, area = '', onCity, onArea, allowAll = true }: {
  city: string; area?: string; onCity: (v: string) => void; onArea?: (v: string) => void; allowAll?: boolean;
}) {
  const t = useTheme();
  const [open, setOpen] = useState<'' | 'city' | 'area'>('');
  const { bottom } = useSafeAreaInsets();
  const pick = (c: string) => { onCity(c); onArea?.(''); setOpen(open === 'city' && c && onArea ? 'area' : ''); };
  const chip = (label: string, on: boolean, press: () => void) => (
    <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={press}
      style={{ borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, borderColor: on ? t.primary : t.line, backgroundColor: on ? t.primary : t.card }}>
      <Text style={{ color: on ? t.onPrimary : t.text }}>{label}</Text>
    </Pressable>
  );
  const areas = [...(AREAS as Record<string, string[]>)[city] ?? [], OTHER];
  const chips = city && !TOP.includes(city) ? [city, ...TOP] : TOP;
  const items = open === 'city' ? CITIES : allowAll ? ['', ...areas] : areas;
  const value = open === 'city' ? city : area;
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {allowAll && chip('كل المدن', !city, () => pick(''))}
        {chips.map((c) => chip(c, city === c, () => pick(c)))}
        {chip('المزيد ▾', false, () => setOpen('city'))}
      </View>
      {!!city && !!onArea && (
        <Pressable accessibilityRole="button" onPress={() => setOpen('area')}
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderWidth: 1, borderColor: t.line, borderRadius: 14, backgroundColor: t.card }}>
          <Text style={{ color: t.text, fontSize: 16 }}>{tr`\u200Fالمنطقة: ${tr(area || (allowAll ? 'كل المناطق' : 'اختر'))}`}</Text>
          <Ionicons name="chevron-down" size={18} color={t.primary} />
        </Pressable>
      )}
      <Modal visible={!!open} transparent animationType="slide" onRequestClose={() => setOpen('')}>
        <Pressable accessibilityLabel={tr("إغلاق")} onPress={() => setOpen('')} style={{ flex: 1, backgroundColor: '#0007' }} />
        <View style={{ height: '70%', backgroundColor: t.bg, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingTop: 16, paddingBottom: bottom }}>
          <Text style={{ fontFamily: font.heading, fontSize: 19, color: t.text, textAlign: 'center', paddingBottom: 8 }}>{open === 'city' ? 'اختر المدينة' : tr`\u200Fمناطق ${tr(city)}`}</Text>
          <ScrollView showsVerticalScrollIndicator={false} overScrollMode="never">
            {items.map((x) => (
              <Pressable key={x || 'all'} accessibilityRole="button" accessibilityState={{ selected: value === x }}
                onPress={() => { if (open === 'city') pick(x); else { onArea?.(x); setOpen(''); } }}
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 22, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: t.line }}>
                <Text style={{ color: value === x ? t.primary : t.text, fontFamily: value === x ? font.button : undefined, fontSize: 16 }}>{x || 'كل المناطق'}</Text>
                {value === x && <Ionicons name="checkmark" size={18} color={t.primary} />}
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
