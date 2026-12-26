import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, ScrollViewInstance, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Msg, setOpenChat, useMessages } from '../../lib/messages';
import { supabase } from '../../lib/supabase';
import { Input, Message, s, useTheme } from '../../lib/ui';

export default function Chat() {
  const t = useTheme();
  const { bottom } = useSafeAreaInsets();
  const { id, with: other } = useLocalSearchParams<{ id: string; with: string }>();
  const { messages, me, add, reload } = useMessages();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const thread = messages.filter((m) => m.pet_id === id && (m.sender === other || m.recipient === other));
  const unseen = thread.filter((m) => m.recipient === me && !m.read_at).length;

  useFocusEffect(useCallback(() => { setOpenChat(`${id}|${other}`); return () => setOpenChat(''); }, [id, other]));
  useEffect(() => {
    if (unseen) supabase.from('messages').update({ read_at: new Date().toISOString() }).eq('pet_id', id).eq('sender', other).is('read_at', null).then(({ error }) => { if (!error) reload(); });
  }, [unseen]);

  async function send() {
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true); setError('');
    const { data, error } = await supabase.from('messages').insert({ pet_id: id, recipient: other, body }).select().single();
    setBusy(false);
    if (error) return setError(error.message.includes('rate_limit') ? 'تم إرسال رسائل كثيرة. يرجى الانتظار دقيقة.' : 'تعذر إرسال الرسالة. تحقق من الاتصال ومن أن الإعلان ما زال متاحاً.');
    add(data as Msg);
    setText('');
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={90}>
      <ScrollView ref={scroll} contentContainerStyle={[s.page, { gap: 8 }]} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text accessibilityRole="link" onPress={() => router.push(`/pets/${id}`)} style={{ color: t.primary }}>عرض الإعلان</Text>
          <Text accessibilityRole="link" onPress={() => router.push(`/support?pet=${id}&user=${other}`)} style={{ color: t.error }}>إبلاغ</Text>
          <Text accessibilityRole="link" onPress={() => router.push(`/users/${other}`)} style={{ color: t.primary }}>الملف الشخصي</Text>
        </View>
        {!thread.length && <Message>اكتب رسالتك الأولى. لا ترسل أموالاً أو معلومات حساسة.</Message>}
        {thread.map((m) => (
          <View key={m.id} style={{ alignSelf: m.sender === me ? 'flex-start' : 'flex-end', maxWidth: '82%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: m.sender === me ? t.primary : t.card, borderWidth: 1, borderColor: m.sender === me ? t.primary : t.line }}>
            <Text style={{ color: m.sender === me ? t.onPrimary : t.text, fontSize: 16 }}>{m.body}</Text>
          </View>
        ))}
        <Message error>{error}</Message>
      </ScrollView>
      <View style={[s.page, { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingBottom: bottom + 10, gap: 10 }]}>
        <View style={{ flex: 1 }}><Input icon="chatbubble-outline" label="اكتب رسالة" value={text} onChangeText={setText} maxLength={1000} onSubmitEditing={send} /></View>
        <Pressable accessibilityRole="button" accessibilityLabel="إرسال" disabled={busy} onPress={send}
          style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: t.primary, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.6 : 1 }}>
          <Ionicons name="send" size={22} color={t.onPrimary} style={{ transform: [{ scaleX: -1 }] }} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
