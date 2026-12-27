import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, Switch, View } from 'react-native';
import { Lang, lang, setLang, Text, tr } from '../lib/i18n';
import { CityPicker } from '../lib/cities';
import { PasswordInput, weakPassword } from '../lib/password';
import { allowed, NotifyKind, setAllowed } from '../lib/messages';
import { NotifyPrompt } from '../lib/permissions';
import { supabase, useSession } from '../lib/supabase';
import { Button, Card, Chips, getThemeMode, Input, Message, s, setThemeMode, ThemeMode, useTheme } from '../lib/ui';

const MODES: [ThemeMode, string][] = [['system', 'حسب الجهاز'], ['light', 'فاتح'], ['dark', 'داكن']];
const LANGS: [Lang, string][] = [['ar', 'العربية'], ['en', 'English']];
const NOTES: [NotifyKind, string, string][] = [
  ['messages', 'رسائل التبني', 'إشعار عند وصول رسالة من صاحب إعلان أو من مهتم بالتبني.'],
  ['app', 'إشعارات التطبيق', 'أخبار PawJo وإعلاناته.'],
  ['shops', 'المحلات والعيادات', 'عروض المحلات والعيادات.'],
  ['reminders', 'التذكيرات', 'تذكير أسبوعي بتصفّح إعلانات التبني.'],
];
type Note = { text: string; error?: boolean };

