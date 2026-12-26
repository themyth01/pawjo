import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase, useSession } from './supabase';
import { font, Icon, useTheme } from './ui';

const ROWS: { title: string; icon: Icon; url: '/account' | '/notifications' | '/favorites' | '/my-ads' | '/places' | '/places/new' | '/support' | '/settings' | '/terms' | '/privacy' }[] = [
  { title: 'حسابي', icon: 'person', url: '/account' },
  { title: 'الإشعارات', icon: 'notifications', url: '/notifications' },
  { title: 'مفضلتي', icon: 'heart', url: '/favorites' },
  { title: 'إعلاناتي', icon: 'megaphone', url: '/my-ads' },
  { title: 'العيادات والمحلات والخدمات', icon: 'storefront', url: '/places' },
  { title: 'أضف عيادتك أو متجرك', icon: 'add-circle', url: '/places/new' },
  { title: 'الإعدادات', icon: 'settings', url: '/settings' },
  { title: 'الإبلاغ والدعم', icon: 'help-buoy', url: '/support' },
  { title: 'شروط الاستخدام', icon: 'document-text', url: '/terms' },
  { title: 'سياسة الخصوصية', icon: 'shield-checkmark', url: '/privacy' },
];

/** القائمة الجانبية. أول عنصر بالصف بيطلع يمين لأنه الواجهة RTL */
export function Drawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const session = useSession();
  const go = (url: string) => { onClose(); router.push(url as never); };
  const row = { flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 14 } as const;

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <View style={{ width: '78%', maxWidth: 320, backgroundColor: t.bg, paddingTop: top + 16, paddingBottom: bottom + 12, paddingHorizontal: 18, borderTopLeftRadius: 24, borderBottomLeftRadius: 24 }}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={{ fontFamily: font.heading, fontSize: 22, color: t.primary, paddingBottom: 10 }}>
              {session?.user.user_metadata?.name || 'PawJo'}
            </Text>
            {ROWS.map((r) => (
              <Pressable key={r.url} accessibilityRole="button" onPress={() => go(r.url)} style={row}>
                <Ionicons name={r.icon} size={22} color={t.primary} />
                <Text style={{ color: t.text, fontSize: 16 }}>{r.title}</Text>
              </Pressable>
            ))}
            <Pressable accessibilityRole="button" style={row} onPress={() => (session ? (onClose(), supabase.auth.signOut()) : go('/auth?mode=login'))}>
              <Ionicons name={session ? 'log-out' : 'log-in'} size={22} color={t.primary} />
              <Text style={{ color: t.primary, fontSize: 16, fontFamily: font.button }}>{session ? 'تسجيل الخروج' : 'تسجيل الدخول'}</Text>
            </Pressable>
          </ScrollView>
        </View>
        <Pressable accessibilityLabel="إغلاق القائمة" onPress={onClose} style={{ flex: 1, backgroundColor: '#0007' }} />
      </View>
    </Modal>
  );
}
