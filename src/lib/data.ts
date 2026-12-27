import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ageText } from './age.mjs';
import { configured, Pet, photoUrl, supabase } from './supabase';

export type Kind = 'clinic' | 'shop' | 'training' | 'service';
export const KINDS: Record<Kind, { one: string; many: string; icon: 'medkit' | 'storefront' | 'ribbon' | 'cut'; fee: string; tone: 'green' | 'sage' | 'terra' | 'sand' }> = {
  clinic: { one: 'عيادة بيطرية', many: 'العيادات', icon: 'medkit', fee: 'الكشفية', tone: 'green' },
  shop: { one: 'محل مستلزمات', many: 'المحلات', icon: 'storefront', fee: 'الأسعار', tone: 'sage' },
  training: { one: 'مركز تدريب', many: 'التدريب', icon: 'ribbon', fee: 'الاشتراك', tone: 'terra' },
  service: { one: 'خدمات حيوانات', many: 'الخدمات', icon: 'cut', fee: 'الأسعار', tone: 'sand' },
};
export type Place = { status?: 'pending' | 'approved'; area?: string; rating_avg?: number | null; rating_count?: number; photos?: string[]; owner?: string | null; id: string; kind: Kind; name: string; city: string; address: string; phone: string; maps_url: string; about: string; hours: string; services: string[]; price_from: number | null; lat?: number | null; lng?: number | null };

// وضع المعاينة: أمثلة معلّمة بوضوح، وبتختفي أول ما يتربط Supabase
const sample = (id: string, name: string, type: string, months: number, sex: string, description: string): Pet => ({
  id, owner: '', name, type, age: ageText(months), age_months: months, sex, city: 'عمّان', description, photo_path: null, status: 'approved',
  healthy: true, vaccinated: true, neutered: sex === 'أنثى', extra_photos: [],
});
export const SAMPLE_PETS: Pet[] = [
  sample('sample-cat', 'قطة صغيرة', 'قط', 6, 'أنثى', 'قطة لطيفة ومرحة، تبحث عن منزل مليء بالحب والاهتمام.'),
  sample('sample-dog', 'كلب ودود', 'كلب', 12, 'ذكر', 'كلب مرح ومعتاد على الناس.'),
  sample('sample-kitten', 'قطة لطيفة', 'قط', 4, 'أنثى', 'هادئة وتحب اللعب.'),
];
const SAMPLE_IMAGES: Record<string, number> = {
  'sample-cat': require('../../assets/preview/cat.jpg'),
  'sample-dog': require('../../assets/preview/dog.jpg'),
  'sample-kitten': require('../../assets/preview/kitten.jpg'),
};
export const SAMPLE_PLACES: Place[] = [
  { id: 's1', kind: 'clinic', name: 'عيادة بيطرية (مثال)', city: 'عمّان', address: 'عنوان العيادة', phone: '', maps_url: '', about: 'هنا تظهر نبذة عن العيادة والأطباء.', hours: 'السبت – الخميس، 10 ص – 8 م', services: ['فحص', 'تطعيم', 'تعقيم', 'جراحة'], price_from: 10, lat: 31.955, lng: 35.91 },
  { id: 's2', kind: 'shop', name: 'محل مستلزمات (مثال)', city: 'إربد', address: 'عنوان المحل', phone: '', maps_url: '', about: 'هنا تظهر نبذة عن المحل.', hours: 'يومياً، 9 ص – 10 م', services: ['طعام', 'ألعاب', 'رمل قطط'], price_from: 2, lat: 32.556, lng: 35.85 },
  { id: 's3', kind: 'training', name: 'مركز تدريب (مثال)', city: 'عمّان', address: 'عنوان المركز', phone: '', maps_url: '', about: 'هنا تظهر نبذة عن المركز وبرامج التدريب.', hours: 'السبت – الخميس، 9 ص – 6 م', services: ['طاعة أساسية', 'تعديل السلوك'], price_from: 30, lat: 31.99, lng: 35.86 },
  { id: 's4', kind: 'service', name: 'خدمات عناية (مثال)', city: 'الزرقاء', address: 'عنوان الخدمة', phone: '', maps_url: '', about: 'هنا تظهر نبذة عن الخدمة.', hours: 'يومياً، 10 ص – 8 م', services: ['استحمام وقص شعر', 'فندقة حيوانات'], price_from: 8, lat: 32.07, lng: 36.09 },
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
    setError(error ? 'تعذر تحميل الإعلانات. يرجى التحقق من الاتصال ثم السحب للتحديث.' : '');
    setPets((old) => (data as Pet[] | null) ?? old ?? []);
    // المنشور فقط: إعلاناتي المعلّقة ما بتنحفظ على الجهاز
    if (data) AsyncStorage.setItem('cache:pets', JSON.stringify((data as Pet[]).filter((p) => p.status === 'approved')));
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  // المؤرشف يظهر لصاحبه فقط في «إعلاناتي»
  const active = useMemo(() => pets?.filter((p) => !p.archived), [pets]);
  return { pets: active, all: pets, error, load };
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
      setError(error ? 'تعذر تحميل الأماكن.' : '');
      setPlaces((old) => (data as Place[] | null) ?? old ?? []);
      if (data) AsyncStorage.setItem('cache:places', JSON.stringify((data as Place[]).filter((p) => p.status !== 'pending')));
    });
  }, []));
  return { places, error };
}
