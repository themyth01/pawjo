import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text, tr, rtl } from './i18n';
import { configured, supabase } from './supabase';
import { font, Stars, useTheme } from './ui';

export type Profile = { id: string; name: string; created_at: string; rating_avg: number | null; rating_count: number };

export function useProfile(id?: string) {
  const [profile, setProfile] = useState<Profile | null>();
  const load = useCallback(() => {
    if (!configured || !id) return setProfile(null);
    supabase.from('profiles').select('*').eq('id', id).maybeSingle().then(({ data }) => setProfile(data as Profile | null));
  }, [id]);
  useFocusEffect(load);
  return { profile, load };
}

export const memberSince = (iso: string) => {
  const d = new Date(iso);
  return tr`عضو منذ ${d.getMonth() + 1}/${d.getFullYear()}`;
};

export function Rating({ profile }: { profile: Profile }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
      {profile.rating_count ? <Stars value={Number(profile.rating_avg)} /> : null}
      <Text style={{ color: t.muted, fontSize: 13 }}>{profile.rating_count ? tr`\u200F${Number(profile.rating_avg).toFixed(1)} (${profile.rating_count} مقيّم)` : 'لا توجد تقييمات بعد'}</Text>
    </View>
  );
}

/** بطاقة المعلن في صفحة الإعلان */
export function Advertiser({ id }: { id: string }) {
  const t = useTheme();
  const { profile } = useProfile(id);
  if (!profile) return null;
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(`/users/${id}`)}
      style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: t.card, borderRadius: 20, borderWidth: 1, borderColor: t.line, padding: 14 }}>
      <Ionicons name="person-circle" size={52} color={t.primary} />
      <View style={{ flex: 1, gap: 2, alignItems: 'flex-start' }}>
        <Text style={{ fontFamily: font.heading, fontSize: 17, color: t.text }}>{profile.name || 'معلن'}</Text>
        <Rating profile={profile} />
        <Text style={{ color: t.muted, fontSize: 12 }}>{`\u200F${memberSince(profile.created_at)}`}</Text>
      </View>
      <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={20} color={t.muted} />
    </Pressable>
  );
}
