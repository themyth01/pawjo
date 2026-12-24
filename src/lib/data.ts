import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { configured, Pet, photoUrl, supabase } from './supabase';

export type Place = { id: string; kind: 'shop' | 'clinic'; name: string; city: string; address: string; phone: string; maps_url: string };

// وضع المعاينة: أمثلة معلّمة بوضوح، وبتختفي أول ما يتربط Supabase
const sample = (id: string, name: string, type: string, age: string, sex: string, description: string): Pet => ({
  id, owner: '', name, type, age, sex, city: 'عمّان', description, photo_path: null, status: 'approved',
  healthy: true, vaccinated: true, neutered: sex === 'أنثى', extra_photos: [],
});
export const SAMPLE_PETS: Pet[] = [
  sample('sample-cat', 'قطة صغيرة', 'قط', '6 أشهر', 'أنثى', 'قطة لطيفة ومرحة، تبحث عن منزل مليء بالحب والاهتمام.'),
  sample('sample-dog', 'كلب ودود', 'كلب', 'سنة', 'ذكر', 'كلب مرح ومتعوّد على الناس.'),
  sample('sample-kitten', 'قطة لطيفة', 'قط', '6 أشهر', 'أنثى', 'هادئة وبتحب اللعب.'),
];
const SAMPLE_IMAGES: Record<string, number> = {
  'sample-cat': require('../../assets/preview/cat.jpg'),
  'sample-dog': require('../../assets/preview/dog.jpg'),
  'sample-kitten': require('../../assets/preview/kitten.jpg'),
};
export const SAMPLE_PLACES: Place[] = [
  { id: 's1', kind: 'clinic', name: 'عيادة بيطرية (مثال)', city: 'عمّان', address: 'عنوان العيادة', phone: '', maps_url: '' },
  { id: 's2', kind: 'shop', name: 'محل مستلزمات (مثال)', city: 'إربد', address: 'عنوان المحل', phone: '', maps_url: '' },
];

export const petImages = (p: Pet) =>
  SAMPLE_IMAGES[p.id] ? [SAMPLE_IMAGES[p.id]] : [p.photo_path, ...(p.extra_photos ?? [])].filter(Boolean).map((x) => photoUrl(x!)!);
export const petImage = (p: Pet) => petImages(p)[0] ?? require('../../assets/mark.png');

export function usePets() {
  const [pets, setPets] = useState<Pet[] | undefined>(configured ? undefined : SAMPLE_PETS);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    if (!configured) return;
    // shortcut: آخر 200 إعلان والفلترة على الجهاز؛ لما يكثروا بدها صفحات وبحث بالسيرفر
    const { data, error } = await supabase.from('pets').select('*').order('created_at', { ascending: false }).limit(200);
    setError(error ? 'ما قدرنا نحمّل الإعلانات. تأكد من الإنترنت واسحب للتحديث.' : '');
    setPets((old) => (data as Pet[] | null) ?? old ?? []);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return { pets, error, load };
}

// المفضلة محفوظة على الجهاز
export function useFavorites() {
  const [favs, setFavs] = useState<string[]>([]);
  useFocusEffect(useCallback(() => { AsyncStorage.getItem('favs').then((v) => setFavs(v ? JSON.parse(v) : [])); }, []));
  const toggle = (id: string) => setFavs((old) => {
    const next = old.includes(id) ? old.filter((x) => x !== id) : [...old, id];
    AsyncStorage.setItem('favs', JSON.stringify(next));
    return next;
  });
  return { favs, toggle };
}
