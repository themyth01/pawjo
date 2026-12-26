import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { AREAS, OTHER } from './areas.mjs';
import { CITIES, font, useTheme } from './ui';

const TOP = CITIES.slice(0, 3);

/** ثلاث مدن و«المزيد»، وبعد اختيار المدينة قائمة مناطقها. بدون onArea بيختار مدينة فقط */
export function CityPicker({ city, area = '', onCity, onArea, allowAll = true }: {
  city: string; area?: string; onCity: (v: string) => void; onArea?: (v: string) => void; allowAll?: boolean;
}) {
  const t = useTheme();
  const [more, setMore] = useState(false);
  const pick = (c: string) => { onCity(c); onArea?.(''); setMore(false); };
  const chip = (label: string, on: boolean, press: () => void) => (
    <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={press}
      style={{ borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, borderColor: on ? t.primary : t.line, backgroundColor: on ? t.primary : t.card }}>
      <Text style={{ color: on ? t.onPrimary : t.text }}>{label}</Text>
    </Pressable>
  );
  const list = (items: string[], value: string, press: (v: string) => void, all: string) => (
    <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false} style={{ maxHeight: 250, borderWidth: 1, borderColor: t.line, borderRadius: 16, backgroundColor: t.card }}>
      {(all ? ['', ...items] : items).map((x) => (
        <Pressable key={x || all} accessibilityRole="button" accessibilityState={{ selected: value === x }} onPress={() => press(x)}
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: t.line }}>
          <Text style={{ color: value === x ? t.primary : t.text, fontFamily: value === x ? font.button : undefined, fontSize: 16 }}>{x || all}</Text>
          {value === x && <Ionicons name="checkmark" size={18} color={t.primary} />}
        </Pressable>
      ))}
    </ScrollView>
  );
  const chips = city && !TOP.includes(city) ? [city, ...TOP] : TOP;
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {allowAll && chip('كل المدن', !city, () => pick(''))}
        {chips.map((c) => chip(c, city === c, () => pick(c)))}
        {chip(more ? 'إغلاق' : 'المزيد ▾', false, () => setMore(!more))}
      </View>
      {more && list(CITIES, city, pick, '')}
      {!more && !!city && !!onArea && (
        <>
          <Text style={{ color: t.muted }}>{`\u200Fمناطق ${city}`}</Text>
          {list([...(AREAS as Record<string, string[]>)[city] ?? [], OTHER], area, onArea, allowAll ? 'كل المناطق' : '')}
        </>
      )}
    </View>
  );
}
