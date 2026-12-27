import { requireOptionalNativeModule, reloadAppAsync } from 'expo';
import { Children, ReactNode } from 'react';
import { I18nManager, Platform, Text as RNText, TextProps } from 'react-native';
import { translate, translateAge } from './translate.mjs';

export type Lang = 'ar' | 'en';
type Native = { getLang(): Lang; setLang(lang: Lang): void };
const native = requireOptionalNativeModule<Native>('NightMode');
const web = Platform.OS === 'web';
// قراءة متزامنة: النصوص الثابتة بتتقيّم مع أول تحميل
export const lang: Lang = (web ? (globalThis.localStorage?.getItem('lang') as Lang | null) : native?.getLang()) ?? 'ar';
export const rtl = lang === 'ar';

if (web) { if (typeof document !== 'undefined') document.documentElement.dir = rtl ? 'rtl' : 'ltr'; }
else if (I18nManager.isRTL !== rtl) { I18nManager.allowRTL(rtl); I18nManager.forceRTL(rtl); } // في Expo Go بدها إعادة تشغيل مرة وحدة

export function setLang(next: Lang) {
  if (web) globalThis.localStorage?.setItem('lang', next);
  else native?.setLang(next);
  return reloadAppAsync();
}

/** tr('نص') أو tr`نص ${قيمة}`. المفتاح هو النص العربي نفسه */
export function tr(s: string | TemplateStringsArray, ...values: unknown[]): string {
  const key = typeof s === 'string' ? s : s.reduce((out, part, i) => out + (i ? `{${i - 1}}` : '') + part, '');
  const out = rtl ? key : translate(key);
  return values.length ? out.replace(/\{(\d)\}/g, (_: string, i: string) => String(values[Number(i)])) : out;
}

export const trAge = (s: string): string => (rtl ? s : translateAge(s));

const walk = (node: ReactNode): ReactNode => (typeof node === 'string' ? tr(node) : Array.isArray(node) ? Children.map(node, walk) : node);

/** مثل Text، بس بيترجم النصوص الثابتة لحاله */
export function Text({ children, accessibilityLabel, ...p }: TextProps) {
  return <RNText {...p} accessibilityLabel={accessibilityLabel && tr(accessibilityLabel)}>{rtl ? children : walk(children)}</RNText>;
}
