import { ScrollView, Text } from 'react-native';
import { s, useTheme } from '../lib/ui';

// مسودة: لازم يراجعها محامي قبل الإطلاق
const TEXT = `مسودة أولية

• PawJo بيجمع أصحاب إعلانات التبني مع المتبنين، وما بيكون طرف بالاتفاق بينهم.
• بيع الحيوانات ممنوع. التبني فقط.
• الإعلانات بتنراجع قبل النشر، وممكن ترفض أو تنحذف.
• منخزّن: اسمك، بريدك، إعلاناتك، صورك، ورقم التواصل.
• رقمك بيظهر فقط للمستخدمين المسجلين لما يطلبوا التواصل.
• بتقدر تحذف إعلانك بأي وقت.`;

export default function Terms() {
  const t = useTheme();
  return <ScrollView contentContainerStyle={s.page}><Text style={{ color: t.text, fontSize: 16, lineHeight: 28 }}>{TEXT}</Text></ScrollView>;
}
