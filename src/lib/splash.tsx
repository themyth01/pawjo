import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, useColorScheme } from 'react-native';

/** حركة البداية: تبدأ بنفس صورة شاشة النظام ثم تتلاشى بهدوء */
export function Intro() {
  const dark = useColorScheme() === 'dark';
  const [gone, setGone] = useState(false);
  const pulse = useRef(new Animated.Value(0)).current;
  const name = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const native = true;
    Animated.sequence([
      Animated.parallel([
        Animated.timing(pulse, { toValue: 1, duration: 650, easing: Easing.out(Easing.back(2)), useNativeDriver: native }),
        Animated.timing(name, { toValue: 1, duration: 600, delay: 200, useNativeDriver: native }),
      ]),
      Animated.delay(250),
      Animated.timing(fade, { toValue: 0, duration: 350, useNativeDriver: native }),
    ]).start(() => setGone(true));
  }, []);
  if (gone) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: dark ? '#000000' : '#F9F5EB', alignItems: 'center', justifyContent: 'center', opacity: fade }]}>
      <Animated.Image source={dark ? require('../../assets/mark-on-dark.png') : require('../../assets/mark.png')} resizeMode="contain"
        style={{ width: 180, height: 180, transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }} />
      <Animated.View style={{ position: 'absolute', top: '62%', opacity: name, transform: [{ translateY: name.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
        <Image source={dark ? require('../../assets/wordmark-on-dark.png') : require('../../assets/wordmark.png')} resizeMode="contain" style={{ width: 170, height: 84 }} />
      </Animated.View>
    </Animated.View>
  );
}
