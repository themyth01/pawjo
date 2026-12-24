import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { PetRow } from '../lib/cards';
import { useFavorites, usePets, usePlaces } from '../lib/data';
import { Section } from '../lib/filters';
import { norm } from '../lib/geo.mjs';
import { Input, Message, s, useTheme } from '../lib/ui';

export default function Search() {
  const t = useTheme();
  const params = useLocalSearchParams<{ q?: string }>();
  const [q, setQ] = useState(params.q ?? '');
  const { pets, error } = usePets();
  const { places, error: placesError } = usePlaces();
  const { favs, toggle } = useFavorites();
  const words = norm(q).split(/\s+/).filter(Boolean);
  const match = (...parts: string[]) => { const text = norm(parts.join(' ')); return words.every((w: string) => text.includes(w)); };
  const foundPets = words.length ? pets?.filter((p) => p.status === 'approved' && match(p.name, p.type, p.city, p.sex, p.description)) : [];
  const foundPlaces = words.length ? places?.filter((p) => match(p.name, p.kind === 'clinic' ? 'عيادة بيطرية' : 'محل', p.city, p.address, ...p.services)) : [];
  return (
    <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <Input icon="search" label="حيوان، عيادة، محل، خدمة..." value={q} onChangeText={setQ} autoFocus={!params.q} />
      <Message error>{error || placesError}</Message>
      {(!foundPets || !foundPlaces) && <ActivityIndicator color={t.primary} />}
      {!!words.length && foundPets?.length === 0 && foundPlaces?.length === 0 && <Message>ما لقينا إشي. جرّب كلمة ثانية.</Message>}
      {!!foundPlaces?.length && (
        <Section title="عيادات ومحلات">
          {foundPlaces.map((p) => (
            <Pressable key={p.id} accessibilityRole="button" onPress={() => router.push(`/places/${p.id}`)}
              style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, padding: 14 }}>
              <Ionicons name={p.kind === 'clinic' ? 'medkit' : 'storefront'} size={24} color={t.primary} />
              <View style={{ flex: 1, alignItems: 'flex-start' }}><Text style={{ color: t.text }}>{p.name}</Text><Text style={{ color: t.muted }}>{p.city}</Text></View>
            </Pressable>
          ))}
        </Section>
      )}
      {!!foundPets?.length && (
        <Section title="حيوانات للتبني">
          {foundPets.map((p) => <PetRow key={p.id} pet={p} fav={favs.includes(p.id)} onFav={() => toggle(p.id)} />)}
        </Section>
      )}
    </ScrollView>
  );
}
