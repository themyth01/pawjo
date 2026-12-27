import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { Text } from '../lib/i18n';
import { PetRow } from '../lib/cards';
import { useFavorites, usePets } from '../lib/data';
import { useSession } from '../lib/supabase';
import { Button, Chips, font, Message, s, useTheme } from '../lib/ui';

export const STATUS: Record<string, string> = { pending: 'قيد المراجعة', approved: 'منشور', rejected: 'مرفوض' };
const TABS = ['الحالية', 'الأرشيف'];

export default function MyAds() {
  const t = useTheme();
  const session = useSession();
  const { all, error } = usePets();
  const { favs, toggle } = useFavorites();
  const [tab, setTab] = useState(TABS[0]);
  const items = session ? all?.filter((p) => p.owner === session.user.id && !!p.archived === (tab === TABS[1])) : [];
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.page}>
      <Button title="إضافة إعلان" onPress={() => router.push(session ? '/pets/new' : '/auth?mode=login')} />
      <Chips options={TABS} value={tab} onChange={setTab} />
      <Message error>{error}</Message>
      {!items && <ActivityIndicator color={t.primary} />}
      {items?.length === 0 && <Message>{!session ? 'يرجى تسجيل الدخول لعرض إعلاناتكم.' : tab === TABS[1] ? 'الأرشيف فارغ.' : 'لا توجد إعلانات.'}</Message>}
      {items?.map((p) => (
        <View key={p.id} style={{ gap: 4 }}>
          <Text style={{ color: p.status === 'rejected' ? t.error : t.primary, fontFamily: font.button }}>{p.archived ? 'مؤرشف' : STATUS[p.status]}</Text>
          <PetRow pet={p} fav={favs.includes(p.id)} onFav={() => toggle(p.id)} />
        </View>
      ))}
    </ScrollView>
  );
}
