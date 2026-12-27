import { norm } from './geo.mjs';

const PLURALS = { هامستر: 'hamster', قط: 'قطط قطة بسة cat cats kitten', كلب: 'كلاب dog dogs puppy', أرنب: 'أرانب rabbit rabbits', طير: 'طيور عصفور bird birds', سلحفاة: 'سلاحف turtle turtles', سمك: 'أسماك سمكة fish', خيل: 'خيول حصان فرس horse horses' };
export const petText = (p) => [p.name, p.type, PLURALS[p.type] ?? '', p.city, p.sex, p.description].join(' ');

const words = (s) => norm(s).split(/[\s،,.]+/).filter(Boolean).flatMap((w) => (w.startsWith('ال') && w.length > 3 ? [w, w.slice(2)] : [w]));
/** كل كلمة بالبحث لازم تكون بداية كلمة بالنص */
export function matches(text, q) {
  const have = words(text);
  return norm(q).split(/\s+/).filter(Boolean).every((w) => have.some((h) => h.startsWith(w)));
}

const TERMS = ['قطط', 'كلاب', 'أرانب', 'طيور', 'عيادة بيطرية', 'محل مستلزمات', 'مركز تدريب', 'طعام', 'رمل قطط', 'ألعاب', 'تطعيم', 'تعقيم', 'استحمام وقص شعر', 'فندقة حيوانات'];
export const suggest = (q, more = []) => (norm(q) ? [...TERMS, ...more].filter((t) => matches(t, q) && norm(t) !== norm(q)).slice(0, 6) : []);
