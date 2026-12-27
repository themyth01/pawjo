import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text, tr, trAge } from '../../lib/i18n';
import { CityPicker } from '../../lib/cities';
import { ageText } from '../../lib/age.mjs';
import { MAX_BYTES, upload, useWatermark } from '../../lib/media';
import { jordanPhone } from '../../lib/phone.mjs';
import { configured, supabase, useSession } from '../../lib/supabase';
import { Tiles, Wizard } from '../../lib/steps';
import { Card, Chips, CITIES, font, Input, Message, TYPES, useTheme } from '../../lib/ui';

const HEALTH = ['صحة جيدة', 'مطعّم', 'معقّم'];
const CONDITIONS = ['عمى', 'صمم', 'إعاقة حركية', 'مرض مزمن', 'يحتاج إلى علاج', 'مشاكل سلوكية'];
const LIMIT = 6;
const STEPS = ['الصور', 'معلومات الحيوان', 'الحالة الصحية', 'الموقع والتواصل'];
const ICONS = ['cat', 'dog', 'rabbit', 'bird', 'tortoise', 'fish', 'rodent', 'horse-variant', 'paw'] as const;
const KINDS = TYPES.map((x, i) => [x, x, ICONS[i]] as [string, string, typeof ICONS[number]]);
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
  const [step, setStep] = useState(0);
  const set = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));

  // رقم الحساب جاهز بالحقل، وبيقدر يغيّره
  useEffect(() => {
    if (configured && session) supabase.from('profile_private').select('phone').eq('id', session.user.id).maybeSingle().then(({ data }) => {
      if (data?.phone) setF((o) => (o.phone ? o : { ...o, phone: data.phone.replace(/^962/, '0') }));
    });
  }, [session?.user.id]);

  if (configured && session === null) return <Redirect href="/auth?mode=login" />;

  async function pick() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], allowsMultipleSelection: true, selectionLimit: LIMIT - media.length, quality: 0.8 });
    if (r.canceled) return;
    const big = r.assets.some((a) => a.type === 'video' && (a.fileSize ?? 0) > MAX_BYTES);
    setError(big ? 'تم استبعاد فيديو يزيد حجمه على 20 ميجابايت.' : '');
    setMedia((old) => [...old, ...r.assets.filter((a) => !(a.type === 'video' && (a.fileSize ?? 0) > MAX_BYTES))].slice(0, LIMIT));
  }

  const ageMonths = () => {
    const count = Number(f.age.replace(/[٠-٩]/g, (c) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))));
    return f.unit === 'سنة' ? count * 12 : count;
  };
  /** أول خطأ بالخطوة، أو فاضي */
  function check(i: number) {
    const months = ageMonths();
    if (i === 0 && !media.some((a) => a.type !== 'video')) return 'يرجى إضافة صورة واحدة على الأقل.';
    if (i === 1 && !f.name.trim()) return 'الاسم مطلوب.';
    if (i === 1 && (!Number.isInteger(months) || months < 1 || months > 360)) return 'يرجى كتابة العمر رقماً، مثل 3.';
    if (i === 3 && !jordanPhone(f.phone)) return 'يرجى كتابة رقم أردني صحيح، مثل 07XXXXXXXX';
    return '';
  }
  function next() {
    const problem = check(step);
    setError(problem);
    if (problem) return;
    if (step < STEPS.length - 1) return setStep(step + 1);
    submit();
  }

  async function submit() {
    if (!configured) return setError('نسخة معاينة: التطبيق غير مرتبط بقاعدة البيانات بعد.');
    const phone = jordanPhone(f.phone);
    const months = ageMonths();
    // الغلاف يجب أن يكون صورة، لأنها تظهر في القوائم
    const ordered = [...media].sort((a, b) => Number(a.type === 'video') - Number(b.type === 'video'));
    if (!phone) return;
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
      setError('تعذر حفظ الإعلان. يرجى التحقق من الاتصال ومن حجم الملفات (20 ميجابايت كحد أقصى للملف).');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {stage}
      <Wizard titles={STEPS} step={step} error={error} busy={busy} submit="إرسال للمراجعة" onBack={() => { setError(''); setStep(step - 1); }} onNext={next}>
        {step === 0 && (
          <>
            <Pressable accessibilityRole="button" accessibilityLabel={tr("إضافة صور أو فيديو")} onPress={pick} disabled={media.length >= LIMIT}
              style={{ alignItems: 'center', gap: 8, padding: 28, borderRadius: 22, borderWidth: 2, borderStyle: 'dashed', borderColor: t.primary, backgroundColor: t.card }}>
              <Ionicons name="camera" size={44} color={t.accent} />
              <Text style={{ color: t.text, fontFamily: font.heading, fontSize: 18 }}>{tr`\u200Fإضافة صور أو فيديو (${media.length}/${LIMIT})`}</Text>
              <Text style={{ color: t.muted, textAlign: 'center' }}>صورة واضحة بإضاءة جيدة تزيد فرصة التبني.</Text>
            </Pressable>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {media.map((a) => (
                <View key={a.uri}>
                  {a.type === 'video'
                    ? <View style={{ width: 100, height: 100, borderRadius: 14, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="videocam" size={30} color="#fff" /></View>
                    : <Image source={a.uri} style={{ width: 100, height: 100, borderRadius: 14 }} />}
                  <Pressable accessibilityRole="button" accessibilityLabel={tr("حذف")} onPress={() => setMedia((o) => o.filter((x) => x.uri !== a.uri))} style={{ position: 'absolute', top: 2, right: 2 }}>
                    <Ionicons name="close-circle" size={26} color="#D93A2B" />
                  </Pressable>
                </View>
              ))}
            </View>
            <Message>تُضاف علامة «PawJo» المائية على الصور تلقائياً.</Message>
          </>
        )}
        {step === 1 && (
          <>
            <Tiles options={KINDS} value={f.type} onChange={set('type')} />
            <Tiles options={[['ذكر', 'ذكر', 'male'], ['أنثى', 'أنثى', 'female']]} value={f.sex} onChange={set('sex')} />
            <Input label="الاسم" value={f.name} onChangeText={set('name')} maxLength={40} />
            <Input label="العمر" value={f.age} onChangeText={set('age')} maxLength={3} keyboardType="number-pad" placeholder="مثال: 3" />
            <Chips options={['شهر', 'سنة']} value={f.unit} onChange={set('unit')} />
            <Input label={tr`الوصف (${f.description.length}/500)`} placeholder="طباعه، عاداته، وسبب عرضه للتبني" value={f.description} onChangeText={set('description')} maxLength={500} multiline />
          </>
        )}
        {step === 2 && (
          <>
            <Card title="اختر ما ينطبق" icon="checkmark-circle">
              <Chips options={HEALTH} value={health} onChange={(x) => setHealth((o) => toggle(o, x))} />
            </Card>
            <Card title="أمراض أو مشاكل (إن وجدت)" icon="medkit">
              <Chips options={CONDITIONS} value={conditions} onChange={(x) => setConditions((o) => toggle(o, x))} />
              <Input label="تفاصيل صحية إضافية (اختياري)" value={f.notes} onChangeText={set('notes')} maxLength={300} multiline />
            </Card>
          </>
        )}
        {step === 3 && (
          <>
            <Card title="المدينة والمنطقة" icon="location">
              <CityPicker allowAll={false} city={f.city} area={f.area} onCity={set('city')} onArea={set('area')} />
            </Card>
            <Input label="رقم الواتساب (لا يظهر للزوار)" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
            <Card title="مراجعة سريعة" icon="eye">
              <Text style={{ color: t.text, lineHeight: 26 }}>{tr`\u200F${f.name.trim()} • ${tr(f.type)} • ${tr(f.sex)} • ${trAge(ageText(ageMonths()))}\n\u200F${[f.city, f.area].filter(Boolean).map((x) => tr(x)).join(tr('، '))} • ${media.length} ملفات`}</Text>
            </Card>
            <Message>يُراجع الإعلان قبل نشره. بيع الحيوانات ممنوع.</Message>
          </>
        )}
      </Wizard>
    </>
  );
}
