import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Feather, FontAwesome } from '@expo/vector-icons';
import Animated, { Easing, ZoomIn, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { AnimatedPressable } from './AnimatedPressable';
import { motion } from '../web/motion';

export type Review = { name: string; rating: number; comment: string };
const YELLOW = '#FFC107';
const BLACK = '#0A0A0A';
const DURATION = 6000;
const font = 'Satoshi, Arial, sans-serif';

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');

/**
 * Reviews as a stacked deck: the card on top is thrown off to the side (exaggerated arc),
 * the rest spring forward one after another (stagger + elastic). Advances on its own,
 * pauses while the pointer is over it, and the story-style bars show the time left.
 */
export function ReviewsShowcase({ reviews, compact, cardWidth }: { reviews: Review[]; compact: boolean; cardWidth: number }) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState<number | null>(null);
  const direction = useRef<1 | -1>(1);
  const count = reviews.length;
  const cardHeight = compact ? 300 : 330;

  const go = (step: 1 | -1) => {
    direction.current = step;
    setLeaving(step === 1 ? index : null);
    setIndex((value) => (value + step + count) % count);
  };
  useEffect(() => {
    if (leaving === null) return;
    const timer = setTimeout(() => setLeaving(null), 420);
    return () => clearTimeout(timer);
  }, [leaving]);
  // Native fallback timer (on the web the progress bar's CSS animation drives the timing).
  useEffect(() => {
    if (Platform.OS === 'web' || reduceMotion || paused || count < 2) return;
    const timer = setTimeout(() => go(1), DURATION);
    return () => clearTimeout(timer);
  });

  const hoverProps = Platform.OS === 'web' ? { onMouseEnter: () => setPaused(true), onMouseLeave: () => setPaused(false) } : {};
  const deck = (
    <View style={{ width: cardWidth, height: cardHeight + 34, alignSelf: 'center' }}>
      {reviews.map((review, i) => {
        const depth = (i - index + count) % count;
        return <DeckCard key={review.name} review={review} depth={depth} count={count} leaving={leaving === i} entering={direction.current === -1 && depth === 0}
          width={cardWidth} height={cardHeight} reduceMotion={reduceMotion} compact={compact} />;
      })}
    </View>
  );

  return (
    <View style={{ width: '100%', alignItems: 'center' }}>
      {Platform.OS === 'web' ? React.createElement('div', { ...hoverProps, style: { width: '100%', display: 'flex', justifyContent: 'center' } }, deck) : deck}
      <View style={[styles.controls, { width: cardWidth }]}>
        <AnimatedPressable onPress={() => go(-1)} accessibilityRole="button" accessibilityLabel="Avaliação anterior" style={styles.arrow} {...motion({ magnetic: true, ripple: 'dark' })}>
          <Feather name="arrow-left" size={20} color={BLACK} />
        </AnimatedPressable>
        <View style={styles.bars} accessibilityLabel={`Avaliação ${index + 1} de ${count}`}>
          {reviews.map((review, i) => (
            <AnimatedPressable key={review.name} onPress={() => { if (i !== index) { direction.current = i > index ? 1 : -1; setLeaving(i > index ? index : null); setIndex(i); } }}
              accessibilityRole="button" accessibilityLabel={`Ver avaliação de ${review.name}`} style={styles.barHit}>
              <View style={styles.barTrack}>
                {i < index && <View style={[styles.barFill, { width: '100%' }]} />}
                {i === index && (Platform.OS === 'web' && !reduceMotion
                  ? React.createElement('div', {
                    key: `bar-${index}`,
                    onAnimationEnd: () => go(1),
                    style: { height: '100%', width: '100%', background: YELLOW, borderRadius: 3, transformOrigin: 'left', animation: `lm-review-bar ${DURATION}ms linear forwards`, animationPlayState: paused ? 'paused' : 'running' },
                  })
                  : <View style={[styles.barFill, { width: '100%' }]} />)}
              </View>
            </AnimatedPressable>
          ))}
        </View>
        <AnimatedPressable onPress={() => go(1)} accessibilityRole="button" accessibilityLabel="Próxima avaliação" style={[styles.arrow, { backgroundColor: YELLOW, borderColor: YELLOW }]} {...motion({ magnetic: true, ripple: 'dark' })}>
          <Feather name="arrow-right" size={20} color={BLACK} />
        </AnimatedPressable>
      </View>
      {Platform.OS === 'web' && React.createElement('style', null, '@keyframes lm-review-bar{from{transform:scaleX(0)}to{transform:scaleX(1)}}')}
    </View>
  );
}

