import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Drawer } from '../../lib/drawer';
import { Banner } from '../../lib/banner';
import { PetCard } from '../../lib/cards';
import { useFavorites, usePets } from '../../lib/data';
import { useMessages } from '../../lib/messages';
import { useSession } from '../../lib/supabase';
import { font, Icon, Input, Message, s, useTheme } from '../../lib/ui';

export default function Home() {
  const t = useTheme();
  const { pets, error, load } = usePets();
  const { favs, toggle } = useFavorites();
  const [q, setQ] = useState('');
  const [menu, setMenu] = useState(false);
  const session = useSession();
  const { unread } = useMessages();
  const shown = pets?.slice(0, 4);
  const openPets = () => router.navigate('/pets');
  const search = () => router.push({ pathname: '/search', params: { q } });
  const actions: { label: string; icon: Icon; url: '/favorites' | '/notifications' | '/my-ads'; badge?: number }[] = [
    { label: 'مفضلتي', icon: 'heart-outline', url: '/favorites' },
    { label: 'الإشعارات', icon: 'notifications-outline', url: '/notifications', badge: unread },
    { label: 'إعلاناتي', icon: 'megaphone-outline', url: '/my-ads' },
  ];

  const tiles: { title: string; icon: Icon; go: () => void }[] = [
    { title: 'التبني', icon: 'paw', go: openPets },
    { title: 'المحلات', icon: 'storefront', go: () => router.navigate({ pathname: '/places', params: { kind: 'shop' } }) },
    { title: 'العيادات', icon: 'medkit', go: () => router.navigate({ pathname: '/places', params: { kind: 'clinic' } }) },
    { title: 'التدريب', icon: 'ribbon', go: () => router.navigate({ pathname: '/places', params: { kind: 'training' } }) },
  ];

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <ScrollView contentContainerStyle={s.page} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Pressable accessibilityRole="button" accessibilityLabel="القائمة" onPress={() => setMenu(true)} hitSlop={8}>
            <Ionicons name="menu" size={32} color={t.primary} />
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
        <Input icon="search" label="ابحث في التطبيق..." value={q} onChangeText={setQ} returnKeyType="search" onSubmitEditing={search} />
        <Banner loggedIn={!!session} />

        <View style={{ flexDirection: 'row', gap: 10 }}>
          {tiles.map((x) => (
            <Pressable key={x.title} accessibilityRole="button" onPress={x.go}
              style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, borderRadius: 18, backgroundColor: t.card, borderWidth: 1, borderColor: t.line }}>
              <Ionicons name={x.icon} size={26} color={t.primary} />
              <Text style={{ color: t.text, fontFamily: font.button }}>{x.title}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable accessibilityRole="button" onPress={() => router.navigate({ pathname: '/places', params: { kind: '', near: '1' } })}
          style={{ flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 18, borderWidth: 1.5, borderColor: t.primary }}>
          <Ionicons name="navigate" size={20} color={t.primary} />
          <Text style={{ color: t.primary, fontFamily: font.button, fontSize: 16 }}>العيادات والمحلات القريبة مني</Text>
        </Pressable>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontFamily: font.heading, fontSize: 19, color: t.text }}>أحدث الحيوانات للتبني</Text>
          <Text accessibilityRole="button" onPress={openPets} style={{ color: t.primary, fontFamily: font.button }}>عرض الكل</Text>
        </View>
        <Message error>{error}</Message>
        {!shown && <ActivityIndicator color={t.primary} />}
        {shown?.length === 0 && <Message>لا توجد إعلانات حالياً.</Message>}
        {[0, 2].map((i) => shown && shown.length > i && (
          <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
            {shown.slice(i, i + 2).map((p) => <PetCard key={p.id} small pet={p} fav={favs.includes(p.id)} onFav={() => toggle(p.id)} />)}
            {shown.length === i + 1 && <View style={{ flex: 1 }} />}
          </View>
        ))}
      </ScrollView>
      <Drawer open={menu} onClose={() => setMenu(false)} />
    </SafeAreaView>
  );
}
