import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useMessages } from '../../lib/messages';
import { supabase, useSession } from '../../lib/supabase';
import { Button, font, Icon, s, useTheme } from '../../lib/ui';

const ROWS: { title: string; icon: Icon; url: '/my-ads' | '/favorites' | '/messages' | '/notifications' | '/support' | '/settings' | '/terms' | '/privacy' }[] = [
  { title: 'إعلاناتي', icon: 'megaphone', url: '/my-ads' },
  { title: 'مفضلتي', icon: 'heart', url: '/favorites' },
  { title: 'الرسائل', icon: 'chatbubbles', url: '/messages' },
  { title: 'الإشعارات', icon: 'notifications', url: '/notifications' },
  { title: 'الدعم والإبلاغ', icon: 'help-buoy', url: '/support' },
  { title: 'الإعدادات', icon: 'settings', url: '/settings' },
  { title: 'شروط الاستخدام', icon: 'document-text', url: '/terms' },
  { title: 'سياسة الخصوصية', icon: 'shield-checkmark', url: '/privacy' },
];

export default function Account() {
  const t = useTheme();
  const session = useSession();
  const { unread } = useMessages();
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.page}>
      {session
        ? <Text style={{ color: t.text, textAlign: 'center', fontFamily: font.heading, fontSize: 19 }}>{session.user.user_metadata?.name || session.user.email}</Text>
        : <Button title="تسجيل الدخول / إنشاء حساب" onPress={() => router.push('/auth?mode=login')} />}
      {session && <Button title="عرض ملفي العام" kind="link" onPress={() => router.push(`/users/${session.user.id}`)} />}
      <View style={{ backgroundColor: t.card, borderRadius: 20, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
        {ROWS.map((r, i) => (
          <Pressable key={r.url} accessibilityRole="button" onPress={() => router.push(r.url)}
            style={{ flexDirection: 'row', gap: 14, alignItems: 'center', padding: 16, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
            <Ionicons name={r.icon} size={22} color={t.primary} />
            <View style={{ flex: 1, alignItems: 'flex-start' }}><Text style={{ color: t.text, fontSize: 16 }}>{r.title}</Text></View>
            {r.url === '/messages' && !!unread && <Text style={{ color: t.onAccent, backgroundColor: t.accent, borderRadius: 11, overflow: 'hidden', minWidth: 22, textAlign: 'center' }}>{unread}</Text>}
            <Ionicons name="chevron-back" size={18} color={t.muted} />
          </Pressable>
        ))}
      </View>
      {session && <Button title="تسجيل الخروج" kind="secondary" onPress={() => supabase.auth.signOut()} />}
    </ScrollView>
  );
}
