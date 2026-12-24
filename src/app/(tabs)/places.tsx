import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Text, View } from 'react-native';
import { Place, SAMPLE_PLACES } from '../../lib/data';
import { configured, supabase } from '../../lib/supabase';
import { Button, Chips, font, Input, Message, s, useTheme } from '../../lib/ui';

const KINDS = { clinic: 'عيادات', shop: 'محلات' };

export default function Places() {
  const t = useTheme();
  const params = useLocalSearchParams<{ kind?: Place['kind'] }>();
  const [places, setPlaces] = useState<Place[] | undefined>(configured ? undefined : SAMPLE_PLACES);
  const [error, setError] = useState('');
  const [kind, setKind] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => setKind(params.kind ? KINDS[params.kind] : ''), [params.kind]);
  useFocusEffect(useCallback(() => {
    if (!configured) return;
    supabase.from('places').select('*').order('name').then(({ data, error }) => {
      setError(error ? 'ما قدرنا نحمّل الأماكن.' : '');
      setPlaces((old) => (data as Place[] | null) ?? old ?? []);
    });
  }, []));

  const open = (url: string) => Linking.openURL(url).catch(() => setError('ما قدرنا نفتح الرابط.'));
  const shown = places?.filter((p) => (!kind || KINDS[p.kind] === kind) && (p.name + ' ' + p.city + ' ' + p.address).includes(q.trim()));

  return (
    <FlatList
      data={shown}
      keyExtractor={(p) => p.id}
      contentContainerStyle={s.page}
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <Input icon="search" label="ابحث عن محل أو عيادة..." value={q} onChangeText={setQ} />
          <Chips options={Object.values(KINDS)} value={kind} onChange={setKind} all="الكل" />
          <Message error>{error}</Message>
        </View>
      }
      ListEmptyComponent={shown ? <Message>ما في أماكن لسا.</Message> : <ActivityIndicator color={t.primary} />}
      renderItem={({ item: p }) => (
        <View style={{ backgroundColor: t.card, borderRadius: 20, borderWidth: 1, borderColor: t.line, padding: 14, gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <Ionicons name={p.kind === 'clinic' ? 'medkit' : 'storefront'} size={28} color={t.primary} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.heading, fontSize: 18, color: t.text }}>{p.name}</Text>
              <Text style={{ color: t.muted }}>{[p.city, p.address].filter(Boolean).join(' • ')}</Text>
            </View>
          </View>
          {!!p.phone && <Button title={`اتصال ‎${p.phone}`} onPress={() => open(`tel:${p.phone}`)} />}
          {!!p.maps_url && <Button title="افتح على الخريطة" kind="secondary" onPress={() => open(p.maps_url)} />}
        </View>
      )}
    />
  );
}
