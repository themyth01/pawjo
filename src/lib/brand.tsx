import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { View } from 'react-native';
import { useTheme } from './ui';

const PAWS = [[-18, 40, 90, '-25deg'], [270, 130, 56, '20deg'], [30, 230, 40, '-10deg'], [285, 400, 80, '-20deg'], [-10, 560, 64, '25deg']] as const;
const fill = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' } as const;

/** زخرفة من لوحة الهوية: كفوف، وبشاشة الترحيب موجات خضراء وتراكوتا */
export function BrandBackdrop({ waves }: { waves?: boolean }) {
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={fill}>
      {PAWS.map(([left, top, size, rotate]) => <MaterialCommunityIcons key={top} name="paw" size={size} color={waves ? '#7CA98240' : '#7CA98226'} style={{ position: 'absolute', left, top, transform: [{ rotate }] }} />)}
      {waves && (
        <>
          <View style={{ position: 'absolute', bottom: -230, left: -120, width: 380, height: 300, borderRadius: 190, backgroundColor: '#0F5132' }} />
          <View style={{ position: 'absolute', bottom: -250, left: -40, width: 380, height: 300, borderRadius: 190, backgroundColor: '#7CA982' }} />
          <View style={{ position: 'absolute', bottom: -262, left: 130, width: 400, height: 300, borderRadius: 200, backgroundColor: '#E68A47' }} />
        </>
      )}
    </View>
  );
}

/** خلفية كل شاشة: لون الصفحة وعليه الكفوف، والمحتوى فوقهم */
export function PawScreen({ children }: { children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <BrandBackdrop />
      {children}
    </View>
  );
}
