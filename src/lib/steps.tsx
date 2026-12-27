import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { ComponentProps, ReactNode, useRef } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, ScrollViewInstance, View } from 'react-native';
import { Text, tr } from './i18n';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, font, Icon, Message, s, useTheme } from './ui';

/** نموذج على خطوات: شريط تقدّم، خطوة وحدة بالشاشة، وأزرار ثابتة تحت */
export function Wizard({ titles, step, error, busy, onBack, onNext, submit, children }: {
  titles: string[]; step: number; error: string; busy: boolean; onBack: () => void; onNext: () => void; submit: string; children: ReactNode;
}) {
  const t = useTheme();
  const { bottom } = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const last = step === titles.length - 1;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={90}>
      <View style={[s.page, { paddingVertical: 8, gap: 6 }]}>
        <View style={{ flexDirection: 'row', gap: 6 }} accessibilityLabel={tr`الخطوة ${step + 1} من ${titles.length}`}>
          {titles.map((x, i) => <View key={x} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= step ? t.accent : t.line }} />)}
        </View>
        <Text style={{ color: t.muted, textAlign: 'center' }}>{tr`\u200Fالخطوة ${step + 1} من ${titles.length}`}</Text>
        <Text style={{ color: t.text, fontFamily: font.heading, fontSize: 21, textAlign: 'center' }}>{titles[step]}</Text>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} ref={scroll} key={step} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      <View style={[s.page, { paddingTop: 6, paddingBottom: bottom + 10, gap: 6 }]}>
        <Message error>{error}</Message>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {step > 0 && <Button title="السابق" kind="secondary" onPress={onBack} style={{ flex: 1 }} />}
          <Button title={last ? submit : 'التالي'} busy={busy} onPress={onNext} style={{ flex: 2 }} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

/** بطاقات اختيار كبيرة بأيقونة */
export function Tiles<T extends string>({ options, value, onChange }: { options: [T, string, Icon | ComponentProps<typeof MaterialCommunityIcons>['name']][]; value: T; onChange: (v: T) => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {options.map(([v, label, icon]) => {
        const on = v === value;
        const color = on ? t.onPrimary : t.primary;
        return (
          <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(v)}
            style={{ flexGrow: 1, flexBasis: '28%', alignItems: 'center', gap: 6, paddingVertical: 14, borderRadius: 18, borderWidth: 1.5, borderColor: on ? t.primary : t.line, backgroundColor: on ? t.primary : t.card }}>
            {icon in Ionicons.glyphMap
              ? <Ionicons name={icon as Icon} size={30} color={color} />
              : <MaterialCommunityIcons name={icon as ComponentProps<typeof MaterialCommunityIcons>['name']} size={30} color={color} />}
            <Text style={{ color: on ? t.onPrimary : t.text, fontFamily: font.button }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
