import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, StyleSheet, useColorScheme } from 'react-native';

/** حركة البداية: الشعار بيكبر، وبعدين بندخل «من خلاله» على التطبيق */
export function Intro() {
  const dark = useColorScheme() === 'dark';
  const [gone, setGone] = useState(false);
  const grow = useRef(new Animated.Value(0)).current;
  const enter = useRef(new Animated.Value(0)).current;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // لو ما وصل حدث تحميل الشعار ما بنضل عالقين على شاشة النظام
    const late = setTimeout(() => setReady(true), 1000);
    return () => clearTimeout(late);
  }, []);
  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync();
    const step = (value: Animated.Value, duration: number, easing: (x: number) => number) => Animated.timing(value, { toValue: 1, duration, easing, useNativeDriver: true });
    AccessibilityInfo.isReduceMotionEnabled().then((calm) => {
      if (calm) return setGone(true);
      // الحركة بتبدأ بعد ما تختفي شاشة النظام، حتى ما يبين الشعار وكأنه نطّ
      Animated.sequence([
        Animated.delay(250),
        step(grow, 800, Easing.inOut(Easing.cubic)),
        Animated.delay(150),
        step(enter, 450, Easing.in(Easing.cubic)),
      ]).start(() => setGone(true));
    });
  }, [ready]);
  if (gone) return null;
  // يبدأ بحجم صورة شاشة النظام حتى ما تنط
  const scale = Animated.multiply(grow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }), enter.interpolate({ inputRange: [0, 1], outputRange: [1, 5] }));
  const out = enter.interpolate({ inputRange: [0, 0.3, 1], outputRange: [1, 0.9, 0] });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: dark ? '#000000' : '#F9F5EB', alignItems: 'center', justifyContent: 'center', opacity: out }]}>
      <Animated.Image source={dark ? require('../../assets/mark-on-dark.png') : require('../../assets/mark.png')} resizeMode="contain" fadeDuration={0} onLoadEnd={() => setReady(true)} style={{ width: 180, height: 180, transform: [{ scale }] }} />
      <Animated.View style={{ position: 'absolute', top: '66%', opacity: Animated.multiply(grow, out), transform: [{ translateY: grow.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }}>
        <Image source={dark ? require('../../assets/wordmark-on-dark.png') : require('../../assets/wordmark.png')} resizeMode="contain" fadeDuration={0} style={{ width: 170, height: 84 }} />
      </Animated.View>
    </Animated.View>
  );
}
