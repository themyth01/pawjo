import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PetCard } from '../../lib/cards';
import { useFavorites, usePets } from '../../lib/data';
import { Chips, CITIES, font, Icon, Input, Message, s, useTheme } from '../../lib/ui';

export default function Home() {
  const t = useTheme();
  const { pets, error, load } = usePets();
  const { favs, toggle } = useFavorites();
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [showCities, setShowCities] = useState(false);
  const shown = pets?.filter((p) => !city || p.city === city).slice(0, 4);
  const openPets = () => router.navigate({ pathname: '/pets', params: { q, city } });

  const tiles: { title: string; icon: Icon; go?: () => void }[] = [
    { title: 'التبني', icon: 'paw', go: openPets },
    { title: 'السوق', icon: 'cart' },
    { title: 'المحلات', icon: 'storefront', go: () => router.navigate({ pathname: '/places', params: { kind: 'shop' } }) },
    { title: 'العيادات', icon: 'medkit', go: () => router.navigate({ pathname: '/places', params: { kind: 'clinic' } }) },
  ];

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView contentContainerStyle={s.page} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Pressable accessibilityRole="button" onPress={() => setShowCities(!showCities)} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <Ionicons name="location" size={20} color={t.primary} />
            <Text style={{ fontFamily: font.heading, fontSize: 17, color: t.text }}>{city || 'كل الأردن'}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="حسابي" onPress={() => router.navigate('/account')}>
            <Ionicons name="person-circle" size={36} color={t.primary} />
          </Pressable>
        </View>
        {showCities && <Chips options={CITIES} value={city} onChange={(c) => { setCity(c); setShowCities(false); }} all="كل الأردن" />}
        <Input icon="search" label="ابحث عن حيوان..." value={q} onChangeText={setQ} returnKeyType="search" onSubmitEditing={openPets} />

        <View style={{ flexDirection: 'row', backgroundColor: '#3C4A23', borderRadius: 22, overflow: 'hidden', height: 160 }}>
          <View style={{ flex: 1, padding: 16, justifyContent: 'center', gap: 12, alignItems: 'flex-start' }}>
            <Text style={{ color: '#fff', fontFamily: font.heading, fontSize: 22 }}>{'منزل جديد\nلصديق مخلص'}</Text>
            <Pressable accessibilityRole="button" onPress={openPets} style={{ backgroundColor: t.accent, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 8 }}>
              <Text style={{ color: t.onAccent, fontFamily: font.button }}>تصفّح للتبني</Text>
            </Pressable>
          </View>
          <Image source={require('../../../assets/preview/banner.jpg')} style={{ width: 150, height: 160 }} />
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          {tiles.map((x) => (
            <Pressable key={x.title} accessibilityRole="button" accessibilityState={{ disabled: !x.go }} disabled={!x.go} onPress={x.go}
              style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, borderRadius: 18, backgroundColor: t.card, borderWidth: 1, borderColor: t.line, opacity: x.go ? 1 : 0.45 }}>
              <Ionicons name={x.icon} size={26} color={t.primary} />
              <Text style={{ color: t.text, fontFamily: font.button }}>{x.title}</Text>
              {!x.go && <Text style={{ color: t.muted, fontSize: 11 }}>قريباً</Text>}
            </Pressable>
          ))}
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontFamily: font.heading, fontSize: 19, color: t.text }}>أحدث الحيوانات للتبني</Text>
          <Text accessibilityRole="button" onPress={openPets} style={{ color: t.primary, fontFamily: font.button }}>عرض الكل</Text>
        </View>
        <Message error>{error}</Message>
        {!shown && <ActivityIndicator color={t.primary} />}
        {shown?.length === 0 && <Message>ما في إعلانات لسا.</Message>}
        {[0, 2].map((i) => shown && shown.length > i && (
          <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
            {shown.slice(i, i + 2).map((p) => <PetCard key={p.id} small pet={p} fav={favs.includes(p.id)} onFav={() => toggle(p.id)} />)}
            {shown.length === i + 1 && <View style={{ flex: 1 }} />}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
