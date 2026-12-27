import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, ScrollViewInstance, View } from 'react-native';
import { Text, tr } from '../../lib/i18n';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isVideo, MAX_BYTES, upload, Video } from '../../lib/media';
import { Msg, setOpenChat, useMessages } from '../../lib/messages';
import { supabase } from '../../lib/supabase';
import { Input, Message, s, useTheme } from '../../lib/ui';

/** ملف خاص: رابط مؤقت لطرفي المحادثة فقط */
function Attachment({ path }: { path: string }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => { supabase.storage.from('chat-media').createSignedUrl(path, 3600).then(({ data }) => setUrl(data?.signedUrl)); }, [path]);
  if (!url) return <ActivityIndicator style={{ width: 220, height: 160 }} />;
  if (isVideo(path)) return <View style={{ width: 220 }}><Video uri={url} mark={false} /></View>;
  return <Image source={url} contentFit="cover" transition={150} style={{ width: 220, height: 220, borderRadius: 12 }} accessibilityLabel={tr("صورة مرسلة")} />;
}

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

  async function insert(row: { body: string; media?: string }) {
    const { data, error } = await supabase.from('messages').insert({ pet_id: id, recipient: other, ...row }).select().single();
    if (error) {
      setError(error.message.includes('rate_limit') ? 'تم إرسال رسائل كثيرة. يرجى الانتظار دقيقة.' : 'تعذر إرسال الرسالة. يرجى التحقق من الاتصال ومن أن الإعلان ما زال متاحاً.');
      return false;
    }
    add(data as Msg);
    return true;
  }

  async function send() {
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true); setError('');
    if (await insert({ body })) setText('');
    setBusy(false);
  }

  async function attach() {
    if (busy) return;
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], quality: 0.6 });
    if (r.canceled) return;
    const a = r.assets[0];
    if ((a.fileSize ?? 0) > MAX_BYTES) return setError('الحد الأقصى لحجم الملف 20 ميجابايت.');
    setBusy(true); setError('');
    try {
      const path = await upload(me!, a.uri, a.mimeType ?? (a.type === 'video' ? 'video/mp4' : 'image/jpeg'), 0, 'chat-media');
      if (!(await insert({ body: '', media: path }))) await supabase.storage.from('chat-media').remove([path]);
    } catch {
      setError('تعذر رفع الملف. يرجى المحاولة مرة أخرى.');
    }
    setBusy(false);
  }

  const round = { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.6 : 1 } as const;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={90}>
      <ScrollView showsVerticalScrollIndicator={false} ref={scroll} contentContainerStyle={[s.page, { gap: 8 }]} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text accessibilityRole="link" onPress={() => router.push(`/pets/${id}`)} style={{ color: t.primary }}>عرض الإعلان</Text>
          <Text accessibilityRole="link" onPress={() => router.push(`/support?pet=${id}&user=${other}`)} style={{ color: t.error }}>إبلاغ</Text>
          <Text accessibilityRole="link" onPress={() => router.push(`/users/${other}`)} style={{ color: t.primary }}>الملف الشخصي</Text>
        </View>
        {!thread.length && <Message>يرجى كتابة رسالتكم الأولى، وعدم إرسال أموال أو معلومات حساسة.</Message>}
        {thread.map((m) => (
          <View key={m.id} style={{ alignSelf: m.sender === me ? 'flex-start' : 'flex-end', maxWidth: '82%', borderRadius: 18, paddingHorizontal: m.media ? 6 : 14, paddingVertical: m.media ? 6 : 8, gap: 4, backgroundColor: m.sender === me ? t.primary : t.card, borderWidth: 1, borderColor: m.sender === me ? t.primary : t.line }}>
            {!!m.media && <Attachment path={m.media} />}
            {!!m.body && <Text style={{ color: m.sender === me ? t.onPrimary : t.text, fontSize: 16 }}>{m.body}</Text>}
          </View>
        ))}
        <Message error>{error}</Message>
      </ScrollView>
      <View style={[s.page, { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingBottom: bottom + 10, gap: 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={tr("إرسال صورة أو فيديو")} disabled={busy} onPress={attach} style={[round, { borderWidth: 1.5, borderColor: t.primary }]}>
          {busy ? <ActivityIndicator color={t.primary} /> : <Ionicons name="attach" size={26} color={t.primary} />}
        </Pressable>
        <View style={{ flex: 1 }}><Input icon="chatbubble-outline" label="اكتب رسالة" value={text} onChangeText={setText} maxLength={1000} onSubmitEditing={send} /></View>
        <Pressable accessibilityRole="button" accessibilityLabel={tr("إرسال")} disabled={busy} onPress={send} style={[round, { backgroundColor: t.accent }]}>
          <Ionicons name="send" size={22} color={t.onAccent} style={{ transform: [{ scaleX: -1 }] }} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
