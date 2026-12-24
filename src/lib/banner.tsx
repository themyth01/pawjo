import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, ScrollViewInstance, Text, View } from 'react-native';
import { configured, supabase } from './supabase';
import { font, Icon, useTheme } from './ui';

type Ad = { id: string; title: string; subtitle: string; image_url: string; link: string; color?: string; icon?: Icon };
const HOUSE: Ad[] = [
  { id: 'adopt', title: 'منزل جديد لصديق مخلص', subtitle: 'تصفّح للتبني', image_url: '', link: '/pets', color: '#0F5132', icon: 'paw' },
  { id: 'near', title: 'أقرب عيادة بيطرية', subtitle: 'دوّر حسب موقعك', image_url: '', link: '/places?kind=clinic&near=1', color: '#2F6F62', icon: 'location' },
  { id: 'add', title: 'عندك حيوان بدّه بيت؟', subtitle: 'أضف إعلانك مجاناً', image_url: '', link: '/pets/new', color: '#8A4B22', icon: 'add-circle' },
];

/** شريط الإعلانات: من جدول ads، وإذا فاضي بيعرض إعلانات التطبيق نفسه */
export function Banner({ loggedIn }: { loggedIn: boolean }) {
  const t = useTheme();
  const [ads, setAds] = useState(HOUSE);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    if (!configured) return;
    supabase.from('ads').select('*').order('position').then(({ data }) => { if (data?.length) { setAds(data as Ad[]); setPage(0); } });
  }, []);
  useEffect(() => {
    if (!width || ads.length < 2) return;
    const timer = setTimeout(() => {
      const next = (page + 1) % ads.length;
      scroll.current?.scrollTo({ x: next * width });
      setPage(next);
    }, 5000);
    return () => clearTimeout(timer);
  }, [page, width, ads.length]);

  const open = (link: string) => {
    if (link.startsWith('https://')) Linking.openURL(link).catch(() => {});
    else if (link) router.push((link === '/pets/new' && !loggedIn ? '/auth?mode=login' : link) as never);
  };

  return (
    <View style={{ gap: 6 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView ref={scroll} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setPage(Math.round(Math.abs(e.nativeEvent.contentOffset.x) / (width || 1)) % ads.length)}>
        {ads.map((a) => (
          <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={`${a.title}. ${a.subtitle}`} onPress={() => open(a.link)}
            style={{ width, height: 140, borderRadius: 22, overflow: 'hidden', backgroundColor: a.color ?? '#0F5132', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 10 }}>
            {!!a.image_url && <Image source={{ uri: a.image_url }} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} resizeMode="cover" />}
            <View style={{ flex: 1, gap: 10, alignItems: 'flex-start' }}>
              <Text numberOfLines={2} style={{ color: '#fff', fontFamily: font.heading, fontSize: 21 }}>{a.title}</Text>
              {!!a.subtitle && <Text style={{ color: t.onAccent, backgroundColor: t.accent, fontFamily: font.button, borderRadius: 12, overflow: 'hidden', paddingHorizontal: 14, paddingVertical: 6 }}>{a.subtitle}</Text>}
            </View>
            {!!a.icon && <Ionicons name={a.icon} size={76} color="#ffffff55" />}
          </Pressable>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }}>
        {ads.map((a, i) => <View key={a.id} style={{ width: i === page ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: i === page ? t.primary : t.line }} />)}
      </View>
    </View>
  );
}
