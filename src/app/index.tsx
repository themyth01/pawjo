import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, ScrollView, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSession } from '../lib/supabase';
import { Button, font, s, useTheme } from '../lib/ui';

export default function Welcome() {
  const t = useTheme();
  const dark = useColorScheme() === 'dark';
  const session = useSession();
  const [seen, setSeen] = useState<boolean>();
  useEffect(() => { AsyncStorage.getItem('seen').then((v) => setSeen(!!v)); }, []);
  // ما بنومض شاشة الترحيب لمين مسجّل أو شافها قبل
  if (session === undefined || seen === undefined) return null;
  if (session || seen) return <Redirect href="/home" />;
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={[s.page, { flexGrow: 1, justifyContent: 'center', gap: 10 }]}>
        <View style={{ alignItems: 'center' }} accessible accessibilityLabel="PawJo باوجو">
          <Image source={dark ? require('../../assets/mark-on-dark.png') : require('../../assets/mark.png')} style={{ width: 100, height: 104 }} resizeMode="contain" />
          <Image source={dark ? require('../../assets/wordmark-on-dark.png') : require('../../assets/wordmark.png')} style={{ width: 170, height: 84 }} resizeMode="contain" />
        </View>
        <Text style={{ fontFamily: font.button, fontSize: 17, color: t.text, textAlign: 'center' }}>كل ما يخص حيوانات الكفوف في مكان واحد</Text>
        <Ionicons name="heart" size={20} color={t.accent} style={{ alignSelf: 'center' }} />
        <Image source={require('../../assets/preview/hero.jpg')} style={{ width: '100%', height: 300, borderRadius: 28 }} resizeMode="cover" accessibilityLabel="كلب وقطة" />
        <Button title="تصفّح كزائر" onPress={() => { AsyncStorage.setItem('seen', '1'); router.push('/home'); }} />
        <Button title="تسجيل الدخول" kind="secondary" onPress={() => router.push('/auth?mode=login')} />
        <Button title="إنشاء حساب جديد" kind="link" onPress={() => router.push('/auth?mode=signup')} />
      </ScrollView>
    </SafeAreaView>
  );
}
