import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { ageText } from '../../lib/age.mjs';
import { jordanPhone } from '../../lib/phone.mjs';
import { configured, supabase, useSession } from '../../lib/supabase';
import { Button, Chips, CITIES, Input, Message, s, TYPES } from '../../lib/ui';

const HEALTH = ['صحة جيدة', 'مطعّم', 'معقّم'];

export default function NewPet() {
  const session = useSession();
  const [f, setF] = useState({ name: '', type: TYPES[0], age: '', unit: 'شهر', sex: 'ذكر', city: CITIES[0], description: '', phone: '' });
  const [health, setHealth] = useState<string[]>([]);
  const [photos, setPhotos] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));

  if (configured && session === null) return <Redirect href="/auth?mode=login" />;

  async function pick() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 5, quality: 0.6 });
    if (!r.canceled) setPhotos(r.assets.slice(0, 5));
  }

  async function submit() {
    if (!configured) return setError('نسخة معاينة: التطبيق لسا مش مربوط بقاعدة البيانات.');
    const phone = jordanPhone(f.phone);
    const count = Number(f.age.replace(/[٠-٩]/g, (c) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))));
    const months = f.unit === 'سنة' ? count * 12 : count;
    if (!f.name.trim()) return setError('الاسم مطلوب.');
    if (!Number.isInteger(months) || months < 1 || months > 360) return setError('اكتب العمر كرقم، مثل 3.');
    if (!phone) return setError('اكتب رقم أردني صحيح، مثل 07XXXXXXXX');
    if (!photos.length) return setError('أضف صورة للحيوان.');
    setBusy(true); setError('');
    const paths: string[] = [];
    try {
      for (const [i, photo] of photos.entries()) {
        const body = await (await fetch(photo.uri)).arrayBuffer();
        const mime = photo.mimeType ?? 'image/jpeg';
        const path = `${session!.user.id}/${Date.now()}-${i}.${mime.split('/')[1]}`;
        const up = await supabase.storage.from('pet-photos').upload(path, body, { contentType: mime });
        if (up.error) throw up.error;
        paths.push(path);
      }
      const { error } = await supabase.rpc('create_pet', {
        p_name: f.name.trim(), p_type: f.type, p_age: ageText(months), p_age_months: months, p_sex: f.sex, p_city: f.city,
        p_description: f.description.trim(), p_photo_path: paths[0], p_phone: phone, p_extra_photos: paths.slice(1),
        p_healthy: health.includes(HEALTH[0]), p_vaccinated: health.includes(HEALTH[1]), p_neutered: health.includes(HEALTH[2]),
      });
      if (error) throw error;
      router.back();
    } catch {
      if (paths.length) await supabase.storage.from('pet-photos').remove(paths);
      setError('ما انحفظ الإعلان. تأكد من الإنترنت ومن حجم الصورة (أقل من 5MB).');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {photos.map((p) => <Image key={p.uri} source={p.uri} style={{ width: 90, height: 90, borderRadius: 14 }} />)}
        </View>
        <Button title={photos.length ? 'غيّر الصور' : 'اختر صور (حتى 5)'} kind="secondary" onPress={pick} />
        <Input label="الاسم" value={f.name} onChangeText={set('name')} maxLength={40} />
        <Chips options={TYPES} value={f.type} onChange={set('type')} />
        <Chips options={['ذكر', 'أنثى']} value={f.sex} onChange={set('sex')} />
        <View style={s.chips}>
          {HEALTH.map((h) => <Button key={h} title={(health.includes(h) ? '✓ ' : '') + h} kind={health.includes(h) ? 'primary' : 'secondary'} onPress={() => setHealth((o) => (o.includes(h) ? o.filter((x) => x !== h) : [...o, h]))} />)}
        </View>
        <Input label="العمر" value={f.age} onChangeText={set('age')} maxLength={3} keyboardType="number-pad" placeholder="مثلاً: 3" />
        <Chips options={['شهر', 'سنة']} value={f.unit} onChange={set('unit')} />
        <Chips options={CITIES} value={f.city} onChange={set('city')} />
        <Input label="وصف" value={f.description} onChangeText={set('description')} maxLength={500} multiline />
        <Input label="رقم الواتساب (ما بيظهر للزوار)" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
        <Message>الإعلان بينراجع قبل ما يظهر للناس. بيع الحيوانات ممنوع.</Message>
        <Message error>{error}</Message>
        <Button title="أرسل للمراجعة" busy={busy} onPress={submit} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
