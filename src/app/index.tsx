import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, ScrollView, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandBackdrop } from '../lib/brand';
import { useSession } from '../lib/supabase';
import { Button, s } from '../lib/ui';
import { tr } from '../lib/i18n';

export default function Welcome() {
  const dark = useColorScheme() === 'dark';
  const session = useSession();
  const [seen, setSeen] = useState<boolean>();
  useEffect(() => { AsyncStorage.getItem('seen').then((v) => setSeen(!!v)); }, []);
  // ما بنومض شاشة الترحيب لمين مسجّل أو شافها قبل
  if (session === undefined || seen === undefined) return null;
  if (session || seen) return <Redirect href="/home" />;

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <BrandBackdrop waves />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[s.page, { flexGrow: 1, justifyContent: 'center', gap: 12, paddingBottom: 70 }]}>
        <View style={{ alignItems: 'center' }} accessible accessibilityLabel={tr("PawJo باوجو")}>
          <Image source={dark ? require('../../assets/mark-on-dark.png') : require('../../assets/mark.png')} style={{ width: 170, height: 176 }} resizeMode="contain" />
          <Image source={dark ? require('../../assets/wordmark-on-dark.png') : require('../../assets/wordmark.png')} style={{ width: 190, height: 94 }} resizeMode="contain" />
        </View>
        <Button title="تسجيل الدخول" onPress={() => router.push('/auth?mode=login')} />
        <Button title="إنشاء حساب جديد" kind="secondary" onPress={() => router.push('/auth?mode=signup')} />
        <Button title="تصفّح كزائر" kind="link" onPress={() => { AsyncStorage.setItem('seen', '1'); router.push('/home'); }} />
      </ScrollView>
    </SafeAreaView>
  );
}
