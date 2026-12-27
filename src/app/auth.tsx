import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Pressable, ScrollView, useColorScheme, View } from 'react-native';
import { Text, tr } from '../lib/i18n';
import { PasswordInput, weakPassword } from '../lib/password';
import { jordanPhone } from '../lib/phone.mjs';
import { configured, supabase } from '../lib/supabase';
import { Button, font, Input, Message, s, useTheme } from '../lib/ui';

type Mode = 'login' | 'signup' | 'forgot' | 'code';

export default function Auth() {
  const t = useTheme();
  const dark = useColorScheme() === 'dark';
  const [phone, setPhone] = useState('');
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
    const mail = /^\S+@\S+\.\S+$/.test(email.trim());
    if (mode === 'login' && !mail && !jordanPhone(email)) return 'يرجى إدخال رقم الهاتف (07XXXXXXXX) أو البريد الإلكتروني.';
    if ((mode === 'forgot' || mode === 'code') && !mail) return 'يرجى كتابة بريد إلكتروني صحيح.';
    if (mode === 'forgot') return '';
    if (mode === 'login') return password ? '' : 'يرجى إدخال كلمة المرور.';
    if (weakPassword(password)) return weakPassword(password);
    if (mode === 'signup') {
      if (!name.trim()) return 'الاسم مطلوب.';
      if (!jordanPhone(phone)) return 'يرجى كتابة رقم هاتف أردني صحيح، مثل 07XXXXXXXX';
      if (password !== confirm) return 'كلمتا المرور غير متطابقتين.';
      if (!agreed) return 'يجب الموافقة على شروط الاستخدام وسياسة الخصوصية.';
    }
    if (mode === 'code' && !code.trim()) return 'يرجى إدخال الرمز المرسل إليكم.';
    return '';
  }

  async function submit() {
    if (!configured) return setError('نسخة معاينة: التطبيق غير مرتبط بقاعدة البيانات بعد.');
    const bad = invalid();
    if (bad) return setError(bad);
    setBusy(true); setError(''); setInfo('');
    const mail = email.trim();
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword(mail.includes('@') ? { email: mail, password } : { phone: '+' + jordanPhone(mail), password });
        if (error) return setError('تعذر تسجيل الدخول. يرجى التحقق من رقم الهاتف أو البريد وكلمة المرور.');
        await supabase.auth.signOut({ scope: 'others' }); // جهاز واحد لكل حساب
        done();
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ phone: '+' + jordanPhone(phone), password, options: { data: { name: name.trim(), phone: jordanPhone(phone) } } });
        if (error) return setError('تعذر إنشاء الحساب. قد يكون رقم الهاتف مستخدماً.');
        if (data.session) return done();
        go('login'); setInfo('تم إنشاء الحساب. يرجى تسجيل الدخول.');
      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(mail);
        if (error) return setError('تعذر إرسال الرمز. يرجى المحاولة لاحقاً.');
        go('code'); setInfo('إذا كان البريد مسجّلاً فسيصلكم رمز.');
      } else {
        const v = await supabase.auth.verifyOtp({ email: mail, token: code.trim(), type: 'recovery' });
        if (v.error) return setError('الرمز غير صحيح أو انتهت صلاحيته.');
        const u = await supabase.auth.updateUser({ password });
        if (u.error) return setError('تعذر تغيير كلمة المرور. يرجى اختيار كلمة مختلفة.');
        await supabase.auth.signOut({ scope: 'others' });
        done();
      }
    } finally {
      setBusy(false);
    }
  }

  const title = { login: 'تسجيل الدخول', signup: 'إنشاء حساب', forgot: 'أرسل رمز الاستعادة', code: 'غيّر كلمة المرور' }[mode];
  const heading = { login: 'مرحباً بعودتكم', signup: 'انضم إلى عائلة PawJo', forgot: 'استعادة كلمة المرور', code: 'كلمة مرور جديدة' }[mode];
  const sub = { login: 'يرجى تسجيل الدخول للتواصل وإضافة الإعلانات', signup: 'وابدأ رحلتك مع الحيوانات الأليفة', forgot: 'للحسابات التي أضافت بريداً: سنرسل رمزاً إليه', code: 'يرجى إدخال الرمز المرسل إليكم' }[mode];
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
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
        {mode === 'signup' && <Input icon="call-outline" label="رقم الهاتف (07XXXXXXXX)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" />}
        {mode !== 'signup' && <Input icon={mode === 'login' ? 'person-outline' : 'mail-outline'} label={mode === 'login' ? 'رقم الهاتف أو البريد' : 'البريد الإلكتروني'} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />}
        {mode === 'code' && <Input icon="keypad-outline" label="الرمز" value={code} onChangeText={setCode} keyboardType="number-pad" />}
        {mode !== 'forgot' && <PasswordInput label={mode === 'code' ? 'كلمة المرور الجديدة' : 'كلمة المرور'} value={password} onChange={setPassword} />}
        {mode === 'signup' && <PasswordInput label="تأكيد كلمة المرور" value={confirm} onChange={setConfirm} />}
        {mode === 'login' && <Text accessibilityRole="button" onPress={() => go('forgot')} style={{ color: t.primary, fontFamily: font.button, paddingVertical: 4 }}>هل نسيت كلمة المرور؟</Text>}
        {mode === 'signup' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Pressable accessibilityRole="checkbox" accessibilityLabel={tr("أوافق على شروط الاستخدام وسياسة الخصوصية")} accessibilityState={{ checked: agreed }} onPress={() => setAgreed(!agreed)}>
              <Ionicons name={agreed ? 'checkbox' : 'square-outline'} size={26} color={t.primary} />
            </Pressable>
            <Text style={{ color: t.text, flex: 1 }}>أوافق على <Text accessibilityRole="link" onPress={() => router.push('/terms')} style={{ color: t.primary, textDecorationLine: 'underline' }}>شروط الاستخدام</Text> و<Text accessibilityRole="link" onPress={() => router.push('/privacy')} style={{ color: t.primary, textDecorationLine: 'underline' }}>سياسة الخصوصية</Text></Text>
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
