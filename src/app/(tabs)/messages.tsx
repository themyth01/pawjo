import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { Text, tr } from '../../lib/i18n';
import { usePets } from '../../lib/data';
import { Msg, useMessages } from '../../lib/messages';
import { Button, font, Message, s, useTheme } from '../../lib/ui';

export default function Messages() {
  const t = useTheme();
  const { messages, me, error } = useMessages();
  const { pets } = usePets();
  if (!me) return (
    <View style={[s.page, { flex: 1, justifyContent: 'center', alignItems: 'center' }]}>
      <Ionicons name="chatbubbles-outline" size={72} color={t.muted} />
      <Text style={{ fontFamily: font.heading, fontSize: 20, color: t.text, textAlign: 'center' }}>يرجى تسجيل الدخول</Text>
      <Text style={{ color: t.muted, textAlign: 'center' }}>يرجى تسجيل الدخول لعرض الرسائل والتواصل مع المعلنين.</Text>
      <Button title="تسجيل الدخول" style={{ alignSelf: 'stretch' }} onPress={() => router.push('/auth?mode=login')} />
    </View>
  );

  // محادثة لكل (إعلان، طرف ثاني)، والأحدث فوق
  const threads = new Map<string, { other: string; last: Msg; name: string; unread: number }>();
  for (const m of messages) {
    const other = m.sender === me ? m.recipient : m.sender;
    const key = `${m.pet_id}|${other}`;
    const old = threads.get(key);
    threads.set(key, { other, last: m, name: m.sender === me ? old?.name ?? '' : m.sender_name, unread: (old?.unread ?? 0) + (m.recipient === me && !m.read_at ? 1 : 0) });
  }
  const list = [...threads.entries()].sort((a, b) => b[1].last.created_at.localeCompare(a[1].last.created_at));

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.page}>
      <Message error>{error}</Message>
      {!list.length && <Message>لا توجد رسائل بعد. يمكنك بدء محادثة من صفحة أي إعلان تبنٍّ.</Message>}
      {list.map(([key, x]) => (
        <Pressable key={key} accessibilityRole="button" onPress={() => router.push(`/chat/${x.last.pet_id}?with=${x.other}`)}
          style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: t.card, borderRadius: 18, borderWidth: 1, borderColor: t.line, padding: 14 }}>
          <Ionicons name="chatbubble-ellipses" size={30} color={t.primary} />
          <View style={{ flex: 1, alignItems: 'flex-start' }}>
            <Text style={{ fontFamily: font.heading, fontSize: 17, color: t.text }}>{[x.name || tr('محادثة'), pets?.find((p) => p.id === x.last.pet_id)?.name].filter(Boolean).join(' • ')}</Text>
            <Text numberOfLines={1} style={{ color: t.muted }}>{x.last.body || '📎 مرفق'}</Text>
          </View>
          {!!x.unread && <Text style={{ color: t.onAccent, backgroundColor: t.accent, borderRadius: 11, overflow: 'hidden', minWidth: 22, textAlign: 'center', paddingHorizontal: 6 }}>{x.unread}</Text>}
        </Pressable>
      ))}
    </ScrollView>
  );
}
