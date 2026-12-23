import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { configured, Pet, photoUrl, supabase, useSession } from '../../lib/supabase';
import { Button, Chips, CITIES, font, Input, Message, s, TYPES, useTheme } from '../../lib/ui';

export default function Pets() {
  const t = useTheme();
  const session = useSession();
  const [pets, setPets] = useState<Pet[]>();
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [city, setCity] = useState('');
  const [showCities, setShowCities] = useState(false);

  const load = useCallback(async () => {
    if (!configured) { setPets([]); setError('التطبيق مش مربوط بقاعدة البيانات. انسخ ‎.env.example إلى ‎.env وعبّيه.'); return; }
    // shortcut: آخر 200 إعلان والبحث على الجهاز؛ لما يكثروا بدها صفحات وبحث بالسيرفر
    const { data, error } = await supabase.from('pets').select('*').order('created_at', { ascending: false }).limit(200);
    setError(error ? 'ما قدرنا نحمّل الإعلانات. تأكد من الإنترنت واسحب للتحديث.' : '');
    if (data) setPets(data as Pet[]);
    else setPets((p) => p ?? []);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load, session?.user.id]));

  const shown = pets?.filter((p) => (!type || p.type === type) && (!city || p.city === city) && (p.name + ' ' + p.description).includes(q.trim()));

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['bottom']}>
      <FlatList
        data={shown}
        keyExtractor={(p) => p.id}
        contentContainerStyle={s.page}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <Input label="بحث" value={q} onChangeText={setQ} placeholder="اسم أو وصف" />
            <Chips options={TYPES} value={type} onChange={setType} all="الكل" />
            <Button title={city || 'كل المدن'} kind="secondary" onPress={() => setShowCities(!showCities)} />
            {showCities && <Chips options={CITIES} value={city} onChange={(c) => { setCity(c); setShowCities(false); }} all="كل المدن" />}
            <Button title="+ أضف حيوان للتبني" onPress={() => router.push(session ? '/pets/new' : '/auth?mode=login')} />
            {session
              ? <Button title="تسجيل الخروج" kind="link" onPress={() => supabase.auth.signOut()} />
              : <Button title="تسجيل الدخول" kind="link" onPress={() => router.push('/auth?mode=login')} />}
            <Message error>{error}</Message>
          </View>
        }
        ListEmptyComponent={shown ? <Message>{pets?.length ? 'ما في نتائج.' : 'ما في إعلانات لسا. كن أول من يضيف.'}</Message> : <ActivityIndicator color={t.primary} />}
        renderItem={({ item: p }) => (
          <Pressable accessibilityRole="button" onPress={() => router.push(`/pets/${p.id}`)}
            style={{ backgroundColor: t.card, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: t.line }}>
            <Image source={photoUrl(p.photo_path) ?? require('../../../assets/mark.png')} contentFit={p.photo_path ? 'cover' : 'contain'} style={{ width: '100%', height: 210 }} accessibilityLabel={p.name} />
            <View style={{ padding: 14, gap: 2 }}>
              <Text style={{ fontFamily: font.heading, fontSize: 20, color: t.text }}>{p.name}</Text>
              <Text style={{ color: t.muted }}>{`${p.type} · ${p.age} · ${p.city}`}</Text>
              {p.status !== 'approved' && <Text style={{ color: t.muted }}>{p.status === 'pending' ? '⏳ بانتظار المراجعة' : 'مرفوض'}</Text>}
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
