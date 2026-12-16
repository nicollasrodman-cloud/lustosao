import React, { useEffect, useRef, useState } from 'react';
import { Platform, type StyleProp, type TextStyle, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

type Props = { words: string[]; interval?: number; style?: StyleProp<TextStyle>; underlineColor?: string };

/**
 * "Rotating word" for hero titles. The old word squashes and drops out, the new one
 * stretches in from below with an elastic overshoot (exaggeration + squash/stretch).
 * A highlight bar under the word re-draws on every change.
 */
export function RotatingWord({ words, interval = 2400, style, underlineColor = '#FFC107' }: Props) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const presence = useSharedValue(1);
  const bar = useSharedValue(1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (reduceMotion || words.length < 2) return;
    const loop = setInterval(() => {
      presence.value = withTiming(0, { duration: 240, easing: Easing.in(Easing.cubic) });
      bar.value = withTiming(0, { duration: 200, easing: Easing.in(Easing.quad) });
      timer.current = setTimeout(() => {
        setIndex((value) => (value + 1) % words.length);
        presence.value = withSpring(1, { damping: 10, stiffness: 170, mass: 0.8 });
        bar.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) });
      }, 250);
    }, interval);
    return () => { clearInterval(loop); if (timer.current) clearTimeout(timer.current); };
  }, [bar, interval, presence, reduceMotion, words.length]);

  const wordStyle = useAnimatedStyle(() => {
    const p = presence.value;
    return {
      opacity: Math.max(0, Math.min(1, p)),
      transform: [
        { translateY: (1 - p) * 46 },
        // Squashed (wide and flat) while hidden; stretched (tall and thin) while the spring overshoots.
        { scaleY: p <= 1 ? 0.75 + 0.25 * p : 1 + (p - 1) * 0.8 },
        { scaleX: p <= 1 ? 1.12 - 0.12 * p : 1 - (p - 1) * 0.4 },
        { rotateX: `${(1 - Math.min(1, p)) * -55}deg` },
      ],
    };
  });
  const barStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: bar.value }] }));

  const word = words[index] ?? '';
  return (
    <View style={{ alignSelf: 'flex-start', overflow: Platform.OS === 'web' ? ('visible' as const) : 'hidden', paddingBottom: 10 }} accessibilityLiveRegion="polite">
      <Animated.Text style={[style, wordStyle, Platform.OS === 'web' ? ({ transformOrigin: '50% 100%', display: 'inline-block' } as any) : null]}>{word}</Animated.Text>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 2, right: 2, bottom: 2, height: 6, borderRadius: 3, backgroundColor: underlineColor, transformOrigin: 'left' as any }, barStyle]} />
    </View>
  );
}
