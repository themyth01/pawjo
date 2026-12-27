import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';
import { Text, tr } from '../../lib/i18n';
import { CityPicker } from '../../lib/cities';
import { Kind, KINDS } from '../../lib/data';
import { upload, useWatermark } from '../../lib/media';
import { configured, supabase, useSession } from '../../lib/supabase';
import { Tiles, Wizard } from '../../lib/steps';
import { Button, Card, Chips, CITIES, Input, Message, useTheme } from '../../lib/ui';

const STEPS = ['نوع المكان', 'العنوان', 'التواصل والدوام', 'الخدمات والصور'];
const SERVICES: Record<Kind, string[]> = {
  clinic: ['فحص', 'تطعيم', 'تعقيم', 'جراحة', 'أشعة', 'تحاليل', 'زيارات منزلية', 'طوارئ'],
  shop: ['طعام', 'رمل قطط', 'ألعاب', 'أقفاص', 'إكسسوارات', 'أدوية', 'توصيل'],
  training: ['طاعة أساسية', 'تعديل السلوك', 'تدريب حراسة', 'تدريب الجراء', 'تدريب منزلي'],
  service: ['استحمام وقص شعر', 'فندقة حيوانات', 'رعاية يومية', 'نقل حيوانات', 'تصوير'],
};
const HOURS = ['يومياً، 9 ص – 9 م', 'السبت – الخميس، 10 ص – 8 م', 'على مدار 24 ساعة'];
const TYPES_OF_PLACE = (Object.keys(KINDS) as Kind[]).map((k) => [k, KINDS[k].one, KINDS[k].icon] as [Kind, string, typeof KINDS[Kind]['icon']]);

