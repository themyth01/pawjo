import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { ReactNode, useEffect, useState } from 'react';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { ActivityIndicator, Linking, ScrollView, View } from 'react-native';
import { Text, tr } from '../../lib/i18n';
import { KINDS, usePlaces } from '../../lib/data';
import { upload, useWatermark } from '../../lib/media';
import { photoUrl, supabase, useSession } from '../../lib/supabase';
import { Button, font, Icon, Message, s, Stars, useTheme } from '../../lib/ui';

export default function PlaceDetails() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { places, error } = usePlaces();
  const [problem, setProblem] = useState('');
  const p = places?.find((x) => x.id === id);
  const session = useSession();
  const me = session?.user.id;
  const { stamp, stage } = useWatermark();
  const [mine, setMine] = useState(0);
  const [score, setScore] = useState<{ rating_avg: number | null; rating_count: number }>();
  const [photos, setPhotos] = useState<string[]>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (me && p && !p.id.startsWith('s')) supabase.from('place_ratings').select('stars').eq('rater', me).eq('target', id).maybeSingle().then(({ data }) => setMine(data?.stars ?? 0));
  }, [me, p?.id]);

  async function rate(stars: number) {
    if (id.startsWith('s')) return setProblem('هذا مكان تجريبي ولا يمكن تقييمه.');
    if (!me) return router.push('/auth?mode=login');
    const { error } = await supabase.from('place_ratings').upsert({ rater: me, target: id, stars }, { onConflict: 'rater,target' });
    if (error) return setProblem('تعذر حفظ التقييم.');
    setProblem(''); setMine(stars);
    const { data } = await supabase.from('places').select('rating_avg,rating_count').eq('id', id).single();
    if (data) setScore(data);
  }

  async function addPhotos(current: string[]) {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 8 - current.length, quality: 0.8 });
    if (r.canceled) return;
    setBusy(true); setProblem('');
    try {
      const next = [...current];
      for (const [i, a] of r.assets.entries()) next.push(await upload(me!, await stamp(a), 'image/jpeg', i));
      const { error } = await supabase.rpc('set_place_photos', { p_id: id, p_photos: next.slice(0, 8) });
      if (error) throw error;
      setPhotos(next.slice(0, 8));
    } catch {
      setProblem('تعذر رفع الصور.');
    } finally {
      setBusy(false);
    }
  }

  if (!places) return <ActivityIndicator color={t.primary} style={{ marginTop: 40 }} />;
  if (!p) return <Message>{error || 'المكان غير موجود.'}</Message>;
  const gallery = photos ?? p.photos ?? [];
  const avg = Number((score ?? p).rating_avg ?? 0);
  const count = (score ?? p).rating_count ?? 0;

  const open = (url: string) => Linking.openURL(url).catch(() => setProblem('تعذر فتح الرابط.'));
  const map = p.maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([p.name, p.address, p.city, 'الأردن'].join(' '))}`;
  const card = (title: string, icon: Icon, body: ReactNode) => (
    <View style={{ backgroundColor: t.card, borderRadius: 20, borderWidth: 1, borderColor: t.line, padding: 16, gap: 8, alignItems: 'flex-start' }}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Ionicons name={icon} size={20} color={t.primary} />
        <Text style={{ fontFamily: font.heading, fontSize: 17, color: t.text }}>{title}</Text>
      </View>
      {body}
    </View>
  );
  const line = (text: string) => <Text style={{ color: t.text, fontSize: 16, lineHeight: 26 }}>{`\u200F${text}`}</Text>;

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.page}>
      <View style={{ alignItems: 'center', gap: 6, backgroundColor: t.hero, borderRadius: 24, padding: 24 }}>
        <Ionicons name={KINDS[p.kind].icon} size={52} color="#F9F5EB" />
        <Text style={{ fontFamily: font.heading, fontSize: 24, color: '#F9F5EB', textAlign: 'center' }}>{p.name}</Text>
        <Text style={{ color: '#F9F5EB' }}>{KINDS[p.kind].one}</Text>
      </View>
      {stage}
      {gallery.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
          {gallery.map((x) => <Image key={x} source={photoUrl(x)} transition={200} style={{ width: 220, height: 160, borderRadius: 18 }} accessibilityLabel={tr`صورة من ${p.name}`} />)}
        </ScrollView>
      )}
      {!!me && p.owner === me && gallery.length < 8 && <Button title="إضافة صور للمكان" kind="secondary" busy={busy} onPress={() => addPhotos(gallery)} />}
      {card('التقييم', 'star', (
        <View style={{ alignSelf: 'stretch', alignItems: 'center', gap: 8 }}>
          <Text style={{ color: t.muted }}>{count ? tr`\u200F${avg.toFixed(1)} من 5 (${count} مقيّم)` : 'لا توجد تقييمات بعد'}</Text>
          <Stars value={mine} onPick={rate} />
        </View>
      ))}
      {!!p.about && card('نبذة', 'information-circle', line(p.about))}
      {p.services.length > 0 && card(p.kind === 'shop' ? 'المتوفر' : 'الخدمات', 'list', (
        <View style={s.chips}>
          {p.services.map((x) => <Text key={x} style={[s.chip, { color: t.text, borderColor: t.line }]}>{x}</Text>)}
        </View>
      ))}
      {p.price_from != null && card(KINDS[p.kind].fee, 'pricetag', line(tr`تبدأ من ${p.price_from} د.أ`))}
      {!!p.hours && card('الدوام', 'time', line(p.hours))}
      {card('الموقع', 'location', (
        <>
          {line([p.city, p.address].filter(Boolean).map((x) => tr(x!)).join(' • '))}
          <Button title="فتح على الخريطة" kind="secondary" onPress={() => open(map)} style={{ alignSelf: 'stretch' }} />
        </>
      ))}
      {card('رقم التواصل', 'call', p.phone ? (
        <>
          <Text selectable style={{ color: t.text, fontSize: 18 }}>{`\u200E${p.phone}`}</Text>
          <Button title="اتصال" onPress={() => open(`tel:${p.phone}`)} style={{ alignSelf: 'stretch' }} />
        </>
      ) : line('لا يوجد رقم مسجّل.'))}
      <Message error>{problem}</Message>
    </ScrollView>
  );
}
