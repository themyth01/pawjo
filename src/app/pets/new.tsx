import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native';
import { CityPicker } from '../../lib/cities';
import { ageText } from '../../lib/age.mjs';
import { MAX_BYTES, upload, useWatermark } from '../../lib/media';
import { jordanPhone } from '../../lib/phone.mjs';
import { configured, supabase, useSession } from '../../lib/supabase';
import { Button, Card, Chips, CITIES, Input, Message, s, TYPES, useTheme } from '../../lib/ui';

const HEALTH = ['صحة جيدة', 'مطعّم', 'معقّم'];
const CONDITIONS = ['عمى', 'صمم', 'إعاقة حركية', 'مرض مزمن', 'يحتاج إلى علاج', 'مشاكل سلوكية'];
const LIMIT = 6;
const toggle = (list: string[], x: string) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

export default function NewPet() {
  const t = useTheme();
  const session = useSession();
  const { stamp, stage } = useWatermark();
  const [f, setF] = useState({ name: '', type: TYPES[0], age: '', unit: 'شهر', sex: 'ذكر', city: CITIES[0], area: '', description: '', notes: '', phone: '' });
  const [health, setHealth] = useState<string[]>([]);
  const [conditions, setConditions] = useState<string[]>([]);
  const [media, setMedia] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));

  if (configured && session === null) return <Redirect href="/auth?mode=login" />;

  async function pick() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], allowsMultipleSelection: true, selectionLimit: LIMIT - media.length, quality: 0.8 });
    if (r.canceled) return;
    const big = r.assets.some((a) => a.type === 'video' && (a.fileSize ?? 0) > MAX_BYTES);
    setError(big ? 'تم استبعاد فيديو يزيد حجمه على 20 ميجابايت.' : '');
    setMedia((old) => [...old, ...r.assets.filter((a) => !(a.type === 'video' && (a.fileSize ?? 0) > MAX_BYTES))].slice(0, LIMIT));
  }

  async function submit() {
    if (!configured) return setError('نسخة معاينة: التطبيق غير مرتبط بقاعدة البيانات بعد.');
    const phone = jordanPhone(f.phone);
    const count = Number(f.age.replace(/[٠-٩]/g, (c) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))));
    const months = f.unit === 'سنة' ? count * 12 : count;
    // الغلاف يجب أن يكون صورة، لأنها تظهر في القوائم
    const ordered = [...media].sort((a, b) => Number(a.type === 'video') - Number(b.type === 'video'));
    if (!f.name.trim()) return setError('الاسم مطلوب.');
    if (!Number.isInteger(months) || months < 1 || months > 360) return setError('يرجى كتابة العمر رقماً، مثل 3.');
    if (!phone) return setError('يرجى كتابة رقم أردني صحيح، مثل 07XXXXXXXX');
    if (!ordered.length || ordered[0].type === 'video') return setError('يرجى إضافة صورة واحدة على الأقل.');
    setBusy(true); setError('');
    const paths: string[] = [];
    try {
      for (const [i, a] of ordered.entries()) {
        const video = a.type === 'video';
        const uri = video ? a.uri : await stamp(a);
        paths.push(await upload(session!.user.id, uri, video ? a.mimeType ?? 'video/mp4' : uri === a.uri ? a.mimeType ?? 'image/jpeg' : 'image/jpeg', i));
      }
      const { error } = await supabase.rpc('create_pet', {
        p_name: f.name.trim(), p_type: f.type, p_age: ageText(months), p_age_months: months, p_sex: f.sex, p_city: f.city,
        p_description: f.description.trim(), p_photo_path: paths[0], p_phone: phone, p_extra_photos: paths.slice(1),
        p_healthy: health.includes(HEALTH[0]), p_vaccinated: health.includes(HEALTH[1]), p_neutered: health.includes(HEALTH[2]),
        p_conditions: conditions, p_notes: f.notes.trim(), p_area: f.area,
      });
      if (error) throw error;
      router.back();
    } catch {
      if (paths.length) await supabase.storage.from('pet-photos').remove(paths);
      setError('تعذر حفظ الإعلان. تحقق من الاتصال ومن حجم الملفات (20 ميجابايت كحد أقصى للملف).');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      {stage}
      <ScrollView showsVerticalScrollIndicator={false} style={{ backgroundColor: t.bg }} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
        <Card title="الصور والفيديو" icon="images">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {media.map((a) => (
              <View key={a.uri}>
                {a.type === 'video'
                  ? <View style={{ width: 90, height: 90, borderRadius: 14, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="videocam" size={30} color="#fff" /></View>
                  : <Image source={a.uri} style={{ width: 90, height: 90, borderRadius: 14 }} />}
                <Pressable accessibilityRole="button" accessibilityLabel="حذف" onPress={() => setMedia((o) => o.filter((x) => x.uri !== a.uri))} style={{ position: 'absolute', top: 2, right: 2 }}>
                  <Ionicons name="close-circle" size={24} color="#D93A2B" />
                </Pressable>
              </View>
            ))}
          </View>
          {media.length < LIMIT && <Button title={`إضافة صور أو فيديو (${media.length}/${LIMIT})`} kind="secondary" onPress={pick} />}
          <Message>تُضاف علامة «PawJo» المائية على الصور تلقائياً.</Message>
        </Card>
        <Card title="معلومات الحيوان" icon="paw">
          <Input label="الاسم" value={f.name} onChangeText={set('name')} maxLength={40} />
          <Chips options={TYPES} value={f.type} onChange={set('type')} />
          <Chips options={['ذكر', 'أنثى']} value={f.sex} onChange={set('sex')} />
          <Input label="العمر" value={f.age} onChangeText={set('age')} maxLength={3} keyboardType="number-pad" placeholder="مثال: 3" />
          <Chips options={['شهر', 'سنة']} value={f.unit} onChange={set('unit')} />
          <Input label="الوصف" value={f.description} onChangeText={set('description')} maxLength={500} multiline />
        </Card>
        <Card title="الحالة الصحية" icon="medkit">
          <Chips options={HEALTH} value={health} onChange={(x) => setHealth((o) => toggle(o, x))} />
          <Message>هل يعاني من أمراض أو مشاكل؟</Message>
          <Chips options={CONDITIONS} value={conditions} onChange={(x) => setConditions((o) => toggle(o, x))} />
          <Input label="تفاصيل صحية إضافية (اختياري)" value={f.notes} onChangeText={set('notes')} maxLength={300} multiline />
        </Card>
        <Card title="الموقع والتواصل" icon="call">
          <CityPicker allowAll={false} city={f.city} area={f.area} onCity={set('city')} onArea={set('area')} />
          <Input label="رقم الواتساب (لا يظهر للزوار)" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
        </Card>
        <Message>يُراجع الإعلان قبل نشره. بيع الحيوانات ممنوع.</Message>
        <Message error>{error}</Message>
        <Button title="إرسال للمراجعة" busy={busy} onPress={submit} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
