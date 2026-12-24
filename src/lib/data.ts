import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ageText } from './age.mjs';
import { configured, Pet, photoUrl, supabase } from './supabase';

export type Place = { id: string; kind: 'shop' | 'clinic'; name: string; city: string; address: string; phone: string; maps_url: string; about: string; hours: string; services: string[]; price_from: number | null; lat?: number | null; lng?: number | null };

// وضع المعاينة: أمثلة معلّمة بوضوح، وبتختفي أول ما يتربط Supabase
const sample = (id: string, name: string, type: string, months: number, sex: string, description: string): Pet => ({
  id, owner: '', name, type, age: ageText(months), age_months: months, sex, city: 'عمّان', description, photo_path: null, status: 'approved',
  healthy: true, vaccinated: true, neutered: sex === 'أنثى', extra_photos: [],
});
export const SAMPLE_PETS: Pet[] = [
  sample('sample-cat', 'قطة صغيرة', 'قط', 6, 'أنثى', 'قطة لطيفة ومرحة، تبحث عن منزل مليء بالحب والاهتمام.'),
  sample('sample-dog', 'كلب ودود', 'كلب', 12, 'ذكر', 'كلب مرح ومتعوّد على الناس.'),
  sample('sample-kitten', 'قطة لطيفة', 'قط', 4, 'أنثى', 'هادئة وبتحب اللعب.'),
];
const SAMPLE_IMAGES: Record<string, number> = {
  'sample-cat': require('../../assets/preview/cat.jpg'),
  'sample-dog': require('../../assets/preview/dog.jpg'),
  'sample-kitten': require('../../assets/preview/kitten.jpg'),
};
export const SAMPLE_PLACES: Place[] = [
  { id: 's1', kind: 'clinic', name: 'عيادة بيطرية (مثال)', city: 'عمّان', address: 'عنوان العيادة', phone: '', maps_url: '', about: 'هون بتظهر نبذة عن العيادة والأطباء.', hours: 'السبت – الخميس، 10 ص – 8 م', services: ['فحص', 'تطعيم', 'تعقيم', 'جراحة'], price_from: 10, lat: 31.955, lng: 35.91 },
  { id: 's2', kind: 'shop', name: 'محل مستلزمات (مثال)', city: 'إربد', address: 'عنوان المحل', phone: '', maps_url: '', about: 'هون بتظهر نبذة عن المحل.', hours: 'يومياً، 9 ص – 10 م', services: ['طعام', 'ألعاب', 'رمل قطط'], price_from: 2, lat: 32.556, lng: 35.85 },
];

export const petImages = (p: Pet) =>
  SAMPLE_IMAGES[p.id] ? [SAMPLE_IMAGES[p.id]] : [p.photo_path, ...(p.extra_photos ?? [])].filter(Boolean).map((x) => photoUrl(x!)!);
export const petImage = (p: Pet) => petImages(p)[0] ?? require('../../assets/mark.png');

export function usePets() {
  const [pets, setPets] = useState<Pet[] | undefined>(configured ? undefined : SAMPLE_PETS);
  const [error, setError] = useState('');
  // آخر نسخة محفوظة بتظهر فوراً، وبعدها التحديث من السيرفر
  useEffect(() => { if (configured) AsyncStorage.getItem('cache:pets').then((v) => v && setPets((old) => old ?? JSON.parse(v))); }, []);
  const load = useCallback(async () => {
    if (!configured) return;
    // shortcut: آخر 200 إعلان والفلترة على الجهاز؛ لما يكثروا بدها صفحات وبحث بالسيرفر
    const { data, error } = await supabase.from('pets').select('*').order('created_at', { ascending: false }).limit(200);
    setError(error ? 'ما قدرنا نحمّل الإعلانات. تأكد من الإنترنت واسحب للتحديث.' : '');
    setPets((old) => (data as Pet[] | null) ?? old ?? []);
    // المنشور فقط: إعلاناتي المعلّقة ما بتنحفظ على الجهاز
    if (data) AsyncStorage.setItem('cache:pets', JSON.stringify((data as Pet[]).filter((p) => p.status === 'approved')));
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

export function usePlaces() {
  const [places, setPlaces] = useState<Place[] | undefined>(configured ? undefined : SAMPLE_PLACES);
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => {
    if (!configured) return;
    AsyncStorage.getItem('cache:places').then((v) => v && setPlaces((old) => old ?? JSON.parse(v)));
    supabase.from('places').select('*').order('name').then(({ data, error }) => {
      setError(error ? 'ما قدرنا نحمّل الأماكن.' : '');
      setPlaces((old) => (data as Place[] | null) ?? old ?? []);
      if (data) AsyncStorage.setItem('cache:places', JSON.stringify(data));
    });
  }, []));
  return { places, error };
}
