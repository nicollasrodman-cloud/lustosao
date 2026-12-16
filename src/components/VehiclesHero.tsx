import React, { useEffect } from 'react';
import { Image, Platform, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Feather, FontAwesome } from '@expo/vector-icons';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { AnimatedPressable } from './AnimatedPressable';
import { RotatingWord } from './RotatingWord';
import { motion } from '../web/motion';

const YELLOW = '#FFC107';
const BLACK = '#0A0A0A';
const WHITE = '#FFFFFF';
const font = 'Satoshi, Arial, sans-serif';
const WORDS = ['carro', 'SUV', 'Toyota', 'Jeep', 'Fiat', 'seminovo'];

export type HeroVehicle = { id: string; brand: string; model: string; year: string; mileage?: string; price: number; image_url?: string; description?: string };
type Props = {
  compact: boolean; wide: boolean; minHeight: number; maxWidth: number; images: string[];
  vehicles: HeroVehicle[]; loading: boolean; reduceMotion: boolean;
  onStock: () => void; onWhatsApp: () => void; onOpenVehicle: (id: string) => void;
};

const web = (style: Record<string, unknown>) => (Platform.OS === 'web' ? (style as ViewStyle) : null);
const isDemo = (v: HeroVehicle) => !!v.description?.includes('DEMONSTRAÇÃO — NÃO ESTÁ À VENDA');

