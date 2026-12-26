import { MaterialCommunityIcons } from '@expo/vector-icons';
import { View } from 'react-native';

const PAWS = [[-18, 40, 90, '-25deg'], [260, 120, 56, '20deg'], [30, 180, 40, '-10deg']] as const;

/** زخرفة من لوحة الهوية: كفوف وموجات خضراء وتراكوتا */
export function BrandBackdrop() {
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
      {PAWS.map(([left, top, size, rotate]) => <MaterialCommunityIcons key={top} name="paw" size={size} color="#7CA98240" style={{ position: 'absolute', left, top, transform: [{ rotate }] }} />)}
      <View style={{ position: 'absolute', bottom: -230, left: -120, width: 380, height: 300, borderRadius: 190, backgroundColor: '#0F5132' }} />
      <View style={{ position: 'absolute', bottom: -250, left: -40, width: 380, height: 300, borderRadius: 190, backgroundColor: '#7CA982' }} />
      <View style={{ position: 'absolute', bottom: -262, left: 130, width: 400, height: 300, borderRadius: 200, backgroundColor: '#E68A47' }} />
    </View>
  );
}
