import { Ionicons } from '@expo/vector-icons';
import { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleProp, StyleSheet, Text, TextInput, TextInputProps, useColorScheme, View, ViewStyle } from 'react-native';

// ألوان لوحة الهوية. التراكوتا للتمييز فقط، والنص فوقها فحمي (التباين)
const light = { bg: '#F9F5EB', card: '#FFFFFF', text: '#2D2D2D', muted: '#636360', primary: '#0F5132', onPrimary: '#F9F5EB', accent: '#E68A47', onAccent: '#2D2D2D', sage: '#7CA982', line: '#E5DDCB', error: '#B3261E' };
const dark: typeof light = { bg: '#121A16', card: '#1C2721', text: '#F4F0E6', muted: '#AEB8B1', primary: '#9CCBA6', onPrimary: '#0C2A1B', accent: '#E68A47', onAccent: '#1F1F1F', sage: '#7CA982', line: '#2E3D34', error: '#FF8A80' };

export const useTheme = () => (useColorScheme() === 'dark' ? dark : light);
export const font = { heading: 'BalooBhaijaan2_700Bold', button: 'BalooBhaijaan2_600SemiBold' };
export const CITIES = ['عمّان', 'الزرقاء', 'إربد', 'العقبة', 'السلط', 'مادبا', 'الكرك', 'جرش', 'عجلون', 'المفرق', 'معان', 'الطفيلة'];
export const TYPES = ['قط', 'كلب', 'أرنب', 'طير', 'غير ذلك'];

export function Button({ title, onPress, kind = 'primary', busy, style }: { title: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'link'; busy?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const bg = kind === 'primary' ? t.primary : 'transparent';
  const fg = kind === 'primary' ? t.onPrimary : t.primary;
  return (
    <Pressable accessibilityRole="button" disabled={busy} onPress={onPress}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, borderColor: kind === 'link' ? 'transparent' : t.primary, opacity: pressed || busy ? 0.7 : 1 }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : <Text style={{ color: fg, fontFamily: font.button, fontSize: 17 }}>{title}</Text>}
    </Pressable>
  );
}

export type Icon = ComponentProps<typeof Ionicons>['name'];

export function Input({ label, icon, ...p }: TextInputProps & { label: string; icon?: Icon }) {
  const t = useTheme();
  return (
    <View style={{ gap: 4 }}>
      {!icon && <Text style={{ color: t.text }}>{label}</Text>}
      <View style={[s.field, { backgroundColor: t.card, borderColor: t.line }]}>
        {icon && <Ionicons name={icon} size={20} color={t.primary} />}
        <TextInput accessibilityLabel={label} placeholder={icon ? label : undefined} placeholderTextColor={t.muted} {...p}
          style={[s.input, { color: t.text }, p.multiline && { minHeight: 90, textAlignVertical: 'top' }]} />
      </View>
    </View>
  );
}

export function Chips({ options, value, onChange, all }: { options: string[]; value: string; onChange: (v: string) => void; all?: string }) {
  const t = useTheme();
  return (
    <View style={s.chips}>
      {(all ? ['', ...options] : options).map((o) => (
        <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: value === o }} onPress={() => onChange(o)}
          style={[s.chip, { borderColor: value === o ? t.primary : t.line, backgroundColor: value === o ? t.primary : t.card }]}>
          <Text style={{ color: value === o ? t.onPrimary : t.text }}>{o || all}</Text>
        </Pressable>
      ))}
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
  input: { flex: 1, minWidth: 0, paddingVertical: 12, fontSize: 16, textAlign: Platform.OS === 'web' ? 'right' : undefined },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
});
