import { BalooBhaijaan2_600SemiBold, BalooBhaijaan2_700Bold, useFonts } from '@expo-google-fonts/baloo-bhaijaan-2';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { I18nManager, Platform } from 'react-native';
import { PawScreen } from '../lib/brand';
import { useSingleDevice } from '../lib/device';
import { Intro } from '../lib/splash';
import { MessagesProvider } from '../lib/messages';
import { font, useTheme } from '../lib/ui';

SplashScreen.preventAutoHideAsync();
if (Platform.OS === 'web') document.documentElement.dir = 'rtl';
else if (!I18nManager.isRTL) I18nManager.forceRTL(true); // في Expo Go بدها إعادة تشغيل مرة وحدة

export default function Layout() {
  const t = useTheme();
  const [loaded, error] = useFonts({ BalooBhaijaan2_600SemiBold, BalooBhaijaan2_700Bold });
  useSingleDevice();
  useEffect(() => { if (loaded || error) SplashScreen.hideAsync(); }, [loaded, error]);
  if (!loaded && !error) return null;
  return (
    <MessagesProvider>
      <StatusBar style="auto" />
      <Stack screenLayout={({ children }) => <PawScreen>{children}</PawScreen>} screenOptions={{ headerStyle: { backgroundColor: t.bg }, headerTintColor: t.primary, headerTitleStyle: { fontFamily: font.heading }, headerShadowVisible: false }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="pets/[id]" options={{ title: '' }} />
        <Stack.Screen name="pets/new" options={{ title: 'إعلان تبنٍّ' }} />
        <Stack.Screen name="places/[id]" options={{ title: '' }} />
        <Stack.Screen name="places/new" options={{ title: 'أضف مكانك' }} />
        <Stack.Screen name="auth" options={{ title: '', presentation: 'modal' }} />
        <Stack.Screen name="search" options={{ title: 'البحث' }} />
        <Stack.Screen name="favorites" options={{ title: 'مفضلتي' }} />
        <Stack.Screen name="my-ads" options={{ title: 'إعلاناتي' }} />
        <Stack.Screen name="chat/[id]" options={{ title: 'محادثة' }} />
        <Stack.Screen name="notifications" options={{ title: 'الإشعارات' }} />
        <Stack.Screen name="support" options={{ title: 'الإبلاغ والدعم' }} />
        <Stack.Screen name="terms" options={{ title: 'شروط الاستخدام' }} />
        <Stack.Screen name="privacy" options={{ title: 'سياسة الخصوصية' }} />
        <Stack.Screen name="settings" options={{ title: 'الإعدادات' }} />
        <Stack.Screen name="users/[id]" options={{ title: 'الملف الشخصي' }} />
      </Stack>
      <Intro />
    </MessagesProvider>
  );
}