function DeckCard({ review, depth, count, leaving, entering, width, height, reduceMotion, compact }: {
  review: Review; depth: number; count: number; leaving: boolean; entering: boolean; width: number; height: number; reduceMotion: boolean; compact: boolean;
}) {
  const d = useSharedValue(depth);
  const fly = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) { d.value = depth; fly.value = 0; return; }
    if (leaving) {
      // Thrown off the top of the deck, then quietly re-joins at the back.
      fly.value = withSequence(withTiming(1, { duration: 380, easing: Easing.in(Easing.cubic) }), withTiming(0, { duration: 0 }));
      d.value = withDelay(380, withTiming(depth, { duration: 0 }));
      return;
    }
    if (entering) {
      fly.value = withSequence(withTiming(-1, { duration: 0 }), withSpring(0, { damping: 13, stiffness: 150 }));
      d.value = withTiming(depth, { duration: 0 });
      return;
    }
    d.value = withDelay(Math.min(depth, 3) * 55, withSpring(depth, { damping: 11, stiffness: 160, mass: 0.9 }));
  }, [d, depth, entering, fly, leaving, reduceMotion]);

  const style = useAnimatedStyle(() => {
    const visible = d.value <= 2.2 ? 1 - d.value * 0.28 : 0;
    const f = fly.value;
    return {
      opacity: visible * (1 - Math.abs(f) * 0.9),
      transform: [
        { translateY: d.value * 17 - Math.abs(f) * 40 },
        { translateX: f * -width * 0.85 },
        { rotate: `${f * -14}deg` },
        { scale: 1 - d.value * 0.06 },
      ],
    };
  });
  const z = leaving ? count + 1 : count - depth;
  return (
    <Animated.View pointerEvents={depth === 0 ? 'auto' : 'none'} accessibilityElementsHidden={depth !== 0} importantForAccessibility={depth === 0 ? 'yes' : 'no-hide-descendants'}
      style={[styles.card, { width, height, zIndex: z, padding: compact ? 22 : 30 }, Platform.OS === 'web' ? ({ boxShadow: depth === 0 ? '0 28px 60px -28px rgba(0,0,0,.55)' : 'none' } as any) : null, style]}>
      <View style={styles.cardTop}>
        <Text style={styles.quoteMark}>“</Text>
        <View style={styles.stars} accessibilityLabel={`${review.rating} de 5 estrelas`}>
          {Array.from({ length: 5 }, (_, star) => (
            <Animated.View key={`${depth === 0}-${star}`} entering={depth === 0 && !reduceMotion ? ZoomIn.delay(140 + star * 70).springify().damping(9) : undefined}>
              <FontAwesome name={star < review.rating ? 'star' : 'star-o'} size={18} color={star < review.rating ? YELLOW : '#6B6B6B'} />
            </Animated.View>
          ))}
        </View>
      </View>
      <Text style={[styles.comment, { fontSize: compact ? 21 : 26, lineHeight: compact ? 29 : 35 }]} numberOfLines={4}>{review.comment}</Text>
      <View style={styles.author}>
        <View style={styles.avatar}><Text style={styles.avatarText}>{initials(review.name)}</Text></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.name} numberOfLines={1}>{review.name}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
            <FontAwesome name="google" size={12} color="rgba(255,255,255,0.6)" />
            <Text style={styles.source}>Avaliação no Google</Text>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { position: 'absolute', top: 0, left: 0, borderRadius: 26, backgroundColor: '#17181B', borderWidth: 1, borderColor: '#2D2F34', justifyContent: 'space-between', overflow: 'hidden' },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  quoteMark: { color: YELLOW, fontFamily: 'Georgia, serif', fontSize: 92, lineHeight: 92, height: 62, marginTop: -8 },
  stars: { flexDirection: 'row', gap: 4, marginTop: 6 },
  comment: { color: '#FFFFFF', fontFamily: font, fontWeight: '700', letterSpacing: -0.3 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', paddingTop: 18 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: BLACK, fontFamily: font, fontWeight: '900', fontSize: 16 },
  name: { color: '#FFFFFF', fontFamily: font, fontWeight: '800', fontSize: 15 },
  source: { color: 'rgba(255,255,255,0.6)', fontFamily: font, fontWeight: '600', fontSize: 11, letterSpacing: 0.6 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 18, maxWidth: '100%' },
  arrow: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#D6D6D6', backgroundColor: '#FFFFFF' },
  bars: { flex: 1, flexDirection: 'row', gap: 6 },
  barHit: { flex: 1, minHeight: 44, justifyContent: 'center' },
  barTrack: { height: 5, borderRadius: 3, backgroundColor: '#E2E2E2', overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: YELLOW, borderRadius: 3 },
});
