import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Text, tr, trAge, rtl } from './i18n';
import { petImage } from './data';
import { Pet } from './supabase';
import { font, useTheme } from './ui';

export function PetCard({ pet: p, fav, onFav, small }: { pet: Pet; fav: boolean; onFav: () => void; small?: boolean }) {
  const t = useTheme();
  const badge = p.status === 'pending' ? 'بانتظار المراجعة' : p.status === 'rejected' ? 'مرفوض' : p.id.startsWith('sample') ? 'مثال' : 'متاح للتبني';
  return (
    <View style={{ backgroundColor: t.card, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: t.line, flex: small ? 1 : undefined }}>
      <Pressable accessibilityRole="button" accessibilityLabel={p.name} onPress={() => router.push(`/pets/${p.id}`)}>
        <Image source={petImage(p)} contentFit={p.photo_path || p.id.startsWith('sample') ? 'cover' : 'contain'} style={{ width: '100%', height: small ? 120 : 190 }} />
        <View style={{ padding: 12, gap: 2 }}>
          <Text numberOfLines={1} style={{ fontFamily: font.heading, fontSize: small ? 16 : 20, color: t.text }}>{p.name}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="location" size={13} color={t.muted} />
            <Text numberOfLines={1} style={{ color: t.muted, flexShrink: 1 }}>{`${rtl ? '\u200F' : ''}${trAge(p.age)} • ${tr(p.city)}`}</Text>
          </View>
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={tr(fav ? 'إزالة من المفضلة' : 'أضف للمفضلة')} onPress={onFav}
        style={{ position: 'absolute', top: 8, right: 8, backgroundColor: '#F9F5EB', borderRadius: 20, padding: 7 }}>
        <Ionicons name={fav ? 'heart' : 'heart-outline'} size={18} color={fav ? '#D93A2B' : '#0F5132'} />
      </Pressable>
      {!small && (
        <View pointerEvents="none" style={{ position: 'absolute', top: 150, left: 10, backgroundColor: t.hero, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 5 }}>
          <Text style={{ color: '#F9F5EB', fontFamily: font.button }}>{badge}</Text>
        </View>
      )}
    </View>
  );
}

export function PetRow({ pet: p, fav, onFav }: { pet: Pet; fav: boolean; onFav: () => void }) {
  const t = useTheme();
  const sample = p.id.startsWith('sample');
  const status = p.status === 'pending' ? 'بانتظار المراجعة' : p.status === 'rejected' ? 'مرفوض' : sample ? 'مثال' : '';
  const badges = [p.vaccinated && 'مطعّم', p.neutered && 'معقّم', p.healthy && 'صحة جيدة'].filter(Boolean) as string[];
  return (
    <View style={{ backgroundColor: t.card, borderRadius: 20, borderWidth: 1, borderColor: t.line }}>
      <Pressable accessibilityRole="button" accessibilityLabel={p.name} onPress={() => router.push(`/pets/${p.id}`)} style={{ flexDirection: 'row', gap: 12, padding: 10 }}>
        <Image source={petImage(p)} contentFit={p.photo_path || sample ? 'cover' : 'contain'} style={{ width: 118, height: 134, borderRadius: 14 }} />
        <View style={{ flex: 1, gap: 5, alignItems: 'flex-start' }}>
          <Text numberOfLines={1} style={{ fontFamily: font.heading, fontSize: 19, color: t.text, paddingEnd: 34 }}>{p.name}</Text>
          <Text style={{ color: t.muted }}>{`${rtl ? '\u200F' : ''}${tr(p.type)} • ${tr(p.sex)} • ${trAge(p.age)}`}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="location" size={13} color={t.muted} />
            <Text style={{ color: t.muted }}>{[p.city, p.area].filter(Boolean).map((x) => tr(x!)).join(tr('، '))}</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
            {badges.map((b) => <Text key={b} style={{ color: t.primary, fontSize: 12, backgroundColor: t.bg, borderRadius: 9, paddingHorizontal: 8, paddingVertical: 3 }}>{b}</Text>)}
          </View>
          {!!status && <Text style={{ color: t.muted, fontSize: 12 }}>{status}</Text>}
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={tr(fav ? 'إزالة من المفضلة' : 'أضف للمفضلة')} onPress={onFav} style={{ position: 'absolute', top: 8, end: 8, padding: 8 }}>
        <Ionicons name={fav ? 'heart' : 'heart-outline'} size={22} color={fav ? '#D93A2B' : t.primary} />
      </Pressable>
    </View>
  );
}
