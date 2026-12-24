import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { PetCard } from '../../lib/cards';
import { useFavorites, usePets } from '../../lib/data';
import { supabase, useSession } from '../../lib/supabase';
import { Button, font, Message, s, useTheme } from '../../lib/ui';

export default function Account() {
  const t = useTheme();
  const session = useSession();
  const { pets } = usePets();
  const { favs, toggle } = useFavorites();
  const list = (title: string, items: typeof pets, empty: string) => (
    <View style={{ gap: 10 }}>
      <Text style={{ fontFamily: font.heading, fontSize: 19, color: t.text }}>{title}</Text>
      {items?.length ? items.map((p) => <PetCard key={p.id} pet={p} fav={favs.includes(p.id)} onFav={() => toggle(p.id)} />) : <Message>{empty}</Message>}
    </View>
  );
  return (
    <ScrollView contentContainerStyle={s.page}>
      {session
        ? <Text style={{ color: t.text, textAlign: 'center' }}>{session.user.user_metadata?.name || session.user.email}</Text>
        : <Button title="تسجيل الدخول / إنشاء حساب" onPress={() => router.push('/auth?mode=login')} />}
      {session && list('إعلاناتي', pets?.filter((p) => p.owner === session.user.id), 'ما عندك إعلانات.')}
      {list('مفضلتي', pets?.filter((p) => favs.includes(p.id)), 'اضغط على القلب بأي إعلان ليظهر هون.')}
      <Button title="الشروط والخصوصية" kind="link" onPress={() => router.push('/terms')} />
      {session && <Button title="تسجيل الخروج" kind="secondary" onPress={() => supabase.auth.signOut()} />}
    </ScrollView>
  );
}
