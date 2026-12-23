import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, ScrollView, Text } from 'react-native';
import { Pet, photoUrl, supabase, useSession } from '../../lib/supabase';
import { Button, font, Message, s, useTheme } from '../../lib/ui';

export default function PetDetails() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useSession();
  const [pet, setPet] = useState<Pet | null>();
  const [error, setError] = useState('');
  const [phone, setPhone] = useState('');
  const [wantsContact, setWantsContact] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    supabase.from('pets').select('*').eq('id', id).maybeSingle().then(({ data }) => setPet(data as Pet | null));
  }, [id, session?.user.id]);

  async function contact() {
    if (!session) { setWantsContact(true); router.push('/auth?mode=login'); return; }
    setError('');
    const { data } = await supabase.from('pet_contacts').select('phone').eq('pet_id', id).maybeSingle();
    if (!data) return setError('ما قدرنا نجيب رقم التواصل. جرّب كمان مرة.');
    setPhone(data.phone);
    const url = `https://wa.me/${data.phone}?text=${encodeURIComponent('مرحبا، شفت إعلان ' + pet!.name + ' على PawJo وبدي أتبناه')}`;
    Linking.openURL(url).catch(() => setError('ما قدرنا نفتح واتساب. الرقم ظاهر تحت.'));
  }

  // رجع من تسجيل الدخول: كمّل العملية اللي طلبها
  useEffect(() => {
    if (session && wantsContact && pet) { setWantsContact(false); contact(); }
  }, [session, wantsContact, pet]);

  async function remove() {
    if (!confirmDelete) return setConfirmDelete(true);
    const { data, error } = await supabase.from('pets').delete().eq('id', id).select();
    if (error || !data?.length) return setError('ما انحذف الإعلان. جرّب كمان مرة.');
    if (pet?.photo_path) await supabase.storage.from('pet-photos').remove([pet.photo_path]);
    router.back();
  }

  if (pet === undefined) return <ActivityIndicator color={t.primary} style={{ marginTop: 40 }} />;
  if (!pet) return <Message>الإعلان مش موجود أو انحذف.</Message>;
  return (
    <ScrollView contentContainerStyle={s.page}>
      <Image source={photoUrl(pet.photo_path) ?? require('../../../assets/mark.png')} contentFit={pet.photo_path ? 'cover' : 'contain'} style={{ width: '100%', aspectRatio: 1, borderRadius: 24 }} accessibilityLabel={pet.name} />
      <Text style={{ fontFamily: font.heading, fontSize: 30, color: t.text }}>{pet.name}</Text>
      <Text style={{ color: t.muted, fontSize: 16 }}>{`${pet.type} · ${pet.sex} · ${pet.age} · ${pet.city}`}</Text>
      <Text style={{ color: t.text, fontSize: 16 }}>{pet.description}</Text>
      {session?.user.id === pet.owner
        ? <Button title={confirmDelete ? 'اضغط مرة ثانية للحذف' : 'تم التبني / حذف الإعلان'} kind="secondary" onPress={remove} />
        : <Button title="تواصل على واتساب" onPress={contact} />}
      {!!phone && <Text selectable style={{ color: t.text, textAlign: 'center' }}>{'\u200E+' + phone}</Text>}
      <Message error>{error}</Message>
    </ScrollView>
  );
}
