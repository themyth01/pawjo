import { Redirect, router } from 'expo-router';
import { Image, ScrollView, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSession } from '../lib/supabase';
import { Button, font, s, useTheme } from '../lib/ui';

export default function Welcome() {
  const t = useTheme();
  const dark = useColorScheme() === 'dark';
  const session = useSession();
  if (session) return <Redirect href="/pets" />;
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[s.page, { flexGrow: 1, justifyContent: 'center' }]}>
        <View style={{ alignItems: 'center', gap: 12 }} accessible accessibilityLabel="PawJo باوجو">
          <Image source={dark ? require('../../assets/mark-on-dark.png') : require('../../assets/mark.png')} style={{ width: 180, height: 188 }} resizeMode="contain" />
          <Image source={dark ? require('../../assets/wordmark-on-dark.png') : require('../../assets/wordmark.png')} style={{ width: 220, height: 109 }} resizeMode="contain" />
        </View>
        <Text style={{ fontFamily: font.heading, fontSize: 28, color: t.text, textAlign: 'center' }}>لاقي رفيقك</Text>
        <Text style={{ color: t.muted, textAlign: 'center', fontSize: 16 }}>تبنَّ حيوان أليف بالأردن، أو لاقي بيت لحيوان بحاجة إلك.</Text>
        <Button title="تصفّح كزائر" onPress={() => router.push('/pets')} />
        <Button title="تسجيل الدخول" kind="secondary" onPress={() => router.push('/auth?mode=login')} />
        <Button title="إنشاء حساب" kind="link" onPress={() => router.push('/auth?mode=signup')} />
      </ScrollView>
    </SafeAreaView>
  );
}
