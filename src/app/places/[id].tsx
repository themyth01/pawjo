import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { ReactNode, useState } from 'react';
import { ActivityIndicator, Linking, ScrollView, Text, View } from 'react-native';
import { usePlaces } from '../../lib/data';
import { Button, font, Icon, Message, s, useTheme } from '../../lib/ui';

export default function PlaceDetails() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { places, error } = usePlaces();
  const [problem, setProblem] = useState('');
  const p = places?.find((x) => x.id === id);

  if (!places) return <ActivityIndicator color={t.primary} style={{ marginTop: 40 }} />;
  if (!p) return <Message>{error || 'المكان مش موجود.'}</Message>;

  const open = (url: string) => Linking.openURL(url).catch(() => setProblem('ما قدرنا نفتح الرابط.'));
  const map = p.maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([p.name, p.address, p.city, 'الأردن'].join(' '))}`;
  const card = (title: string, icon: Icon, body: ReactNode) => (
    <View style={{ backgroundColor: t.card, borderRadius: 20, borderWidth: 1, borderColor: t.line, padding: 16, gap: 8, alignItems: 'flex-start' }}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Ionicons name={icon} size={20} color={t.primary} />
        <Text style={{ fontFamily: font.heading, fontSize: 17, color: t.text }}>{title}</Text>
      </View>
      {body}
    </View>
  );
  const line = (text: string) => <Text style={{ color: t.text, fontSize: 16, lineHeight: 26 }}>{`\u200F${text}`}</Text>;

  return (
    <ScrollView contentContainerStyle={s.page}>
      <View style={{ alignItems: 'center', gap: 6, backgroundColor: '#0F5132', borderRadius: 24, padding: 24 }}>
        <Ionicons name={p.kind === 'clinic' ? 'medkit' : 'storefront'} size={52} color="#F9F5EB" />
        <Text style={{ fontFamily: font.heading, fontSize: 24, color: '#F9F5EB', textAlign: 'center' }}>{p.name}</Text>
        <Text style={{ color: '#F9F5EB' }}>{p.kind === 'clinic' ? 'عيادة بيطرية' : 'محل مستلزمات'}</Text>
      </View>
      {!!p.about && card('نبذة', 'information-circle', line(p.about))}
      {p.services.length > 0 && card(p.kind === 'clinic' ? 'الخدمات' : 'المتوفر', 'list', (
        <View style={s.chips}>
          {p.services.map((x) => <Text key={x} style={[s.chip, { color: t.text, borderColor: t.line }]}>{x}</Text>)}
        </View>
      ))}
      {p.price_from != null && card(p.kind === 'clinic' ? 'الكشفية' : 'الأسعار', 'pricetag', line(`تبدأ من ${p.price_from} د.أ`))}
      {!!p.hours && card('الدوام', 'time', line(p.hours))}
      {card('الموقع', 'location', (
        <>
          {line([p.city, p.address].filter(Boolean).join(' • '))}
          <Button title="افتح على الخريطة" kind="secondary" onPress={() => open(map)} style={{ alignSelf: 'stretch' }} />
        </>
      ))}
      {card('رقم التواصل', 'call', p.phone ? (
        <>
          <Text selectable style={{ color: t.text, fontSize: 18 }}>{`\u200E${p.phone}`}</Text>
          <Button title="اتصال" onPress={() => open(`tel:${p.phone}`)} style={{ alignSelf: 'stretch' }} />
        </>
      ) : line('ما في رقم مسجّل.'))}
      <Message error>{problem}</Message>
    </ScrollView>
  );
}