export default function NewPlace() {
  const t = useTheme();
  const session = useSession();
  const { stamp, stage } = useWatermark();
  const [f, setF] = useState({ kind: 'clinic' as Kind, name: '', city: CITIES[0], area: '', address: '', maps: '', phone: '', hours: '', price: '', about: '' });
  const [services, setServices] = useState<string[]>([]);
  const [photos, setPhotos] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [spot, setSpot] = useState<{ lat: number; lng: number }>();
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));

  if (session === null) return <Redirect href="/auth?mode=login" />;

  const digits = (v: string) => v.replace(/[٠-٩]/g, (c) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/[\s-]/g, '');
  function check(i: number) {
    if (i === 0 && f.name.trim().length < 2) return 'يرجى إدخال اسم المكان.';
    if (i === 1 && !f.address.trim()) return 'يرجى إدخال العنوان: الشارع أو أقرب معلم.';
    if (i === 1 && f.maps.trim() && !f.maps.trim().startsWith('https://')) return 'رابط الخريطة يجب أن يبدأ بـ https://';
    // أرقام المحلات ممكن تكون أرضية، فما بنشترط 07
    if (i === 2 && !/^\+?\d{8,14}$/.test(digits(f.phone))) return 'يرجى إدخال رقم هاتف صحيح.';
    if (i === 3 && f.price && !(Number(digits(f.price)) >= 0 && Number(digits(f.price)) < 100000)) return 'السعر رقم فقط، مثل 10.';
    return '';
  }

  async function locate() {
    setError('');
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) return void (Platform.OS !== 'web' && Linking.openSettings());
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setSpot({ lat: coords.latitude, lng: coords.longitude });
    } catch {
      setError('تعذر تحديد الموقع.');
    }
  }

  async function pick() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 8 - photos.length, quality: 0.8 });
    if (!r.canceled) setPhotos((o) => [...o, ...r.assets].slice(0, 8));
  }

  async function next() {
    const problem = check(step);
    setError(problem);
    if (problem) return;
    if (step < STEPS.length - 1) return setStep(step + 1);
    if (!configured) return setError('نسخة معاينة: التطبيق غير مرتبط بقاعدة البيانات بعد.');
    setBusy(true);
    const paths: string[] = [];
    try {
      for (const [i, a] of photos.entries()) paths.push(await upload(session!.user.id, await stamp(a), 'image/jpeg', i));
      const { error } = await supabase.from('places').insert({
        kind: f.kind, name: f.name.trim(), city: f.city, area: f.area, address: f.address.trim(), maps_url: f.maps.trim(),
        phone: digits(f.phone), hours: f.hours.trim(), about: f.about.trim(), services, price_from: f.price ? Number(digits(f.price)) : null,
        photos: paths, lat: spot?.lat ?? null, lng: spot?.lng ?? null, owner: session!.user.id, status: 'pending',
      });
      if (error) throw error;
      setDone(true);
    } catch (e) {
      if (paths.length) await supabase.storage.from('pet-photos').remove(paths);
      setError((e as Error).message?.includes('rate_limit') ? 'لديكم 3 طلبات قيد المراجعة. يرجى انتظار الموافقة عليها.' : 'تعذر إرسال الطلب. يرجى التحقق من الاتصال.');
    } finally {
      setBusy(false);
    }
  }

  if (done) return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, padding: 30 }}>
      <Ionicons name="checkmark-circle" size={80} color={t.primary} />
      <Message>تم استلام طلبكم. سيظهر المكان للجميع بعد مراجعته.</Message>
      <Button title="تم" onPress={() => router.back()} />
    </View>
  );

  return (
    <>
      {stage}
      <Wizard titles={STEPS} step={step} error={error} busy={busy} submit="إرسال للمراجعة" onBack={() => { setError(''); setStep(step - 1); }} onNext={next}>
        {step === 0 && (
          <>
            <Tiles options={TYPES_OF_PLACE} value={f.kind} onChange={(kind) => { setF((o) => ({ ...o, kind })); setServices([]); }} />
            <Input label="اسم المكان" value={f.name} onChangeText={set('name')} maxLength={60} />
          </>
        )}
        {step === 1 && (
          <>
            <Card title="المدينة والمنطقة" icon="location">
              <CityPicker allowAll={false} city={f.city} area={f.area} onCity={set('city')} onArea={set('area')} />
            </Card>
            <Input label="العنوان" placeholder="الشارع وأقرب معلم" value={f.address} onChangeText={set('address')} maxLength={120} />
            <Button title={spot ? '✓ تم حفظ موقع المكان' : 'استخدم موقعي الحالي (وأنت داخل المكان)'} kind="secondary" onPress={locate} />
            <Input label="رابط خرائط Google (اختياري)" value={f.maps} onChangeText={set('maps')} maxLength={300} autoCapitalize="none" keyboardType="url" />
          </>
        )}
        {step === 2 && (
          <>
            <Input label="رقم الهاتف (يظهر للجميع)" value={f.phone} onChangeText={set('phone')} maxLength={16} keyboardType="phone-pad" />
            <Card title="ساعات الدوام" icon="time">
              <Chips options={HOURS} value={f.hours} onChange={set('hours')} />
              <Input label="أو إدخالها يدوياً" value={f.hours} onChangeText={set('hours')} maxLength={80} />
            </Card>
            <Input label={tr`${tr(KINDS[f.kind].fee)} تبدأ من (د.أ، اختياري)`} value={f.price} onChangeText={set('price')} maxLength={6} keyboardType="decimal-pad" />
          </>
        )}
        {step === 3 && (
          <>
            <Card title={f.kind === 'shop' ? 'المتوفر' : 'الخدمات'} icon="list">
              <Chips options={SERVICES[f.kind]} value={services} onChange={(x) => setServices((o) => (o.includes(x) ? o.filter((y) => y !== x) : [...o, x]))} />
            </Card>
            <Input label="نبذة (اختياري)" value={f.about} onChangeText={set('about')} maxLength={600} multiline />
            <Card title="صور المكان" icon="images">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {photos.map((a) => (
                  <Pressable key={a.uri} accessibilityRole="button" accessibilityLabel={tr("حذف الصورة")} onPress={() => setPhotos((o) => o.filter((x) => x.uri !== a.uri))}>
                    <Image source={a.uri} style={{ width: 90, height: 90, borderRadius: 14 }} />
                    <Ionicons name="close-circle" size={24} color="#D93A2B" style={{ position: 'absolute', top: 2, right: 2 }} />
                  </Pressable>
                ))}
              </View>
              {photos.length < 8 && <Button title={tr`إضافة صور (${photos.length}/8)`} kind="secondary" onPress={pick} />}
            </Card>
            <Text style={{ color: t.muted, textAlign: 'center' }}>يُراجع الطلب قبل النشر.</Text>
          </>
        )}
      </Wizard>
    </>
  );
}
