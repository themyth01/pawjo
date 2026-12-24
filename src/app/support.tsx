import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { configured, supabase, useSession } from '../lib/supabase';
import { Button, Chips, Input, Message, s } from '../lib/ui';

const TOPICS = ['مشكلة بالتطبيق', 'بلاغ عن إعلان', 'اقتراح', 'تواصل مع الدعم'];

export default function Support() {
  const { pet } = useLocalSearchParams<{ pet?: string }>();
  const session = useSession();
  const [topic, setTopic] = useState(pet ? TOPICS[1] : TOPICS[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function send() {
    if (!configured) return setError('نسخة معاينة: التطبيق لسا مش مربوط بقاعدة البيانات.');
    if (!session) return router.push('/auth?mode=login');
    if (message.trim().length < 5) return setError('اشرح المشكلة بكم كلمة.');
    setBusy(true); setError('');
    const { error } = await supabase.from('reports').insert({ topic, message: message.trim(), pet_id: pet || null });
    setBusy(false);
    if (error) return setError('ما انبعتت. جرّب كمان مرة.');
    setSent(true);
  }

  if (sent) return <ScrollView contentContainerStyle={s.page}><Message>وصلتنا رسالتك، شكراً. رح نراجعها.</Message><Button title="رجوع" onPress={() => router.back()} /></ScrollView>;
  return (
    <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <Chips options={TOPICS} value={topic} onChange={setTopic} />
      <Input label="رسالتك" value={message} onChangeText={setMessage} multiline maxLength={1000} />
      <Message error>{error}</Message>
      <Button title={session === null && configured ? 'سجّل دخولك لترسل' : 'إرسال'} busy={busy} onPress={send} />
    </ScrollView>
  );
}
