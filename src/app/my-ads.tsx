import { router } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { PetRow } from '../lib/cards';
import { useFavorites, usePets } from '../lib/data';
import { useSession } from '../lib/supabase';
import { Button, font, Message, s, useTheme } from '../lib/ui';

export const STATUS: Record<string, string> = { pending: 'قيد المراجعة', approved: 'منشور', rejected: 'مرفوض' };

export default function MyAds() {
  const t = useTheme();
  const session = useSession();
  const { pets, error } = usePets();
  const { favs, toggle } = useFavorites();
  const items = session ? pets?.filter((p) => p.owner === session.user.id) : [];
  return (
    <ScrollView contentContainerStyle={s.page}>
      <Button title="أضف إعلان" onPress={() => router.push(session ? '/pets/new' : '/auth?mode=login')} />
      <Message error>{error}</Message>
      {!items && <ActivityIndicator color={t.primary} />}
      {items?.length === 0 && <Message>{session ? 'ما عندك إعلانات.' : 'سجّل دخولك لتشوف إعلاناتك.'}</Message>}
      {items?.map((p) => (
        <View key={p.id} style={{ gap: 4 }}>
          <Text style={{ color: p.status === 'rejected' ? t.error : t.primary, fontFamily: font.button }}>{STATUS[p.status]}</Text>
          <PetRow pet={p} fav={favs.includes(p.id)} onFav={() => toggle(p.id)} />
        </View>
      ))}
    </ScrollView>
  );
}
