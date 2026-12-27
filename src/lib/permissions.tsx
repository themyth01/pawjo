import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';
import { Text, tr } from './i18n';
import { setupNotifications } from './messages';
import { font, useTones } from './ui';

let dismissed = false; // «لاحقاً» لهاي المرة بس

/** تظهر لمن لم يتفعيل الإشعارات */
export function NotifyPrompt() {
  const tone = useTones().terra;
  const [show, setShow] = useState(false);
  useFocusEffect(useCallback(() => {
    if (Platform.OS === 'web' || dismissed) return;
    Notifications.getPermissionsAsync().then((p) => setShow(!p.granted));
  }, []));
  if (!show) return null;
  async function enable() {
    const granted = await setupNotifications();
    if (granted) return setShow(false);
    Linking.openSettings(); // النظام ما بيسأل مرة ثانية بعد الرفض
  }
  return (
    <View style={{ backgroundColor: tone.bg, borderRadius: 18, padding: 14, gap: 10, flexDirection: 'row', alignItems: 'center' }}>
      <Ionicons name="notifications" size={28} color={tone.fg} />
      <View style={{ flex: 1, alignItems: 'flex-start' }}>
        <Text style={{ color: tone.text, fontFamily: font.button }}>تفعيل الإشعارات</Text>
        <Text style={{ color: tone.text, fontSize: 13 }}>لاستلام الرسائل والعروض.</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={enable} style={{ backgroundColor: tone.fg, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8 }}>
        <Text style={{ color: tone.bg, fontFamily: font.button }}>تفعيل</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={tr("لاحقاً")} hitSlop={8} onPress={() => { dismissed = true; setShow(false); }}>
        <Ionicons name="close" size={20} color={tone.fg} />
      </Pressable>
    </View>
  );
}
