import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { ComponentProps, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Text, tr } from '../../lib/i18n';
import { PetRow } from '../../lib/cards';
import { useFavorites, usePets } from '../../lib/data';
import { SearchBar, Section } from '../../lib/filters';
import { CityPicker } from '../../lib/cities';
import { matches, petText } from '../../lib/search.mjs';
import { Chips, font, Message, s, useTheme, useTones } from '../../lib/ui';

const CATEGORIES: [string, string, ComponentProps<typeof MaterialCommunityIcons>['name']][] = [
  ['', 'الكل', 'view-grid'], ['قط', 'قطط', 'cat'], ['كلب', 'كلاب', 'dog'], ['أرنب', 'أرانب', 'rabbit'], ['طير', 'طيور', 'bird'], ['سلحفاة', 'سلاحف', 'tortoise'], ['سمك', 'أسماك', 'fish'], ['هامستر', 'هامستر', 'rodent'], ['خيل', 'خيول', 'horse-variant'], ['غير ذلك', 'غيرها', 'dots-horizontal'],
];
const SORTS = ['الأحدث', 'الأقدم', 'الأصغر عمراً', 'الأكبر عمراً'];
const AGES = ['أقل من 6 أشهر', '6–12 شهر', '1–3 سنوات', 'أكبر من 3'];
const RANGES = [[0, 5], [6, 12], [13, 36], [37, 999]];
const HEALTH = ['مطعّم', 'معقّم'];

export default function Pets() {
  const t = useTheme();
  const tones = useTones();
  const palette = [tones.green, tones.terra, tones.sage, tones.sand];
  const params = useLocalSearchParams<{ q?: string; city?: string }>();
  const { pets, error, load } = usePets();
  const { favs, toggle } = useFavorites();
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [sex, setSex] = useState('');
  const [age, setAge] = useState('');
  const [health, setHealth] = useState('');
  const [sort, setSort] = useState(SORTS[0]);
  useEffect(() => { setQ(params.q ?? ''); setCity(params.city ?? ''); setArea(''); }, [params.q, params.city]);

  const range = RANGES[AGES.indexOf(age)];
  const shown = pets?.filter((p) =>
    (!type || p.type === type) && (!city || p.city === city) && (!area || p.area === area) && (!sex || p.sex === sex) &&
    (!range || (p.age_months != null && p.age_months >= range[0] && p.age_months <= range[1])) &&
    (!health || (health === HEALTH[0] ? p.vaccinated : p.neutered)) &&
    matches(petText(p), q));
  if (sort === SORTS[1]) shown?.reverse(); // القائمة واصلة من الأحدث للأقدم
  else if (sort !== SORTS[0]) {
    const dir = sort === SORTS[2] ? 1 : -1;
    // الإعلانات بدون عمر رقمي بآخر القائمة
    shown?.sort((a, b) => (a.age_months == null ? 1 : b.age_months == null ? -1 : (a.age_months - b.age_months) * dir));
  }
  const active = [city, area, sex, age, health, sort !== SORTS[0]].filter(Boolean).length;

  return (
    <FlatList showsVerticalScrollIndicator={false}
      data={shown}
      keyExtractor={(p) => p.id}
      contentContainerStyle={s.page}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}
      ListHeaderComponent={
        <View style={{ gap: 14 }}>
          <SearchBar label="ابحث بالاسم أو الوصف" value={q} onChange={setQ} active={active} count={shown?.length ?? 0}
            onReset={() => { setCity(''); setArea(''); setSex(''); setAge(''); setHealth(''); setSort(SORTS[0]); }}>
            <Section title="المدينة"><CityPicker city={city} area={area} onCity={setCity} onArea={setArea} /></Section>
            <Section title="الترتيب"><Chips options={SORTS} value={sort} onChange={setSort} /></Section>
            <Section title="العمر"><Chips options={AGES} value={age} onChange={setAge} all="كل الأعمار" /></Section>
            <Section title="الجنس"><Chips options={['ذكر', 'أنثى']} value={sex} onChange={setSex} all="الكل" /></Section>
            <Section title="الصحة"><Chips options={HEALTH} value={health} onChange={setHealth} all="الكل" /></Section>
          </SearchBar>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
            {CATEGORIES.map(([value, label, icon], i) => (
              <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: type === value }} onPress={() => setType(value)} style={{ alignItems: 'center', gap: 4 }}>
                <View style={{ width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', backgroundColor: type === value ? t.primary : palette[i % 4].bg }}>
                  <MaterialCommunityIcons name={icon} size={30} color={type === value ? t.onPrimary : palette[i % 4].fg} />
                </View>
                <Text style={{ color: type === value ? t.primary : t.muted, fontFamily: font.button }}>{label}</Text>
              </Pressable>
            ))}
          </ScrollView>
          {shown && <Text style={{ color: t.muted, textAlign: 'auto' }}>{tr`\u200F${shown.length} نتيجة`}</Text>}
          <Message error>{error}</Message>
        </View>
      }
      ListEmptyComponent={shown ? <Message>{pets?.length ? 'لا توجد نتائج. يرجى مسح خيارات الفرز.' : 'لا توجد إعلانات بعد. يمكنكم إضافة أول إعلان.'}</Message> : <ActivityIndicator color={t.primary} />}
      renderItem={({ item: p }) => <PetRow pet={p} fav={favs.includes(p.id)} onFav={() => toggle(p.id)} />}
    />
  );
}
