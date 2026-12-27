import { ActivityIndicator, ScrollView } from 'react-native';
import { PetRow } from '../lib/cards';
import { useFavorites, usePets } from '../lib/data';
import { Message, s } from '../lib/ui';

export default function Favorites() {
  const { pets, error } = usePets();
  const { favs, toggle } = useFavorites();
  const items = pets?.filter((p) => favs.includes(p.id));
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.page}>
      <Message error>{error}</Message>
      {!items && <ActivityIndicator />}
      {items?.length === 0 && <Message>يرجى الضغط على رمز القلب في أي إعلان ليظهر هنا.</Message>}
      {items?.map((p) => <PetRow key={p.id} pet={p} fav onFav={() => toggle(p.id)} />)}
    </ScrollView>
  );
}
