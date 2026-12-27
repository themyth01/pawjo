import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { Text, tr } from '../../lib/i18n';
import { PetRow } from '../../lib/cards';
import { useFavorites } from '../../lib/data';
import { memberSince, Rating, useProfile } from '../../lib/profile';
import { Pet, supabase, useSession } from '../../lib/supabase';
import { Button, Card, font, Message, s, Stars, useTheme } from '../../lib/ui';

export default function User() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useSession();
  const me = session?.user.id;
  const { profile, load } = useProfile(id);
  const { favs, toggle } = useFavorites();
  const [ads, setAds] = useState<Pet[]>([]);
  const [canRate, setCanRate] = useState(false);
  const [mine, setMine] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!profile) return;
    supabase.from('pets').select('*').eq('owner', id).eq('status', 'approved').eq('archived', false).order('created_at', { ascending: false })
      .then(({ data }) => setAds((data as Pet[] | null) ?? []));
  }, [profile?.id]);
  useEffect(() => {
    if (!me || me === id) return;
    supabase.rpc('can_rate', { p_target: id }).then(({ data }) => setCanRate(!!data));
    supabase.from('ratings').select('stars').eq('rater', me).eq('target', id).maybeSingle().then(({ data }) => setMine(data?.stars ?? 0));
  }, [me, id]);

  async function rate(stars: number) {
    setError('');
    const { error } = await supabase.from('ratings').upsert({ rater: me, target: id, stars }, { onConflict: 'rater,target' });
    if (error) return setError('تعذر حفظ التقييم. يرجى المحاولة مرة أخرى.');
    setMine(stars); load();
  }

  if (profile === undefined) return <ActivityIndicator color={t.primary} style={{ marginTop: 40 }} />;
  if (!profile) return <Message>الحساب غير متاح.</Message>;
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.page}>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Ionicons name="person-circle" size={96} color={t.primary} />
        <Text style={{ fontFamily: font.heading, fontSize: 24, color: t.text }}>{profile.name || 'مستخدم'}</Text>
        <Rating profile={profile} />
        <Text style={{ color: t.muted }}>{tr`\u200F${memberSince(profile.created_at)} • ${ads.length} إعلان`}</Text>
      </View>
      {me !== id && (
        <Card title="تقييمك" icon="star">
          {canRate
            ? <View style={{ alignItems: 'center' }}><Stars value={mine} onPick={rate} /></View>
            : <Message>يمكنك التقييم بعد تبادل الرسائل مع هذا المستخدم من خلال أحد الإعلانات.</Message>}
          <Message error>{error}</Message>
        </Card>
      )}
      <Text style={{ fontFamily: font.heading, fontSize: 19, color: t.text }}>الإعلانات</Text>
      {!ads.length && <Message>لا توجد إعلانات منشورة.</Message>}
      {ads.map((p) => <PetRow key={p.id} pet={p} fav={favs.includes(p.id)} onFav={() => toggle(p.id)} />)}
      {me !== id && <Button title="الإبلاغ عن هذا المستخدم" kind="link" onPress={() => router.push(`/support?user=${id}`)} />}
    </ScrollView>
  );
}
