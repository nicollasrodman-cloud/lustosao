import React, { useEffect } from 'react';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

export function PageEntrance({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    progress.value = reduceMotion ? 1 : withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) });
    return () => cancelAnimation(progress);
  }, [progress, reduceMotion]);
  const entranceStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  return <Animated.View testID="company-page-entrance" style={[{ flex: 1, backgroundColor: '#0A0A0A' }, entranceStyle]}>{children}</Animated.View>;
}
