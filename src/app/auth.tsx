import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import { configured, supabase } from '../lib/supabase';
import { Button, font, Input, Message, s, useTheme } from '../lib/ui';

type Mode = 'login' | 'signup' | 'forgot' | 'code';

export default function Auth() {
  const t = useTheme();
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
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
        {mode === 'signup' && <Text style={{ color: t.text, fontFamily: font.button, fontSize: 18, textAlign: 'center' }}>{'انضم إلى عائلة PawJo\nوابدأ رحلتك مع الحيوانات الأليفة'}</Text>}
        {mode === 'signup' && <Input icon="person-outline" label="الاسم الكامل" value={name} onChangeText={setName} autoComplete="name" />}
        <Input icon="mail-outline" label="البريد الإلكتروني" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        {mode === 'code' && <Input label="الرمز" value={code} onChangeText={setCode} keyboardType="number-pad" />}
        {mode !== 'forgot' && <Input icon="lock-closed-outline" label={mode === 'code' ? 'كلمة المرور الجديدة' : 'كلمة المرور'} value={password} onChangeText={setPassword} secureTextEntry />}
        {mode === 'signup' && (
          <>
            <Input icon="lock-closed-outline" label="تأكيد كلمة المرور" value={confirm} onChangeText={setConfirm} secureTextEntry />
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} onPress={() => setAgreed(!agreed)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Ionicons name={agreed ? 'checkbox' : 'square-outline'} size={24} color={t.primary} />
              <Text style={{ color: t.text, flex: 1 }}>أوافق على الشروط وسياسة الخصوصية</Text>
            </Pressable>
            <Button title="اقرأ الشروط" kind="link" onPress={() => router.push('/terms')} />
          </>
        )}
        <Message error>{error}</Message>
        <Message>{info}</Message>
        <Button title={title} busy={busy} onPress={submit} />
        {mode === 'login' && <Button title="نسيت كلمة المرور؟" kind="link" onPress={() => go('forgot')} />}
        <Button title={mode === 'login' ? 'ما عندك حساب؟ أنشئ حساب' : 'رجوع لتسجيل الدخول'} kind="link" onPress={() => go(mode === 'login' ? 'signup' : 'login')} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
