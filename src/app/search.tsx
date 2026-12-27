import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Text, tr } from '../lib/i18n';
import { PetRow } from '../lib/cards';
import { KINDS, useFavorites, usePets, usePlaces } from '../lib/data';
import { Section } from '../lib/filters';
import { matches, petText, suggest } from '../lib/search.mjs';
import { Chips, CITIES, Input, Message, s, useTheme } from '../lib/ui';

export default function Search() {
  const t = useTheme();
  const params = useLocalSearchParams<{ q?: string }>();
  const [q, setQ] = useState(params.q ?? '');
  const { pets, error } = usePets();
  const { places, error: placesError } = usePlaces();
  const { favs, toggle } = useFavorites();
  const has = !!q.trim();
  const foundPets = has ? pets?.filter((p) => p.status === 'approved' && matches(petText(p), q)) : [];
  const foundPlaces = has ? places?.filter((p) => matches([p.name, KINDS[p.kind].one, tr(KINDS[p.kind].one), p.city, tr(p.city), p.address, ...p.services, ...p.services.map((x) => tr(x))].join(' '), q)) : [];
  const hints: string[] = suggest(q, CITIES);
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
      <Input icon="search" label="حيوان، عيادة، محل، خدمة..." value={q} onChangeText={setQ} autoFocus={!params.q} />
      {!!hints.length && <Chips options={hints} value="" onChange={setQ} />}
      <Message error>{error || placesError}</Message>
      {(!foundPets || !foundPlaces) && <ActivityIndicator color={t.primary} />}
      {has && foundPets?.length === 0 && foundPlaces?.length === 0 && <Message>لا توجد نتائج. يرجى البحث بكلمة أخرى.</Message>}
      {!!foundPlaces?.length && (
        <Section title="العيادات والمحلات والخدمات">
          {foundPlaces.map((p) => (
            <Pressable key={p.id} accessibilityRole="button" onPress={() => router.push(`/places/${p.id}`)}
              style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, padding: 14 }}>
              <Ionicons name={KINDS[p.kind].icon} size={24} color={t.primary} />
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
