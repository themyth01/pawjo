import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { usePets } from '../lib/data';
import { notify, useMessages } from '../lib/messages';
import { Button, Icon, Message, s, useTheme } from '../lib/ui';
import { STATUS } from './my-ads';

export default function Notifications() {
  const t = useTheme();
  const { messages, me } = useMessages();
  const { pets } = usePets();
  const [info, setInfo] = useState('');
  const items: { id: string; icon: Icon; text: string; url: string }[] = [
    ...messages.filter((m) => m.recipient === me && !m.read_at).reverse()
      .map((m) => ({ id: m.id, icon: 'chatbubble' as Icon, text: `رسالة من ${m.sender_name || 'مستخدم'}: ${m.body}`, url: `/chat/${m.pet_id}?with=${m.sender}` })),
    ...(me ? pets ?? [] : []).filter((p) => p.owner === me).map((p) => ({ id: p.id, icon: 'paw' as Icon, text: `إعلانك «${p.name}»: ${STATUS[p.status]}`, url: `/pets/${p.id}` })),
  ];
  async function test() {
    const ok = await notify('PawJo', 'هيك صوت الرسالة الجديدة 🐾').catch(() => false);
    setInfo(ok ? '' : 'الإشعارات مش مفعّلة. فعّلها من إعدادات الموبايل.');
  }
  return (
    <ScrollView contentContainerStyle={s.page}>
      {!items.length && <Message>ما في إشعارات.</Message>}
      {items.map((x) => (
        <Pressable key={x.id} accessibilityRole="button" onPress={() => router.push(x.url as never)}
          style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, padding: 14 }}>
          <Ionicons name={x.icon} size={24} color={t.primary} />
          <View style={{ flex: 1, alignItems: 'flex-start' }}><Text numberOfLines={2} style={{ color: t.text }}>{x.text}</Text></View>
        </Pressable>
      ))}
      <Button title="جرّب صوت الإشعار" kind="secondary" onPress={test} />
      <Message>{info}</Message>
    </ScrollView>
  );
}
