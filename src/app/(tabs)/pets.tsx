import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';
import { PetCard } from '../../lib/cards';
import { useFavorites, usePets } from '../../lib/data';
import { Button, Chips, CITIES, Input, Message, s, TYPES, useTheme } from '../../lib/ui';

export default function Pets() {
  const t = useTheme();
  const params = useLocalSearchParams<{ q?: string; city?: string }>();
  const { pets, error, load } = usePets();
  const { favs, toggle } = useFavorites();
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [city, setCity] = useState('');
  const [showCities, setShowCities] = useState(false);
  useEffect(() => { setQ(params.q ?? ''); setCity(params.city ?? ''); }, [params.q, params.city]);

  const shown = pets?.filter((p) => (!type || p.type === type) && (!city || p.city === city) && (p.name + ' ' + p.description).includes(q.trim()));

  return (
    <FlatList
      data={shown}
      keyExtractor={(p) => p.id}
      contentContainerStyle={s.page}
      refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <Input icon="search" label="اسم أو وصف" value={q} onChangeText={setQ} />
          <Chips options={TYPES} value={type} onChange={setType} all="الكل" />
          <Button title={city || 'كل المدن'} kind="secondary" onPress={() => setShowCities(!showCities)} />
          {showCities && <Chips options={CITIES} value={city} onChange={(c) => { setCity(c); setShowCities(false); }} all="كل المدن" />}
          <Message error>{error}</Message>
        </View>
      }
      ListEmptyComponent={shown ? <Message>{pets?.length ? 'ما في نتائج.' : 'ما في إعلانات لسا. كن أول من يضيف.'}</Message> : <ActivityIndicator color={t.primary} />}
      renderItem={({ item: p }) => <PetCard pet={p} fav={favs.includes(p.id)} onFav={() => toggle(p.id)} />}
    />
  );
}
