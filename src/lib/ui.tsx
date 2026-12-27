import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { requireOptionalNativeModule } from 'expo';
import { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Appearance, Platform, Pressable, StyleProp, StyleSheet, TextInput, TextInputProps, useColorScheme, View, ViewStyle } from 'react-native';
import { Text, tr, rtl } from './i18n';

// الفاتح بألوان الهوية، والداكن أسود. التراكوتا للتمييز فقط والنص فوقها فحمي (التباين)
const light = { bg: '#F9F5EB', card: '#F9F5EB', text: '#2D2D2D', muted: '#636360', primary: '#0F5132', onPrimary: '#F9F5EB', hero: '#0F5132', accent: '#E68A47', onAccent: '#2D2D2D', line: '#DDD0B4', error: '#B3261E' };
const dark: typeof light = { bg: '#000000', card: '#141414', text: '#F5F5F5', muted: '#A8A8A8', primary: '#FFFFFF', onPrimary: '#000000', hero: '#1C1C1C', accent: '#E68A47', onAccent: '#1F1F1F', line: '#2A2A2A', error: '#FF8A80' };

export const useTheme = () => (useColorScheme() === 'dark' ? dark : light);

// درجات من لوحة الهوية لتمييز الأقسام: خلفية، أيقونة، نص
type Tone = { bg: string; fg: string; text: string };
const lightTones: Record<'green' | 'sage' | 'terra' | 'sand', Tone> = {
  green: { bg: '#DCEADF', fg: '#0F5132', text: '#2D2D2D' },
  sage: { bg: '#E6F0E3', fg: '#4E7F57', text: '#2D2D2D' },
  terra: { bg: '#FBE5D3', fg: '#B4581C', text: '#2D2D2D' },
  sand: { bg: '#F1E8D2', fg: '#7A6428', text: '#2D2D2D' },
};
const darkTones: typeof lightTones = {
  green: { bg: '#0E2A1C', fg: '#8FD0A6', text: '#F5F5F5' },
  sage: { bg: '#1B2A1E', fg: '#A8CFAD', text: '#F5F5F5' },
  terra: { bg: '#33200F', fg: '#F2A66B', text: '#F5F5F5' },
  sand: { bg: '#2B2512', fg: '#DCC680', text: '#F5F5F5' },
};
export const useTones = () => (useColorScheme() === 'dark' ? darkTones : lightTones);
export const font = { heading: 'BalooBhaijaan2_700Bold', button: 'BalooBhaijaan2_600SemiBold' };
export const CITIES = ['عمّان', 'الزرقاء', 'إربد', 'العقبة', 'السلط', 'مادبا', 'الكرك', 'جرش', 'عجلون', 'المفرق', 'معان', 'الطفيلة'];
export const TYPES = ['قط', 'كلب', 'أرنب', 'طير', 'سلحفاة', 'سمك', 'هامستر', 'خيل', 'غير ذلك'];

export type ThemeMode = 'system' | 'light' | 'dark';
// بيحفظ الوضع عند أندرويد (12+) حتى شاشة الفتح تتبع اختيار المستخدم
const nightMode = requireOptionalNativeModule<{ set(mode: ThemeMode): void }>('NightMode');
function apply(mode: ThemeMode) {
  nightMode?.set(mode);
  if (Platform.OS !== 'web') Appearance.setColorScheme(mode === 'system' ? 'unspecified' : mode);
}
export function setThemeMode(mode: ThemeMode) { apply(mode); AsyncStorage.setItem('theme', mode); }
export const getThemeMode = async () => ((await AsyncStorage.getItem('theme')) ?? 'system') as ThemeMode;
getThemeMode().then(apply);

export function Button({ title, onPress, kind = 'primary', busy, style }: { title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'link'; busy?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const bg = kind === 'primary' ? t.primary : 'transparent';
  const fg = kind === 'primary' ? t.onPrimary : t.primary;
  return (
    <Pressable accessibilityRole="button" disabled={busy} onPress={onPress}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, borderColor: kind === 'link' ? 'transparent' : t.primary, opacity: pressed || busy ? 0.7 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : <Text style={{ color: fg, fontFamily: font.button, fontSize: 17 }}>{title}</Text>}
    </Pressable>
  );
}

export type Icon = ComponentProps<typeof Ionicons>['name'];

export function Input({ label, icon, right, ...p }: TextInputProps & { label: string; icon?: Icon; right?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ gap: 4 }}>
      {!icon && <Text style={{ color: t.text }}>{label}</Text>}
      <View style={[s.field, { backgroundColor: t.card, borderColor: t.line }]}>
        {icon && <Ionicons name={icon} size={20} color={t.primary} />}
        <TextInput accessibilityLabel={tr(label)} placeholderTextColor={t.muted} {...p} placeholder={p.placeholder ? tr(p.placeholder) : icon ? tr(label) : undefined}
          style={[s.input, { color: t.text }, p.multiline && { minHeight: 90, textAlignVertical: 'top' }]} />
        {right}
      </View>
    </View>
  );
}

export function IconButton({ icon, label, onPress }: { icon: Icon; label: string; onPress: () => void }) {
  const t = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8} style={{ padding: 4 }}><Ionicons name={icon} size={20} color={t.muted} /></Pressable>;
}

/** اختيار واحد (value نص) أو متعدد (value قائمة) */
export function Chips({ options, value, onChange, all }: { options: string[]; value: string | string[]; onChange: (v: string) => void; all?: string }) {
  const t = useTheme();
  return (
    <View style={s.chips}>
      {(all ? ['', ...options] : options).map((o) => {
        const on = Array.isArray(value) ? value.includes(o) : value === o;
        return (
          <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o)}
            style={[s.chip, { borderColor: on ? t.primary : t.line, backgroundColor: on ? t.primary : t.card }]}>
            <Text style={{ color: on ? t.onPrimary : t.text }}>{o || all}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** نجوم التقييم: للعرض، أو للاختيار إذا وُجد onPick */
export function Stars({ value, onPick }: { value: number; onPick?: (n: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: onPick ? 8 : 2 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} disabled={!onPick} accessibilityRole={onPick ? 'button' : 'image'} accessibilityLabel={tr`${n} من 5`} onPress={() => onPick?.(n)}>
          <Ionicons name={value >= n ? 'star' : value >= n - 0.5 ? 'star-half' : 'star-outline'} size={onPick ? 32 : 15} color="#E8A317" />
        </Pressable>
      ))}
    </View>
  );
}

export function Card({ title, icon, children }: { title?: string; icon?: Icon; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ backgroundColor: t.card, borderRadius: 20, borderWidth: 1, borderColor: t.line, padding: 16, gap: 10 }}>
      {!!title && (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          {icon && <Ionicons name={icon} size={20} color={t.accent} />}
          <Text style={{ fontFamily: font.heading, fontSize: 17, color: t.text }}>{title}</Text>
        </View>
      )}
      {children}
    </View>
  );
}

export function Message({ children, error }: { children: ReactNode; error?: boolean }) {
  const t = useTheme();
  if (!children) return null;
  return <Text accessibilityRole={error ? 'alert' : 'text'} style={{ color: error ? t.error : t.muted, textAlign: 'center', padding: 8 }}>{children}</Text>;
}

export const s = StyleSheet.create({
  page: { padding: 20, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  btn: { minHeight: 50, borderRadius: 16, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14 },
  input: { flex: 1, minWidth: 0, paddingVertical: 12, fontSize: 16, textAlign: Platform.OS === 'web' && rtl ? 'right' : undefined },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
});