export default function Settings() {
  const t = useTheme();
  const session = useSession();
  const me = session?.user.id;
  const [mode, setMode] = useState<ThemeMode>('system');
  const [notes, setNotes] = useState<Record<NotifyKind, boolean>>({ messages: true, app: true, shops: true, reminders: true });
  const [p, setP] = useState({ name: '', gender: '', city: '', phone: '' });
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState({ forEmail: '', current: '', next: '', confirm: '' });
  const [note, setNote] = useState<Record<string, Note>>({});
  const [busy, setBusy] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const say = (k: string, text: string, error = false) => setNote((o) => ({ ...o, [k]: { text, error } }));
  const msg = (k: string) => <Message error={note[k]?.error}>{note[k]?.text}</Message>;

  useEffect(() => {
    getThemeMode().then(setMode);
    NOTES.forEach(([k]) => allowed(k).then((on) => setNotes((o) => ({ ...o, [k]: on }))));
  }, []);
  useEffect(() => {
    if (!me) return;
    Promise.all([
      supabase.from('profiles').select('name').eq('id', me).maybeSingle(),
      supabase.from('profile_private').select('gender,city,phone').eq('id', me).maybeSingle(),
    ]).then(([a, b]) => setP({ name: a.data?.name ?? '', gender: b.data?.gender ?? '', city: b.data?.city ?? '', phone: b.data?.phone ? '0' + b.data.phone.slice(3) : '' }));
  }, [me]);

  // تحقق من كلمة المرور الحالية قبل أي تغيير حساس
  const verify = async (password: string) => !(await supabase.auth.signInWithPassword(session!.user.email ? { email: session!.user.email, password } : { phone: '+' + session!.user.phone, password })).error;
  async function run(key: string, job: () => Promise<void>) {
    setBusy(key); say(key, '');
    try { await job(); } finally { setBusy(''); }
  }

  const saveProfile = () => run('profile', async () => {
    if (!p.name.trim()) return say('profile', 'الاسم مطلوب.', true);
    const a = await supabase.from('profiles').update({ name: p.name.trim() }).eq('id', me!);
    const b = await supabase.from('profile_private').update({ gender: p.gender, city: p.city }).eq('id', me!);
    if (a.error || b.error) return say('profile', 'تعذر الحفظ. يرجى المحاولة مرة أخرى.', true);
    await supabase.auth.updateUser({ data: { name: p.name.trim() } });
    say('profile', 'تم حفظ البيانات.');
  });

  const saveEmail = () => run('email', async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return say('email', 'يرجى كتابة بريد صحيح.', true);
    if (!(await verify(pw.forEmail))) return say('email', 'كلمة المرور الحالية غير صحيحة.', true);
    const { error } = await supabase.auth.updateUser({ email: email.trim() });
    say('email', error ? 'تعذر حفظ البريد.' : 'أرسلنا رابط تأكيد. يُضاف البريد بعد تأكيده.', !!error);
  });

  const savePassword = () => run('password', async () => {
    if (weakPassword(pw.next)) return say('password', weakPassword(pw.next), true);
    if (pw.next !== pw.confirm) return say('password', 'كلمتا المرور غير متطابقتين.', true);
    if (!(await verify(pw.current))) return say('password', 'كلمة المرور الحالية غير صحيحة.', true);
    const { error } = await supabase.auth.updateUser({ password: pw.next });
    if (error) return say('password', 'تعذر تغيير كلمة المرور.', true);
    await supabase.auth.signOut({ scope: 'others' });
    setPw((o) => ({ ...o, current: '', next: '', confirm: '' }));
    say('password', 'تم تغيير كلمة المرور.');
  });

  const deleteAccount = () => run('delete', async () => {
    if (!confirmDelete) { setConfirmDelete(true); return say('delete', 'سيُحذف حسابك وإعلاناتك ورسائلك نهائياً. يرجى الضغط مرة أخرى للتأكيد.', true); }
    const { data } = await supabase.storage.from('pet-photos').list(me!, { limit: 1000 });
    if (data?.length) await supabase.storage.from('pet-photos').remove(data.map((f) => `${me}/${f.name}`));
    const chat = await supabase.storage.from('chat-media').list(me!, { limit: 1000 });
    if (chat.data?.length) await supabase.storage.from('chat-media').remove(chat.data.map((f) => `${me}/${f.name}`));
    const { error } = await supabase.rpc('delete_account');
    if (error) return say('delete', 'تعذر حذف الحساب.', true);
    await supabase.auth.signOut({ scope: 'local' });
    router.replace('/home');
  });

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
        <Card title="المظهر" icon="contrast">
          <Chips options={MODES.map((m) => m[1])} value={MODES.find((m) => m[0] === mode)![1]} onChange={(label) => { const next = MODES.find((m) => m[1] === label)![0]; setMode(next); setThemeMode(next); }} />
        </Card>
        <Card title="اللغة" icon="language">
          <Chips options={LANGS.map((l) => l[1])} value={LANGS.find((l) => l[0] === lang)![1]} onChange={(label) => { const next = LANGS.find((l) => l[1] === label)![0]; if (next !== lang) setLang(next); }} />
          <Text style={{ color: t.muted, fontSize: 13 }}>يُعاد تشغيل التطبيق عند تغيير اللغة.</Text>
        </Card>
        <Card title="الإشعارات" icon="notifications">
          <NotifyPrompt />
          {NOTES.map(([kind, title, hint]) => (
            <View key={kind} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1, alignItems: 'flex-start' }}>
                <Text style={{ color: t.text, fontSize: 16 }}>{title}</Text>
                <Text style={{ color: t.muted, fontSize: 13 }}>{hint}</Text>
              </View>
              <Switch accessibilityLabel={tr(title)} value={notes[kind]} onValueChange={(on) => { setNotes((o) => ({ ...o, [kind]: on })); setAllowed(kind, on).catch(() => {}); }} />
            </View>
          ))}
        </Card>
        <Card title="الدعم والقوانين" icon="help-buoy">
          <Button title="الإبلاغ والدعم" kind="secondary" onPress={() => router.push('/support')} />
          <Button title="شروط الاستخدام" kind="secondary" onPress={() => router.push('/terms')} />
          <Button title="سياسة الخصوصية" kind="secondary" onPress={() => router.push('/privacy')} />
        </Card>
        {session ? (
          <>
            <Card title="البيانات الشخصية" icon="person">
              <Input label="اسم المستخدم" value={p.name} onChangeText={(name) => setP({ ...p, name })} maxLength={40} />
              <Chips options={['ذكر', 'أنثى']} value={p.gender} onChange={(gender) => setP({ ...p, gender })} />
              <CityPicker allowAll={false} city={p.city} onCity={(city) => setP((o) => ({ ...o, city }))} />
              {!!p.phone && <Text style={{ color: t.muted }}>{tr`\u200Fرقم الهاتف: ${p.phone} (لا يظهر للآخرين)`}</Text>}
              {msg('profile')}
              <Button title="حفظ البيانات" busy={busy === 'profile'} onPress={saveProfile} />
            </Card>
            <Card title="البريد الإلكتروني (اختياري)" icon="mail">
              <Message>{session.user.email ? `\u200F${session.user.email}` : 'يرجى إضافة البريد الإلكتروني لتتمكنوا من استعادة كلمة المرور.'}</Message>
              <Input icon="mail-outline" label="البريد الإلكتروني" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
              <PasswordInput label="كلمة المرور الحالية" value={pw.forEmail} onChange={(forEmail) => setPw({ ...pw, forEmail })} />
              {msg('email')}
              <Button title="حفظ البريد" kind="secondary" busy={busy === 'email'} onPress={saveEmail} />
            </Card>
            <Card title="تغيير كلمة المرور" icon="key">
              <PasswordInput label="كلمة المرور الحالية" value={pw.current} onChange={(current) => setPw({ ...pw, current })} />
              <PasswordInput label="كلمة المرور الجديدة" value={pw.next} onChange={(next) => setPw({ ...pw, next })} />
              <PasswordInput label="تأكيد كلمة المرور الجديدة" value={pw.confirm} onChange={(confirm) => setPw({ ...pw, confirm })} />
              {msg('password')}
              <Button title="تغيير كلمة المرور" kind="secondary" busy={busy === 'password'} onPress={savePassword} />
            </Card>
            <Button title="تسجيل الخروج" kind="secondary" onPress={() => supabase.auth.signOut({ scope: 'local' })} />
            {msg('delete')}
            <Button title={confirmDelete ? 'تأكيد حذف الحساب' : 'حذف الحساب'} kind="link" busy={busy === 'delete'} onPress={deleteAccount} />
          </>
        ) : (
          <Button title="تسجيل الدخول لإدارة حسابك" onPress={() => router.push('/auth?mode=login')} />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
