import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { configured, supabase, useSession } from '../lib/supabase';
import { Button, Chips, Input, Message, s } from '../lib/ui';

const APP_TOPICS = ['مشكلة في التطبيق', 'اقتراح', 'التواصل مع الدعم'];
const AD_TOPICS = ['احتيال أو طلب أموال', 'بيع حيوان', 'معلومات أو صور مضللة', 'إساءة أو مضايقة', 'سوء معاملة الحيوان', 'إعلان مكرر', 'سبب آخر'];
const uuid = (v?: string) => (v && /^[0-9a-f-]{36}$/i.test(v) ? v : null);

export default function Support() {
  const { pet, user } = useLocalSearchParams<{ pet?: string; user?: string }>();
  const aboutAd = !!(pet || user);
  const topics = aboutAd ? AD_TOPICS : APP_TOPICS;
  const session = useSession();
  const [topic, setTopic] = useState(topics[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function send() {
    if (!configured) return setError('نسخة معاينة: التطبيق غير مرتبط بقاعدة البيانات بعد.');
    if (!session) return router.push('/auth?mode=login');
    if (message.trim().length < 5) return setError('يرجى توضيح المشكلة ببضع كلمات.');
    setBusy(true); setError('');
    const { error } = await supabase.from('reports').insert({ topic, message: message.trim(), pet_id: uuid(pet), reported_user: uuid(user) });
    setBusy(false);
    if (error) return setError('تعذر الإرسال. يرجى المحاولة مرة أخرى.');
    setSent(true);
  }

  if (sent) return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.page}><Message>تم استلام رسالتك، وسنراجعها. شكراً لكم.</Message><Button title="رجوع" onPress={() => router.back()} /></ScrollView>;
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <Message>{aboutAd ? 'ما سبب البلاغ عن المعلن أو الإعلان؟ لا يعلم المعلن بهوية المُبلّغ.' : 'كيف يمكننا مساعدتك؟'}</Message>
      <Chips options={topics} value={topic} onChange={setTopic} />
      <Input label="التفاصيل" value={message} onChangeText={setMessage} multiline maxLength={1000} />
      <Message error>{error}</Message>
      <Button title={session === null && configured ? 'تسجيل الدخول للإرسال' : 'إرسال'} busy={busy} onPress={send} />
    </ScrollView>
  );
}
