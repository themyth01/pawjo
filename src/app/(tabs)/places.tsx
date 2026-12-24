import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, Text, View } from 'react-native';
import { Place, usePlaces } from '../../lib/data';
import { SearchBar, Section } from '../../lib/filters';
import { km, norm } from '../../lib/geo.mjs';
import { Chips, CITIES, font, Message, s, useTheme } from '../../lib/ui';

const KINDS = ['الكل', 'عيادات', 'محلات'];
const SORTS = ['الاسم', 'السعر: الأقل أولاً', 'السعر: الأعلى أولاً'];

export default function Places() {
  const t = useTheme();
  const params = useLocalSearchParams<{ kind?: Place['kind']; near?: string }>();
  const { places, error } = usePlaces();
  const [kind, setKind] = useState(KINDS[0]);
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [sort, setSort] = useState(SORTS[0]);
  useEffect(() => setKind(params.kind === 'clinic' ? KINDS[1] : params.kind === 'shop' ? KINDS[2] : KINDS[0]), [params.kind]);
  const [here, setHere] = useState<{ lat: number; lng: number }>();
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState('');

  async function locate() {
    setLocating(true); setLocError('');
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) return setLocError('بدنا إذن الموقع لنرتّب حسب القرب. فعّله من إعدادات الموبايل.');
      const { coords } = (await Location.getLastKnownPositionAsync({ maxAge: 300000 })) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      setHere({ lat: coords.latitude, lng: coords.longitude });
    } catch {
      setLocError('ما قدرنا نحدد موقعك. تأكد إنه الـ GPS شغّال.');
    } finally {
      setLocating(false);
    }
  }
  useEffect(() => { if (params.near) locate(); }, [params.near]);
  const distance = (p: Place) => (here && p.lat != null && p.lng != null ? km(here, { lat: p.lat, lng: p.lng }) : Infinity);
  const searchMaps = () => {
    const what = kind === KINDS[2] ? 'محل مستلزمات حيوانات' : 'عيادة بيطرية';
    Linking.openURL(`https://www.google.com/maps/search/${encodeURIComponent(what)}${here ? `/@${here.lat},${here.lng},13z` : ''}`).catch(() => setLocError('ما قدرنا نفتح الخرائط.'));
  };

  const shown = places?.filter((p) =>
    (kind === KINDS[0] || (kind === KINDS[1]) === (p.kind === 'clinic')) && (!city || p.city === city) &&
    norm(p.name + ' ' + p.address + ' ' + p.services.join(' ')).includes(norm(q)));
  if (sort !== SORTS[0]) {
    const dir = sort === SORTS[1] ? 1 : -1;
    shown?.sort((a, b) => (a.price_from == null ? 1 : b.price_from == null ? -1 : (a.price_from - b.price_from) * dir));
  } else if (here) shown?.sort((a, b) => (distance(a) === distance(b) ? 0 : distance(a) - distance(b)));

  return (
    <FlatList
      data={shown}
      keyExtractor={(p) => p.id}
      contentContainerStyle={s.page}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={{ gap: 14 }}>
          <SearchBar label="ابحث عن اسم أو خدمة" value={q} onChange={setQ} active={[city, sort !== SORTS[0]].filter(Boolean).length} count={shown?.length ?? 0}
            onReset={() => { setCity(''); setSort(SORTS[0]); }}>
            <Section title="الترتيب"><Chips options={SORTS} value={sort} onChange={setSort} /></Section>
            <Section title="المدينة"><Chips options={CITIES} value={city} onChange={setCity} all="كل المدن" /></Section>
          </SearchBar>
          <View style={{ flexDirection: 'row', backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, padding: 4 }}>
            {KINDS.map((k) => (
              <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: kind === k }} onPress={() => setKind(k)}
                style={{ flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 12, backgroundColor: kind === k ? t.primary : 'transparent' }}>
                <Text style={{ color: kind === k ? t.onPrimary : t.muted, fontFamily: font.button }}>{k}</Text>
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
          <Message error>{error || locError}</Message>
        </View>
      }
      ListEmptyComponent={shown ? <Message>ما في أماكن مطابقة.</Message> : <ActivityIndicator color={t.primary} />}
      renderItem={({ item: p }) => (
        <Pressable accessibilityRole="button" onPress={() => router.push(`/places/${p.id}`)}
          style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: t.card, borderRadius: 20, borderWidth: 1, borderColor: t.line, padding: 14 }}>
          <View style={{ width: 60, height: 60, borderRadius: 16, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={p.kind === 'clinic' ? 'medkit' : 'storefront'} size={30} color={t.primary} />
          </View>
          <View style={{ flex: 1, gap: 3, alignItems: 'flex-start' }}>
            <Text style={{ fontFamily: font.heading, fontSize: 18, color: t.text }}>{p.name}</Text>
            <Text style={{ color: t.muted }}>{`\u200F${[p.city, p.address].filter(Boolean).join(' • ')}`}</Text>
            {distance(p) !== Infinity && <Text style={{ color: t.muted }}>{`\u200Fيبعد ${distance(p).toFixed(1)} كم`}</Text>}
            {p.price_from != null && <Text style={{ color: t.primary, fontFamily: font.button }}>{`\u200F${p.kind === 'clinic' ? 'الكشفية' : 'الأسعار'} من ${p.price_from} د.أ`}</Text>}
          </View>
          <Ionicons name="chevron-back" size={20} color={t.muted} />
        </Pressable>
      )}
    />
  );
}
