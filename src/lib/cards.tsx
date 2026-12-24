import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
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
            <Text numberOfLines={1} style={{ color: t.muted, flexShrink: 1 }}>{`\u200F${p.age} • ${p.city}`}</Text>
          </View>
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={fav ? 'إزالة من المفضلة' : 'أضف للمفضلة'} onPress={onFav}
        style={{ position: 'absolute', top: 8, right: 8, backgroundColor: '#fff', borderRadius: 20, padding: 7 }}>
        <Ionicons name={fav ? 'heart' : 'heart-outline'} size={18} color={fav ? '#D93A2B' : '#0F5132'} />
      </Pressable>
      {!small && (
        <View pointerEvents="none" style={{ position: 'absolute', top: 150, left: 10, backgroundColor: '#0F5132', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 5 }}>
          <Text style={{ color: '#F9F5EB', fontFamily: font.button }}>{badge}</Text>
        </View>
      )}
    </View>
  );
}
