import React, { useEffect, useRef, useState } from 'react';
import { type StyleProp, type TextStyle, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

type Props = { words: string[]; interval?: number; style?: StyleProp<TextStyle> };

const EASE = Easing.out(Easing.cubic);

/**
 * "Rotating word" for hero titles: the current word slides up and fades out,
 * the next one rises from below and fades in. Plain easing, no bounce.
 */
export function RotatingWord({ words, interval = 2400, style }: Props) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  // -1 = gone above, 0 = in place, 1 = waiting below
  const position = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (reduceMotion || words.length < 2) return;
    const loop = setInterval(() => {
      position.value = withTiming(-1, { duration: 280, easing: Easing.in(Easing.cubic) });
      timer.current = setTimeout(() => {
        setIndex((value) => (value + 1) % words.length);
        position.value = 1;
        position.value = withTiming(0, { duration: 420, easing: EASE });
      }, 290);
    }, interval);
    return () => { clearInterval(loop); if (timer.current) clearTimeout(timer.current); };
  }, [interval, position, reduceMotion, words.length]);

  const wordStyle = useAnimatedStyle(() => ({
    opacity: 1 - Math.abs(position.value),
    transform: [{ translateY: position.value * 36 }],
  }));

  return (
    <View style={{ alignSelf: 'flex-start', overflow: 'hidden' }} accessibilityLiveRegion="polite">
      <Animated.Text style={[style, wordStyle]}>{words[index] ?? ''}</Animated.Text>
    </View>
  );
}
