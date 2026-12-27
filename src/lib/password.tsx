import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { View } from 'react-native';
import { IconButton, Input, Message } from './ui';

export const weakPassword = (p: string) => (p.length < 8 ? 'كلمة المرور 8 خانات على الأقل.' : !(/\d/.test(p) && /[^\d\s]/.test(p)) ? 'يجب أن تحتوي كلمة المرور على أحرف وأرقام.' : '');

/** حقل كلمة مرور مع زر إظهار وزر نسخ */
export function PasswordInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);
  return (
    <View>
      <Input icon="lock-closed-outline" label={label} value={value} onChangeText={(v) => { setCopied(false); onChange(v); }} secureTextEntry={!show} autoCapitalize="none" autoCorrect={false}
        right={<>
          <IconButton icon={show ? 'eye-off-outline' : 'eye-outline'} label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'} onPress={() => setShow(!show)} />
          {!!value && <IconButton icon={copied ? 'checkmark' : 'copy-outline'} label="نسخ كلمة المرور" onPress={() => Clipboard.setStringAsync(value).then(() => setCopied(true))} />}
        </>} />
      {copied && <Message>تم نسخ كلمة المرور. يرجى عدم مشاركتها مع أي شخص.</Message>}
    </View>
  );
}
