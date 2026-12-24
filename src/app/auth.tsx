import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Pressable, ScrollView, Text, useColorScheme, View } from 'react-native';
import { configured, supabase } from '../lib/supabase';
import { Button, font, Input, Message, s, useTheme } from '../lib/ui';

type Mode = 'login' | 'signup' | 'forgot' | 'code';

export default function Auth() {
  const t = useTheme();
  const dark = useColorScheme() === 'dark';
  const [show, setShow] = useState(false);
  const params = useLocalSearchParams<{ mode?: Mode }>();
  const [mode, setMode] = useState<Mode>(params.mode ?? 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [code, setCode] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const go = (m: Mode) => { setMode(m); setError(''); setInfo(''); };
  const done = () => (router.canGoBack() ? router.back() : router.replace('/home'));

  function invalid() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'اكتب بريد إلكتروني صحيح.';
    if (mode === 'forgot') return '';
    if (password.length < 8) return 'كلمة المرور 8 خانات على الأقل.';
    if (mode !== 'login' && !(/\d/.test(password) && /[^\d\s]/.test(password))) return 'خلّي كلمة المرور فيها أحرف وأرقام.';
    if (mode === 'signup') {
      if (!name.trim()) return 'اكتب اسمك.';
      if (password !== confirm) return 'كلمتا المرور مش متطابقتين.';
      if (!agreed) return 'لازم توافق على الشروط وسياسة الخصوصية.';
    }
    if (mode === 'code' && !code.trim()) return 'اكتب الرمز اللي وصلك.';
    return '';
  }

  async function submit() {
    if (!configured) return setError('نسخة معاينة: التطبيق لسا مش مربوط بقاعدة البيانات.');
    const bad = invalid();
    if (bad) return setError(bad);
    setBusy(true); setError(''); setInfo('');
    const mail = email.trim();
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: mail, password });
        if (error) return setError('ما قدرنا ندخلك. تأكد من البريد وكلمة المرور، وإنك أكدت بريدك.');
        done();
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email: mail, password, options: { data: { name: name.trim() } } });
        if (error) return setError('ما انعمل الحساب. جرّب كمان مرة.');
        if (data.session) return done();
        go('login'); setInfo('بعتنالك رسالة تأكيد على بريدك. أكّده وبعدين سجّل دخول.');
      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(mail);
        if (error) return setError('ما قدرنا نبعت الرمز. جرّب بعد شوي.');
        go('code'); setInfo('إذا البريد مسجّل، رح يوصلك رمز.');
      } else {
        const v = await supabase.auth.verifyOtp({ email: mail, token: code.trim(), type: 'recovery' });
        if (v.error) return setError('الرمز غلط أو انتهت صلاحيته.');
        const u = await supabase.auth.updateUser({ password });
        if (u.error) return setError('ما تغيّرت كلمة المرور. جرّب كلمة مختلفة.');
        done();
      }
    } finally {
      setBusy(false);
    }
  }

  const title = { login: 'تسجيل الدخول', signup: 'إنشاء حساب', forgot: 'أرسل رمز الاستعادة', code: 'غيّر كلمة المرور' }[mode];
  const heading = { login: 'أهلاً برجوعك', signup: 'انضم إلى عائلة PawJo', forgot: 'استعادة كلمة المرور', code: 'كلمة مرور جديدة' }[mode];
  const sub = { login: 'ادخل لتتواصل وتضيف إعلاناتك', signup: 'وابدأ رحلتك مع الحيوانات الأليفة', forgot: 'رح نبعتلك رمز على بريدك', code: 'اكتب الرمز اللي وصلك' }[mode];
  const password_ = (label: string, value: string, set: (v: string) => void) => (
    <Input icon="lock-closed-outline" label={label} value={value} onChangeText={set} secureTextEntry={!show} autoCapitalize="none" />
  );
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: 2 }}>
          <Image source={dark ? require('../../assets/mark-on-dark.png') : require('../../assets/mark.png')} style={{ width: 80, height: 84 }} resizeMode="contain" />
          <Text style={{ color: t.text, fontFamily: font.heading, fontSize: 24, textAlign: 'center' }}>{heading}</Text>
          <Text style={{ color: t.muted, textAlign: 'center' }}>{sub}</Text>
        </View>
        {(mode === 'login' || mode === 'signup') && (
          <View style={{ flexDirection: 'row', backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, padding: 4 }}>
            {(['login', 'signup'] as const).map((m) => (
              <Pressable key={m} accessibilityRole="tab" accessibilityState={{ selected: mode === m }} onPress={() => go(m)}
                style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, backgroundColor: mode === m ? t.primary : 'transparent' }}>
                <Text style={{ color: mode === m ? t.onPrimary : t.muted, fontFamily: font.button }}>{m === 'login' ? 'دخول' : 'حساب جديد'}</Text>
              </Pressable>
            ))}
          </View>
        )}
        {mode === 'signup' && <Input icon="person-outline" label="الاسم الكامل" value={name} onChangeText={setName} autoComplete="name" />}
        <Input icon="mail-outline" label="البريد الإلكتروني" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        {mode === 'code' && <Input icon="keypad-outline" label="الرمز" value={code} onChangeText={setCode} keyboardType="number-pad" />}
        {mode !== 'forgot' && password_(mode === 'code' ? 'كلمة المرور الجديدة' : 'كلمة المرور', password, setPassword)}
        {mode === 'signup' && password_('تأكيد كلمة المرور', confirm, setConfirm)}
        {mode !== 'forgot' && (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Pressable accessibilityRole="button" onPress={() => setShow(!show)} style={{ flexDirection: 'row', gap: 6, alignItems: 'center', paddingVertical: 4 }}>
              <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={18} color={t.muted} />
              <Text style={{ color: t.muted }}>{show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}</Text>
            </Pressable>
            {mode === 'login' && <Text accessibilityRole="button" onPress={() => go('forgot')} style={{ color: t.primary, fontFamily: font.button, paddingVertical: 4 }}>نسيتها؟</Text>}
          </View>
        )}
        {mode === 'signup' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Pressable accessibilityRole="checkbox" accessibilityLabel="أوافق على الشروط وسياسة الخصوصية" accessibilityState={{ checked: agreed }} onPress={() => setAgreed(!agreed)}>
              <Ionicons name={agreed ? 'checkbox' : 'square-outline'} size={26} color={t.primary} />
            </Pressable>
            <Text style={{ color: t.text, flex: 1 }}>أوافق على <Text accessibilityRole="link" onPress={() => router.push('/terms')} style={{ color: t.primary, textDecorationLine: 'underline' }}>الشروط وسياسة الخصوصية</Text></Text>
          </View>
        )}
        <Message error>{error}</Message>
        <Message>{info}</Message>
        <Button title={title} busy={busy} onPress={submit} />
        {(mode === 'forgot' || mode === 'code') && <Button title="رجوع لتسجيل الدخول" kind="link" onPress={() => go('login')} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
