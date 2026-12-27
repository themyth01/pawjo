import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Linking, PanResponder, Pressable, View } from 'react-native';
import { Text, tr, rtl } from './i18n';
import { configured, supabase } from './supabase';
import { font, Icon, useTheme } from './ui';

type Ad = { id: string; title: string; subtitle: string; image_url: string; link: string; color?: string; icon?: Icon };
const HOUSE: Ad[] = [
  { id: 'adopt', title: 'منزل جديد لصديق مخلص', subtitle: 'تصفّح للتبني', image_url: '', link: '/pets', color: '#0F5132', icon: 'paw' },
  { id: 'near', title: 'أقرب عيادة بيطرية', subtitle: 'البحث حسب موقعكم', image_url: '', link: '/places?kind=clinic&near=1', color: '#2F6F62', icon: 'location' },
  { id: 'add', title: 'هل لديكم حيوان يحتاج إلى منزل؟', subtitle: 'إضافة إعلان مجاناً', image_url: '', link: '/pets/new', color: '#8A4B22', icon: 'add-circle' },
];

/** شريط الإعلانات: من جدول ads، وإذا فاضي بيعرض إعلانات التطبيق نفسه */
export function Banner({ loggedIn }: { loggedIn: boolean }) {
  const t = useTheme();
  const [ads, setAds] = useState(HOUSE);
  const [page, setPage] = useState(0);
  const count = useRef(ads.length);
  count.current = ads.length;
  const step = (d: number) => setPage((p) => (p + d + count.current) % count.current);
  // سحب يمين/يسار. بدون ScrollView عشان اتجاه RTL ما يخرّب التقليب
  const swipe = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderRelease: (_e, g) => { if (Math.abs(g.dx) > 40) step(g.dx > 0 === rtl ? 1 : -1); },
  })).current;

  useEffect(() => {
    if (!configured) return;
    supabase.from('ads').select('*').order('position').then(({ data }) => { if (data?.length) { setAds(data as Ad[]); setPage(0); } });
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => step(1), 5000);
    return () => clearTimeout(timer);
  }, [page, ads.length]);
  const a = ads[page] ?? ads[0];

  const open = (link: string) => {
    if (link.startsWith('https://')) Linking.openURL(link).catch(() => {});
    else if (link) router.push((link === '/pets/new' && !loggedIn ? '/auth?mode=login' : link) as never);
  };

  return (
    <View style={{ gap: 6 }} {...swipe.panHandlers}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${a.title}. ${a.subtitle}`} onPress={() => open(a.link)}
        style={{ height: 140, borderRadius: 22, overflow: 'hidden', backgroundColor: a.color ?? t.hero, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 10 }}>
        {!!a.image_url && <Image source={{ uri: a.image_url }} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} resizeMode="cover" />}
        <View style={{ flex: 1, gap: 10, alignItems: 'flex-start' }}>
          <Text numberOfLines={2} style={{ color: '#fff', fontFamily: font.heading, fontSize: 21 }}>{a.title}</Text>
          {!!a.subtitle && <Text style={{ color: t.onAccent, backgroundColor: t.accent, fontFamily: font.button, borderRadius: 12, overflow: 'hidden', paddingHorizontal: 14, paddingVertical: 6 }}>{a.subtitle}</Text>}
        </View>
        {!!a.icon && <Ionicons name={a.icon} size={76} color="#ffffff55" />}
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }}>
        {ads.map((x, i) => <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={tr`إعلان ${i + 1}`} hitSlop={8} onPress={() => setPage(i)} style={{ width: i === page ? 18 : 7, height: 7, borderRadius: 4, backgroundColor: i === page ? t.primary : t.line }} />)}
      </View>
    </View>
  );
}
