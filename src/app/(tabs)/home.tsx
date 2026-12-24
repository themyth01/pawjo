import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banner } from '../../lib/banner';
import { PetCard } from '../../lib/cards';
import { useFavorites, usePets } from '../../lib/data';
import { useMessages } from '../../lib/messages';
import { useSession } from '../../lib/supabase';
import { Chips, CITIES, font, Icon, Input, Message, s, useTheme } from '../../lib/ui';

export default function Home() {
  const t = useTheme();
  const { pets, error, load } = usePets();
  const { favs, toggle } = useFavorites();
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [showCities, setShowCities] = useState(false);
  const session = useSession();
  const { unread } = useMessages();
  const shown = pets?.filter((p) => !city || p.city === city).slice(0, 4);
  const openPets = () => router.navigate({ pathname: '/pets', params: { city } });
  const search = () => router.push({ pathname: '/search', params: { q } });
  const actions: { label: string; icon: Icon; url: '/favorites' | '/notifications' | '/messages'; badge?: number }[] = [
    { label: 'مفضلتي', icon: 'heart-outline', url: '/favorites' },
    { label: 'الإشعارات', icon: 'notifications-outline', url: '/notifications', badge: unread },
    { label: 'الرسائل', icon: 'chatbubbles-outline', url: '/messages', badge: unread },
  ];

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
          <View style={{ flexDirection: 'row', gap: 16 }}>
            {actions.map((x) => (
              <Pressable key={x.url} accessibilityRole="button" accessibilityLabel={x.badge ? `${x.label}، ${x.badge} جديد` : x.label} onPress={() => router.push(x.url)} hitSlop={8}>
                <Ionicons name={x.icon} size={27} color={t.primary} />
                {!!x.badge && <Text style={{ position: 'absolute', top: -6, right: -8, minWidth: 18, textAlign: 'center', backgroundColor: '#D93A2B', color: '#fff', fontSize: 11, borderRadius: 9, overflow: 'hidden', paddingHorizontal: 4 }}>{x.badge}</Text>}
              </Pressable>
            ))}
          </View>
        </View>
        {showCities && <Chips options={CITIES} value={city} onChange={(c) => { setCity(c); setShowCities(false); }} all="كل الأردن" />}
        <Input icon="search" label="ابحث عن أي إشي..." value={q} onChangeText={setQ} returnKeyType="search" onSubmitEditing={search} />
        <Banner loggedIn={!!session} />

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

        <Pressable accessibilityRole="button" onPress={() => router.navigate({ pathname: '/places', params: { kind: '', near: '1' } })}
          style={{ flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 18, borderWidth: 1.5, borderColor: t.primary }}>
          <Ionicons name="navigate" size={20} color={t.primary} />
          <Text style={{ color: t.primary, fontFamily: font.button, fontSize: 16 }}>عيادات ومحلات قريبة مني</Text>
        </Pressable>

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
