import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, StyleSheet } from 'react-native';

/** حركة البداية: الشعار بيكبر، وبعدين بندخل «من خلاله» على التطبيق */
export function Intro() {
  const [gone, setGone] = useState(false);
  const grow = useRef(new Animated.Value(0)).current;
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const step = (value: Animated.Value, duration: number, easing: (x: number) => number) => Animated.timing(value, { toValue: 1, duration, easing, useNativeDriver: true });
    AccessibilityInfo.isReduceMotionEnabled().then((calm) => {
      if (calm) return setGone(true);
      Animated.sequence([
        step(grow, 800, Easing.out(Easing.back(1.6))),
        Animated.delay(200),
        step(enter, 450, Easing.in(Easing.cubic)),
      ]).start(() => setGone(true));
    });
  }, []);
  if (gone) return null;
  // فاتحة دايماً مثل شاشة النظام، حتى بالوضع الداكن
  // يبدأ بحجم صورة شاشة النظام حتى ما تنط
  const scale = Animated.multiply(grow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }), enter.interpolate({ inputRange: [0, 1], outputRange: [1, 5] }));
  const out = enter.interpolate({ inputRange: [0, 0.3, 1], outputRange: [1, 0.9, 0] });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#F9F5EB', alignItems: 'center', justifyContent: 'center', opacity: out }]}>
      <Animated.Image source={require('../../assets/mark.png')} resizeMode="contain" style={{ width: 180, height: 180, transform: [{ scale }] }} />
      <Animated.View style={{ position: 'absolute', top: '66%', opacity: Animated.multiply(grow, out), transform: [{ translateY: grow.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }}>
        <Image source={require('../../assets/wordmark.png')} resizeMode="contain" style={{ width: 170, height: 84 }} />
      </Animated.View>
    </Animated.View>
  );
}
