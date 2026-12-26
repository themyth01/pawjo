import { ScrollView, Text } from 'react-native';
import { font, s, useTheme } from './ui';

export function Legal({ sections }: { sections: [string, string][] }) {
  const t = useTheme();
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.page}>
      <Text style={{ color: t.muted }}>آخر تحديث: 26 كانون الأول 2026</Text>
      {sections.map(([title, body]) => (
        <Text key={title} style={{ color: t.text, fontSize: 16, lineHeight: 28 }}>
          <Text style={{ fontFamily: font.heading, fontSize: 18 }}>{title + '\n'}</Text>{body}
        </Text>
      ))}
    </ScrollView>
  );
}
