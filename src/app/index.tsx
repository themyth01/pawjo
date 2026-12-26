import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandBackdrop } from '../lib/brand';
import { setupNotifications } from '../lib/messages';
import { useSession } from '../lib/supabase';
import { Button, font, Icon, Message, s, useTheme, useTones } from '../lib/ui';

export default function Welcome() {
  const t = useTheme();
  const tones = useTones();
  const dark = useColorScheme() === 'dark';
  const session = useSession();
  const [state, setState] = useState<{ seen: boolean; consent: boolean }>();
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { AsyncStorage.multiGet(['seen', 'consent']).then(([a, b]) => setState({ seen: !!a[1], consent: !!b[1] })); }, []);
  // ما بنومض شاشة الترحيب لمين مسجّل أو شافها قبل
  if (session === undefined || state === undefined) return null;
  if (state.consent && (session || state.seen)) return <Redirect href="/home" />;

  // الأذونات اختيارية: الرفض ما بمنع استخدام التطبيق
  async function accept() {
    if (!agreed) return setError('يرجى الموافقة على شروط الاستخدام وسياسة الخصوصية للمتابعة.');
    setBusy(true);
    await Location.requestForegroundPermissionsAsync().catch(() => {});
    await setupNotifications().catch(() => {});
    await AsyncStorage.setItem('consent', new Date().toISOString());
    setBusy(false);
    setState((o) => ({ ...o!, consent: true }));
  }

  const why: [Icon, string, string, typeof tones.sage][] = [
    ['location', 'الموقع', 'لعرض أقرب العيادات والمحلات إليك.', tones.sage],
    ['notifications', 'الإشعارات', 'لتنبيهك عند وصول رسالة أو عرض.', tones.terra],
    ['images', 'الصور والفيديو', 'تختارها بنفسك عند الإضافة أو الإرسال.', tones.sand],
  ];
  const link = (title: string, url: '/terms' | '/privacy') => <Text accessibilityRole="link" onPress={() => router.push(url)} style={{ color: t.primary, textDecorationLine: 'underline' }}>{title}</Text>;

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <BrandBackdrop />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[s.page, { flexGrow: 1, justifyContent: 'center', gap: 12, paddingBottom: 70 }]}>
        <View style={{ alignItems: 'center' }} accessible accessibilityLabel="PawJo باوجو">
          <Image source={dark ? require('../../assets/mark-on-dark.png') : require('../../assets/mark.png')} style={{ width: state.consent ? 170 : 100, height: state.consent ? 176 : 104 }} resizeMode="contain" />
          <Image source={dark ? require('../../assets/wordmark-on-dark.png') : require('../../assets/wordmark.png')} style={{ width: 190, height: 94 }} resizeMode="contain" />
        </View>
        <Text style={{ fontFamily: font.button, fontSize: 17, color: t.text, textAlign: 'center' }}>كل ما يخص حيوانات الكفوف في مكان واحد</Text>
        {!state.consent ? (
          <>
            {why.map(([icon, title, body, tone]) => (
              <View key={title} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: tone.bg, borderRadius: 16, padding: 12 }}>
                <Ionicons name={icon} size={24} color={tone.fg} />
                <View style={{ flex: 1, alignItems: 'flex-start' }}>
                  <Text style={{ color: tone.text, fontFamily: font.button }}>{title}</Text>
                  <Text style={{ color: tone.text }}>{body}</Text>
                </View>
              </View>
            ))}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Pressable accessibilityRole="checkbox" accessibilityLabel="أوافق على شروط الاستخدام وسياسة الخصوصية" accessibilityState={{ checked: agreed }} onPress={() => { setAgreed(!agreed); setError(''); }} hitSlop={8}>
                <Ionicons name={agreed ? 'checkbox' : 'square-outline'} size={28} color={t.primary} />
              </Pressable>
              <Text style={{ color: t.text, flex: 1 }}>أوافق على {link('شروط الاستخدام', '/terms')} و{link('سياسة الخصوصية', '/privacy')}</Text>
            </View>
            <Message error>{error}</Message>
            <Button title="موافقة ومتابعة" busy={busy} onPress={accept} />
          </>
        ) : (
          <>
            <Button title="تسجيل الدخول" onPress={() => router.push('/auth?mode=login')} />
            <Button title="إنشاء حساب جديد" kind="secondary" onPress={() => router.push('/auth?mode=signup')} />
            <Button title="تصفّح كزائر" kind="link" onPress={() => { AsyncStorage.setItem('seen', '1'); router.push('/home'); }} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
