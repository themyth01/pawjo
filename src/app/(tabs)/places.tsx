import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Platform, Pressable, View } from 'react-native';
import { Text, tr, rtl } from '../../lib/i18n';
import { KINDS as KIND, Kind, Place, usePlaces } from '../../lib/data';
import { SearchBar, Section } from '../../lib/filters';
import { CityPicker } from '../../lib/cities';
import { useSession } from '../../lib/supabase';
import { km } from '../../lib/geo.mjs';
import { matches } from '../../lib/search.mjs';
import { Chips, font, Message, s, Stars, useTheme, useTones } from '../../lib/ui';

const TABS: [Kind | '', string][] = [['', 'الكل'], ['clinic', 'عيادات'], ['shop', 'محلات'], ['training', 'تدريب'], ['service', 'خدمات']];
const SORTS = ['الاسم', 'التقييم: الأعلى أولاً', 'السعر: الأقل أولاً', 'السعر: الأعلى أولاً'];

export default function Places() {
  const t = useTheme();
  const tones = useTones();
  const session = useSession();
  const params = useLocalSearchParams<{ kind?: Place['kind']; near?: string }>();
  const { places, error } = usePlaces();
  const [kind, setKind] = useState<Kind | ''>('');
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [sort, setSort] = useState(SORTS[0]);
  useEffect(() => setKind(params.kind && KIND[params.kind] ? params.kind : ''), [params.kind]);
  const [here, setHere] = useState<{ lat: number; lng: number }>();
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState('');

  async function locate() {
    setLocating(true); setLocError('');
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) return void (Platform.OS !== 'web' && Linking.openSettings());
      const { coords } = (await Location.getLastKnownPositionAsync({ maxAge: 300000 })) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      setHere({ lat: coords.latitude, lng: coords.longitude });
    } catch {
      setLocError('تعذر تحديد موقعك. يرجى التأكد من تشغيل خدمة الموقع.');
    } finally {
      setLocating(false);
    }
  }
  useEffect(() => { if (params.near) locate(); }, [params.near]);
  const distance = (p: Place) => (here && p.lat != null && p.lng != null ? km(here, { lat: p.lat, lng: p.lng }) : Infinity);
  const searchMaps = () => {
    const what = kind === 'shop' ? 'محل مستلزمات حيوانات' : kind === 'training' ? 'مركز تدريب كلاب' : kind === 'service' ? 'خدمات حيوانات أليفة' : 'عيادة بيطرية';
    Linking.openURL(`https://www.google.com/maps/search/${encodeURIComponent(what)}${here ? `/@${here.lat},${here.lng},13z` : ''}`).catch(() => setLocError('تعذر فتح الخرائط.'));
  };

  const shown = places?.filter((p) =>
    (!kind || p.kind === kind) && (!city || p.city === city) && (!area || p.area === area) &&
    matches([p.name, KIND[p.kind].one, tr(KIND[p.kind].one), p.address, ...p.services, ...p.services.map((x) => tr(x))].join(' '), q));
  if (sort === SORTS[1]) {
    // الأعلى تقييماً، ثم الأكثر مقيّمين
    shown?.sort((a, b) => Number(b.rating_avg ?? 0) - Number(a.rating_avg ?? 0) || (b.rating_count ?? 0) - (a.rating_count ?? 0));
  } else if (sort !== SORTS[0]) {
    const dir = sort === SORTS[2] ? 1 : -1;
    shown?.sort((a, b) => (a.price_from == null ? 1 : b.price_from == null ? -1 : (a.price_from - b.price_from) * dir));
  } else if (here) shown?.sort((a, b) => (distance(a) === distance(b) ? 0 : distance(a) - distance(b)));

  return (
    <FlatList showsVerticalScrollIndicator={false}
      data={shown}
      keyExtractor={(p) => p.id}
      contentContainerStyle={s.page}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={{ gap: 14 }}>
          <SearchBar label="ابحث عن اسم أو خدمة" value={q} onChange={setQ} active={[city, area, sort !== SORTS[0]].filter(Boolean).length} count={shown?.length ?? 0}
            onReset={() => { setCity(''); setArea(''); setSort(SORTS[0]); }}>
            <Section title="المدينة"><CityPicker city={city} area={area} onCity={setCity} onArea={setArea} /></Section>
            <Section title="الترتيب"><Chips options={SORTS} value={sort} onChange={setSort} /></Section>
          </SearchBar>
          <View style={{ flexDirection: 'row', backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, padding: 4 }}>
            {TABS.map(([k, label]) => (
              <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: kind === k }} onPress={() => setKind(k)}
                style={{ flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 12, backgroundColor: kind === k ? t.primary : 'transparent' }}>
                <Text style={{ color: kind === k ? t.onPrimary : t.muted, fontFamily: font.button }}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable accessibilityRole="button" accessibilityState={{ selected: !!here }} disabled={locating} onPress={() => (here ? setHere(undefined) : (setSort(SORTS[0]), locate()))}
              style={{ flex: 1, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: t.primary, backgroundColor: here ? t.primary : 'transparent' }}>
              {locating ? <ActivityIndicator color={t.primary} /> : <Ionicons name="navigate" size={18} color={here ? t.onPrimary : t.primary} />}
              <Text style={{ color: here ? t.onPrimary : t.primary, fontFamily: font.button }}>الأقرب مني</Text>
            </Pressable>
            <Pressable accessibilityRole="link" onPress={searchMaps}
              style={{ flex: 1, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 14, borderWidth: 1, borderColor: t.line, backgroundColor: t.card }}>
              <Ionicons name="map" size={18} color={t.primary} />
              <Text style={{ color: t.text, fontFamily: font.button }}>بحث بالخرائط</Text>
            </Pressable>
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push(session ? '/places/new' : '/auth?mode=login')}
            style={{ flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', padding: 13, borderRadius: 14, backgroundColor: tones.terra.bg }}>
            <Ionicons name="add-circle" size={22} color={tones.terra.fg} />
            <Text style={{ color: tones.terra.text, fontFamily: font.button }}>أضف عيادتك أو متجرك أو مركزك</Text>
          </Pressable>
          <Message error>{error || locError}</Message>
        </View>
      }
      ListEmptyComponent={shown ? <Message>لا توجد أماكن مطابقة.</Message> : <ActivityIndicator color={t.primary} />}
      renderItem={({ item: p }) => (
        <Pressable accessibilityRole="button" onPress={() => router.push(`/places/${p.id}`)}
          style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: t.card, borderRadius: 20, borderWidth: 1, borderColor: t.line, padding: 14 }}>
          <View style={{ width: 60, height: 60, borderRadius: 16, backgroundColor: tones[KIND[p.kind].tone].bg, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={KIND[p.kind].icon} size={30} color={tones[KIND[p.kind].tone].fg} />
          </View>
          <View style={{ flex: 1, gap: 3, alignItems: 'flex-start' }}>
            <Text style={{ fontFamily: font.heading, fontSize: 18, color: t.text }}>{p.name}</Text>
            {p.status === 'pending' && <Text style={{ color: t.error }}>قيد المراجعة</Text>}
            {!!p.rating_count && <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Stars value={Number(p.rating_avg)} /><Text style={{ color: t.muted, fontSize: 12 }}>({p.rating_count})</Text></View>}
            <Text style={{ color: t.muted }}>{`\u200F${[p.city, p.area, p.address].filter(Boolean).map((x) => tr(x!)).join(' • ')}`}</Text>
            {distance(p) !== Infinity && <Text style={{ color: t.muted }}>{tr`\u200Fيبعد ${distance(p).toFixed(1)} كم`}</Text>}
            {p.price_from != null && <Text style={{ color: t.primary, fontFamily: font.button }}>{tr`\u200F${tr(KIND[p.kind].fee)} من ${p.price_from} د.أ`}</Text>}
          </View>
          <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={20} color={t.muted} />
        </Pressable>
      )}
    />
  );
}
