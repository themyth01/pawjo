import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { petImage, petImages, SAMPLE_PETS, useFavorites } from '../../lib/data';
import { configured, Pet, supabase, useSession } from '../../lib/supabase';
import { Button, font, Message, s, useTheme } from '../../lib/ui';

export default function PetDetails() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useSession();
  const { favs, toggle } = useFavorites();
  const [pet, setPet] = useState<Pet | null>();
  const [photo, setPhoto] = useState(0);
  const [error, setError] = useState('');
  const [phone, setPhone] = useState('');
  const [pending, setPending] = useState<'wa' | 'tel' | 'chat'>();
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!configured) return setPet(SAMPLE_PETS.find((p) => p.id === id) ?? null);
    supabase.from('pets').select('*').eq('id', id).maybeSingle().then(({ data }) => setPet(data as Pet | null));
  }, [id, session?.user.id]);

  async function contact(via: 'wa' | 'tel' | 'chat') {
    if (!configured) return setError('هاد إعلان مثال، ما إله رقم تواصل.');
    if (!session) { setPending(via); router.push('/auth?mode=login'); return; }
    setError('');
    if (via === 'chat') { if (session.user.id !== pet!.owner) router.push(`/chat/${id}?with=${pet!.owner}`); return; }
    const { data: number, error: failed } = await supabase.rpc('get_contact', { p_pet: id });
    if (failed?.message.includes('rate_limit')) return setError('وصلت حد أرقام التواصل لليوم. جرّب بكرا أو ابعت رسالة داخل التطبيق.');
    if (!number) return setError('ما قدرنا نجيب رقم التواصل. جرّب كمان مرة.');
    const data = { phone: number as string };
    setPhone(data.phone);
    const url = via === 'tel' ? `tel:+${data.phone}`
      : `https://wa.me/${data.phone}?text=${encodeURIComponent('مرحبا، شفت إعلان ' + pet!.name + ' على PawJo وبدي أتبناه')}`;
    Linking.openURL(url).catch(() => setError('ما قدرنا نفتح التطبيق. الرقم ظاهر تحت.'));
  }

  // رجع من تسجيل الدخول: كمّل العملية اللي طلبها
  useEffect(() => {
    if (session && pending && pet) { setPending(undefined); contact(pending); }
  }, [session, pending, pet]);

  async function remove() {
    if (!confirmDelete) return setConfirmDelete(true);
    const { data, error } = await supabase.from('pets').delete().eq('id', id).select();
    if (error || !data?.length) return setError('ما انحذف الإعلان. جرّب كمان مرة.');
    const files = [pet!.photo_path, ...(pet!.extra_photos ?? [])].filter(Boolean) as string[];
    if (files.length) await supabase.storage.from('pet-photos').remove(files);
    router.back();
  }

  if (pet === undefined) return <ActivityIndicator color={t.primary} style={{ marginTop: 40 }} />;
  if (!pet) return <Message>الإعلان مش موجود أو انحذف.</Message>;
  const images = petImages(pet);
  const badges = [pet.healthy && 'صحة جيدة', pet.vaccinated && 'مطعّم', pet.neutered && 'معقّم'].filter(Boolean) as string[];
  const fav = favs.includes(pet.id);
  const round = { backgroundColor: '#fff', borderRadius: 22, padding: 9 } as const;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.page}>
        <View>
          <Image source={images[photo] ?? petImage(pet)} contentFit={images.length ? 'cover' : 'contain'} style={{ width: '100%', aspectRatio: 1.2, borderRadius: 24 }} accessibilityLabel={pet.name} />
          <Pressable accessibilityRole="button" accessibilityLabel={fav ? 'إزالة من المفضلة' : 'أضف للمفضلة'} onPress={() => toggle(pet.id)} style={[round, { position: 'absolute', top: 10, right: 10 }]}>
            <Ionicons name={fav ? 'heart' : 'heart-outline'} size={22} color={fav ? '#D93A2B' : '#0F5132'} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="مشاركة" onPress={() => Share.share({ message: `${pet.name} (${pet.age}، ${pet.city}) متاح للتبني على PawJo` }).catch(() => setError('المشاركة مش متاحة هون.'))} style={[round, { position: 'absolute', top: 10, left: 10 }]}>
            <Ionicons name="share-social" size={22} color="#0F5132" />
          </Pressable>
        </View>
        {images.length > 1 && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {images.map((src, i) => (
              <Pressable key={i} accessibilityRole="button" accessibilityLabel={`صورة ${i + 1}`} onPress={() => setPhoto(i)} style={{ borderWidth: 2, borderRadius: 14, borderColor: i === photo ? t.primary : 'transparent' }}>
                <Image source={src} style={{ width: 56, height: 56, borderRadius: 12 }} />
              </Pressable>
            ))}
          </View>
        )}
        <Text style={{ fontFamily: font.heading, fontSize: 28, color: t.text }}>{pet.name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Ionicons name="location" size={15} color={t.muted} />
          <Text style={{ color: t.muted, fontSize: 16 }}>{`\u200F${pet.age} • ${pet.sex} • ${pet.city}`}</Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {badges.map((b) => <Text key={b} style={{ color: t.primary, fontFamily: font.button, backgroundColor: t.card, borderWidth: 1, borderColor: t.line, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6 }}>{b}</Text>)}
        </View>
        <Text style={{ fontFamily: font.heading, fontSize: 18, color: t.text }}>وصف الحيوان</Text>
        <Text style={{ color: t.text, fontSize: 16, lineHeight: 26 }}>{pet.description}</Text>
        {!!phone && <Text selectable style={{ color: t.text, textAlign: 'center' }}>{'\u200E+' + phone}</Text>}
        <Message error>{error}</Message>
        {session?.user.id !== pet.owner && <Text accessibilityRole="link" onPress={() => router.push(`/support?pet=${configured ? pet.id : ''}`)} style={{ color: t.muted, textAlign: 'center', textDecorationLine: 'underline' }}>بلّغ عن هذا الإعلان</Text>}
      </ScrollView>
      <View style={[s.page, { flexDirection: 'row', paddingVertical: 12, gap: 10 }]}>
        {session && session.user.id === pet.owner
          ? <Button title={confirmDelete ? 'اضغط مرة ثانية للحذف' : 'تم التبني / حذف الإعلان'} kind="secondary" onPress={remove} style={{ flex: 1 }} />
          : <>
              <Pressable accessibilityRole="button" accessibilityLabel="اتصال" onPress={() => contact('tel')} style={{ width: 50, height: 50, borderRadius: 25, borderWidth: 1.5, borderColor: t.primary, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="call" size={22} color={t.primary} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="رسالة داخل التطبيق" onPress={() => contact('chat')} style={{ width: 50, height: 50, borderRadius: 25, borderWidth: 1.5, borderColor: t.primary, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="chatbubble-ellipses" size={22} color={t.primary} />
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => contact('wa')} style={{ flex: 1, height: 50, borderRadius: 16, backgroundColor: t.accent, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="paw" size={20} color={t.onAccent} />
                <Text style={{ color: t.onAccent, fontFamily: font.button, fontSize: 17 }}>طلب تبني</Text>
              </Pressable>
            </>}
      </View>
    </View>
  );
}
