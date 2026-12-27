import { Ionicons } from '@expo/vector-icons';
import { router, Tabs } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PawScreen } from '../../lib/brand';
import { useMessages } from '../../lib/messages';
import { useSession } from '../../lib/supabase';
import { font, Icon, useTheme } from '../../lib/ui';
import { tr } from '../../lib/i18n';

export default function TabsLayout() {
  const t = useTheme();
  const session = useSession();
  const { unread } = useMessages();
  const { bottom } = useSafeAreaInsets();
  const icon = (name: Icon) => ({ color, size }: { color: any; size: number }) => <Ionicons name={name} color={color} size={size} />;
  return (
    <Tabs screenLayout={({ children }) => <PawScreen>{children}</PawScreen>} screenOptions={{ headerStyle: { backgroundColor: t.bg }, headerShadowVisible: false, headerTitleAlign: 'center', headerTitleStyle: { fontFamily: font.heading, color: t.primary }, tabBarStyle: { backgroundColor: t.card, borderTopColor: t.line, height: 68 + bottom, paddingBottom: bottom + 6 }, tabBarActiveTintColor: t.primary, tabBarInactiveTintColor: t.muted, tabBarLabelStyle: { fontFamily: font.button } }}>
      <Tabs.Screen name="home" options={{ title: tr('الرئيسية'), headerShown: false, tabBarIcon: icon('home') }} />
      <Tabs.Screen name="pets" options={{ title: tr('التبني'), tabBarIcon: icon('paw') }} />
      <Tabs.Screen name="add" options={{ title: '', tabBarAccessibilityLabel: tr('أضف حيواناً للتبني'), tabBarIcon: () => (
        <View style={{ width: 46, height: 46, borderRadius: 23, marginTop: 14, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="add" size={28} color={t.onAccent} />
        </View>) }}
        listeners={{ tabPress: (e) => { e.preventDefault(); router.push(session ? '/pets/new' : '/auth?mode=login'); } }} />
      <Tabs.Screen name="messages" options={{ title: tr('الرسائل'), tabBarIcon: icon('chatbubbles'), tabBarBadge: unread || undefined }} />
      <Tabs.Screen name="account" options={{ title: tr('حسابي'), tabBarIcon: icon('person') }} />
      <Tabs.Screen name="places" options={{ href: null, title: tr('العيادات والمحلات والخدمات') }} />
    </Tabs>
  );
}