export function VehiclesHero({ compact, wide, minHeight, maxWidth, images, vehicles, loading, reduceMotion, onStock, onWhatsApp, onOpenVehicle }: Props) {
  // Slow Ken Burns zoom + crossfade between the two store photos.
  const zoom = useSharedValue(1);
  const fade = useSharedValue(0);
  const pulse = useSharedValue(0);
  const cue = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    zoom.value = withRepeat(withTiming(1.09, { duration: 16000, easing: Easing.inOut(Easing.sin) }), -1, true);
    fade.value = withRepeat(withDelay(2500, withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.ease) })), -1, true);
    pulse.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1, false);
    cue.value = withRepeat(withSequence(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.cubic) }), withTiming(0, { duration: 0 })), -1, false);
  }, [cue, fade, pulse, reduceMotion, zoom]);
  const zoomStyle = useAnimatedStyle(() => ({ transform: [{ scale: zoom.value }] }));
  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.value }));
  const pulseStyle = useAnimatedStyle(() => ({ opacity: 1 - pulse.value, transform: [{ scale: 1 + pulse.value * 1.6 }] }));
  const cueStyle = useAnimatedStyle(() => ({ opacity: 1 - cue.value, transform: [{ translateY: cue.value * 12 }] }));

  const available = vehicles.filter((v) => !isDemo(v));
  const featured = available.find((v) => v.image_url) ?? available[0];
  const enter = (delay: number) => (reduceMotion ? undefined : FadeInDown.delay(delay).springify().damping(14));
  const titleSize = compact ? 44 : wide ? 82 : 66;

  return (
    <View style={[styles.hero, { minHeight }]} {...motion({ spotlight: true })}>
      <Animated.View style={[StyleSheet.absoluteFill, zoomStyle]} pointerEvents="none">
        <Image source={{ uri: images[0] }} style={StyleSheet.absoluteFill} resizeMode="cover" accessible={false} />
        {images[1] && <Animated.View style={[StyleSheet.absoluteFill, fadeStyle]}><Image source={{ uri: images[1] }} style={StyleSheet.absoluteFill} resizeMode="cover" accessible={false} /></Animated.View>}
      </Animated.View>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8,8,8,0.55)' },
        web({ backgroundColor: 'transparent', backgroundImage: compact
          ? 'linear-gradient(180deg, rgba(8,8,8,.55) 0%, rgba(8,8,8,.62) 45%, rgba(8,8,8,.94) 100%)'
          : 'linear-gradient(90deg, rgba(8,8,8,.94) 0%, rgba(8,8,8,.74) 42%, rgba(8,8,8,.28) 72%, rgba(8,8,8,.5) 100%), linear-gradient(180deg, transparent 70%, rgba(8,8,8,.9) 100%)' })]} />

      <View style={[styles.grid, { maxWidth, paddingHorizontal: compact ? 20 : 34, paddingTop: compact ? 108 : 132, paddingBottom: compact ? 76 : 96, flexDirection: wide ? 'row' : 'column', gap: wide ? 56 : 32 }]}>
        <View style={{ flex: wide ? 1 : undefined, maxWidth: 700, zIndex: 2 }}>
          <Animated.View entering={enter(120)} style={styles.chip}>
            <View style={styles.dotWrap}>
              <Animated.View style={[styles.dotPulse, pulseStyle]} />
              <View style={styles.dot} />
            </View>
            <Text style={styles.chipText}>{loading ? 'Carregando estoque…' : available.length ? `${available.length} ${available.length === 1 ? 'veículo disponível' : 'veículos disponíveis'} agora` : 'Estoque atualizado toda semana'}</Text>
            <Text style={styles.chipCity}>· Marabá, PA</Text>
          </Animated.View>

          <Animated.Text entering={enter(220)} accessibilityRole="header" style={[styles.title, { fontSize: titleSize, lineHeight: titleSize * 1.02, marginTop: compact ? 18 : 24 }]}>Encontre seu</Animated.Text>
          <Animated.View entering={enter(300)}>
            <RotatingWord words={WORDS} style={[styles.title, styles.titleAccent, { fontSize: titleSize, lineHeight: titleSize * 1.08 }]} />
          </Animated.View>
          <Animated.Text entering={enter(380)} style={[styles.title, { fontSize: titleSize, lineHeight: titleSize * 1.02 }]}>em Marabá.</Animated.Text>

          <Animated.Text entering={enter(480)} style={[styles.lead, { fontSize: compact ? 16 : 19, lineHeight: compact ? 25 : 30 }]}>
            Revenda independente de Fiat, Toyota, Jeep e RAM. Atendimento próximo, financiamento e avaliação do seu usado na mesma conversa.
          </Animated.Text>

          <Animated.View entering={enter(580)} style={[styles.actions, { flexDirection: compact ? 'column' : 'row' }]}>
            <AnimatedPressable onPress={onStock} accessibilityRole="button" accessibilityLabel="Ver estoque" style={[styles.primary, compact && { width: '100%' }]} {...motion({ magnetic: true, ripple: 'dark' })}>
              <Text style={styles.primaryText}>Ver estoque</Text>
              <View style={styles.primaryIcon}><Feather name="arrow-down-right" size={18} color={YELLOW} /></View>
            </AnimatedPressable>
            <AnimatedPressable onPress={onWhatsApp} accessibilityRole="button" accessibilityLabel="Falar com um vendedor no WhatsApp" style={[styles.secondary, compact && { width: '100%' }, web({ backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' })]} {...motion({ magnetic: true, ripple: 'light' })}>
              <FontAwesome name="whatsapp" size={19} color={WHITE} />
              <Text style={styles.secondaryText}>Falar com um vendedor</Text>
            </AnimatedPressable>
          </Animated.View>

          <Animated.View entering={enter(680)} style={[styles.trust, { flexDirection: compact ? 'column' : 'row', alignItems: compact ? 'flex-start' : 'center' }]}>
            {[
              { icon: 'award' as const, text: 'Fiat · Toyota · Jeep · RAM' },
              { icon: 'credit-card' as const, text: 'Financiamento' },
              { icon: 'refresh-cw' as const, text: 'Avaliamos seu usado' },
            ].map((item) => (
              <View key={item.text} style={styles.trustItem}><Feather name={item.icon} size={15} color={YELLOW} /><Text style={styles.trustText}>{item.text}</Text></View>
            ))}
          </Animated.View>
        </View>

        {wide && <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(520).springify().damping(13)} style={{ width: 380, alignSelf: 'center', zIndex: 2 }}>
          <View style={[styles.featured, web({ backdropFilter: 'blur(18px) saturate(160%)', WebkitBackdropFilter: 'blur(18px) saturate(160%)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.18), 0 40px 80px -30px rgba(0,0,0,.8)' })]} {...motion({ tilt: true })}>
            <Text style={styles.featuredKicker}>{featured ? 'EM DESTAQUE NO ESTOQUE' : 'MARCAS COM QUE TRABALHAMOS'}</Text>
            {loading ? <View style={{ gap: 12, marginTop: 14 }}>
              <View style={[styles.skeleton, { height: 210 }]} {...motion({ shimmer: true })} />
              <View style={[styles.skeleton, { height: 22, width: '70%' }]} {...motion({ shimmer: true })} />
              <View style={[styles.skeleton, { height: 18, width: '45%' }]} {...motion({ shimmer: true })} />
            </View> : featured ? <AnimatedPressable onPress={() => onOpenVehicle(String(featured.id))} accessibilityRole="link" accessibilityLabel={`Ver ${featured.brand} ${featured.model}`}>
              <View style={styles.featuredImageWrap}>
                {featured.image_url ? <Image source={{ uri: featured.image_url }} resizeMode="cover" style={{ width: '100%', height: '100%' }} /> : <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Feather name="camera" size={30} color="#777" /></View>}
              </View>
              <Text style={styles.featuredBrand}>{featured.brand}</Text>
              <Text style={styles.featuredModel} numberOfLines={1}>{featured.model}</Text>
              <Text style={styles.featuredMeta}>{featured.year}{featured.mileage ? ` · ${featured.mileage}` : ''}</Text>
              <View style={styles.featuredFoot}>
                <Text style={styles.featuredPrice}>R$ {Number(featured.price).toLocaleString('pt-BR')}</Text>
                <View style={styles.featuredGo}><Feather name="arrow-up-right" size={18} color={BLACK} /></View>
              </View>
            </AnimatedPressable> : <View style={styles.brandGrid}>
              {['fiat', 'toyota', 'jeep', 'ram'].map((brand) => (
                <View key={brand} style={styles.brandCell}><Image source={{ uri: `https://cdn.simpleicons.org/${brand}/FFFFFF` }} resizeMode="contain" style={{ width: 54, height: 54 }} accessibilityLabel={brand} /></View>
              ))}
            </View>}
          </View>
        </Animated.View>}
      </View>

      {!compact && <AnimatedPressable onPress={onStock} accessibilityRole="button" accessibilityLabel="Rolar até o estoque" style={styles.cue}>
        <View style={styles.mouse}><Animated.View style={[styles.mouseDot, cueStyle]} /></View>
        <Text style={styles.cueText}>Role para ver o estoque</Text>
      </AnimatedPressable>}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { width: '100%', overflow: 'hidden', backgroundColor: '#0D0D0D', justifyContent: 'center' },
  grid: { width: '100%', alignSelf: 'center', alignItems: 'center', justifyContent: 'space-between' },
  chip: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  dotWrap: { width: 10, height: 10, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#3DDC84' },
  dotPulse: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: '#3DDC84' },
  chipText: { color: WHITE, fontFamily: font, fontWeight: '700', fontSize: 13 },
  chipCity: { color: 'rgba(255,255,255,0.6)', fontFamily: font, fontWeight: '500', fontSize: 13 },
  title: { color: WHITE, fontFamily: font, fontWeight: '900', letterSpacing: -1.6 },
  titleAccent: { color: YELLOW },
  lead: { color: 'rgba(255,255,255,0.8)', fontFamily: font, fontWeight: '400', maxWidth: 560, marginTop: 20 },
  actions: { gap: 12, marginTop: 30, alignItems: 'stretch' },
  primary: { minHeight: 58, paddingLeft: 26, paddingRight: 8, borderRadius: 999, backgroundColor: YELLOW, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  primaryText: { color: BLACK, fontFamily: font, fontWeight: '800', fontSize: 16 },
  primaryIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: BLACK, alignItems: 'center', justifyContent: 'center' },
  secondary: { minHeight: 58, paddingHorizontal: 24, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  secondaryText: { color: WHITE, fontFamily: font, fontWeight: '700', fontSize: 16 },
  trust: { gap: 18, marginTop: 30 },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  trustText: { color: 'rgba(255,255,255,0.82)', fontFamily: font, fontWeight: '600', fontSize: 13 },
  featured: { borderRadius: 28, padding: 18, backgroundColor: 'rgba(22,22,22,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  featuredKicker: { color: YELLOW, fontFamily: font, fontWeight: '800', fontSize: 11, letterSpacing: 1.6 },
  featuredImageWrap: { height: 210, borderRadius: 18, overflow: 'hidden', backgroundColor: '#1D1D1D', marginTop: 14 },
  featuredBrand: { color: 'rgba(255,255,255,0.6)', fontFamily: font, fontWeight: '700', fontSize: 11, letterSpacing: 1.2, marginTop: 16, textTransform: 'uppercase' },
  featuredModel: { color: WHITE, fontFamily: font, fontWeight: '900', fontSize: 24, marginTop: 3 },
  featuredMeta: { color: 'rgba(255,255,255,0.65)', fontFamily: font, fontSize: 13, marginTop: 4 },
  featuredFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  featuredPrice: { color: YELLOW, fontFamily: font, fontWeight: '900', fontSize: 24 },
  featuredGo: { width: 46, height: 46, borderRadius: 23, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center' },
  brandGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  brandCell: { width: '47%', height: 110, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  skeleton: { borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  cue: { position: 'absolute', bottom: 26, alignSelf: 'center', alignItems: 'center', gap: 8, zIndex: 3, minHeight: 44 },
  mouse: { width: 24, height: 38, borderRadius: 12, borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)', alignItems: 'center', paddingTop: 6 },
  mouseDot: { width: 4, height: 8, borderRadius: 2, backgroundColor: YELLOW },
  cueText: { color: 'rgba(255,255,255,0.7)', fontFamily: font, fontWeight: '600', fontSize: 11, letterSpacing: 1 },
});
