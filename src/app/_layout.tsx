import { BalooBhaijaan2_600SemiBold, BalooBhaijaan2_700Bold, useFonts } from '@expo-google-fonts/baloo-bhaijaan-2';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { PawScreen } from '../lib/brand';
import { useSingleDevice } from '../lib/device';
import { Intro } from '../lib/splash';
import { MessagesProvider } from '../lib/messages';
import { font, useTheme } from '../lib/ui';
import { tr } from '../lib/i18n';

SplashScreen.preventAutoHideAsync(); // بتخفيها <Intro /> لما يجهز الشعار
SplashScreen.setOptions({ duration: 200 });

export default function Layout() {
  const t = useTheme();
  const [loaded, error] = useFonts({ BalooBhaijaan2_600SemiBold, BalooBhaijaan2_700Bold });
  useSingleDevice();
  if (!loaded && !error) return null;
  return (
    <MessagesProvider>
      <StatusBar style="auto" />
      <Stack screenLayout={({ children }) => <PawScreen>{children}</PawScreen>} screenOptions={{ headerStyle: { backgroundColor: t.bg }, headerTintColor: t.primary, headerTitleStyle: { fontFamily: font.heading }, headerShadowVisible: false }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="pets/[id]" options={{ title: '' }} />
        <Stack.Screen name="pets/new" options={{ title: tr('إعلان تبنٍّ') }} />
        <Stack.Screen name="places/[id]" options={{ title: '' }} />
        <Stack.Screen name="places/new" options={{ title: tr('أضف مكانك') }} />
        <Stack.Screen name="auth" options={{ title: '', presentation: 'modal' }} />
        <Stack.Screen name="search" options={{ title: tr('البحث') }} />
        <Stack.Screen name="favorites" options={{ title: tr('مفضلتي') }} />
        <Stack.Screen name="my-ads" options={{ title: tr('إعلاناتي') }} />
        <Stack.Screen name="chat/[id]" options={{ title: tr('محادثة') }} />
        <Stack.Screen name="notifications" options={{ title: tr('الإشعارات') }} />
        <Stack.Screen name="support" options={{ title: tr('الإبلاغ والدعم') }} />
        <Stack.Screen name="terms" options={{ title: tr('شروط الاستخدام') }} />
        <Stack.Screen name="privacy" options={{ title: tr('سياسة الخصوصية') }} />
        <Stack.Screen name="settings" options={{ title: tr('الإعدادات') }} />
        <Stack.Screen name="users/[id]" options={{ title: tr('الملف الشخصي') }} />
      </Stack>
      <Intro />
    </MessagesProvider>
  );
}
