import React, { useEffect, useState } from 'react';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { Image, ImageBackground, Linking, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { GlassButton } from '../components/GlassButton';

const BLACK = '#0A0A0A';
const YELLOW = '#FFC107';
const WHITE = '#FFFFFF';
const MAPS_QUERY = 'Posto Lustosão, Rodovia Transamazônica, S/N, KM 02, Loteamento do Aeroporto, Marabá - PA, 68502-700';
const MAPS = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(MAPS_QUERY)}`;
const homepageSlides = ['/images/posto-lustosao.jpg', '/images/frota-lustosao.jpg'];

function HomeHeroSlideshow({ reduceMotion }: { reduceMotion: boolean }) {
  const progress = useSharedValue(0);
  const firstPhotoStyle = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));
  const secondPhotoStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  useEffect(() => {
    if (reduceMotion) return;
    progress.value = withRepeat(
      withSequence(
        withDelay(5200, withTiming(1, { duration: 1000 })),
        withDelay(5200, withTiming(0, { duration: 1000 })),
      ),
      -1,
      false,
    );
    return () => cancelAnimation(progress);
  }, [progress, reduceMotion]);

  return <>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFillObject, firstPhotoStyle]}>
      <ImageBackground source={{ uri: homepageSlides[0] }} resizeMode="cover" style={styles.backgroundImage} imageStyle={styles.photo} />
    </Animated.View>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFillObject, secondPhotoStyle]}>
      <ImageBackground source={{ uri: homepageSlides[1] }} resizeMode="cover" style={styles.backgroundImage} imageStyle={styles.photo} />
    </Animated.View>
    <View pointerEvents="none" style={styles.slideLabel}><Text style={styles.slideLabelText}>POSTO LUSTOSÃO · LUSTOSÃO EMPRESAS</Text></View>
  </>;
}

function visit(path: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign(path);
  else Linking.openURL(path);
}

export function BusinessHome() {
  const { width, height } = useWindowDimensions();
  const compact = width < 760;
  const reduceMotion = useReducedMotion();
  const [footerVisible, setFooterVisible] = useState(false);
  return (
    <View style={styles.page}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator scrollEventThrottle={16} onScroll={(event) => { if (!footerVisible && event.nativeEvent.contentOffset.y > 28) setFooterVisible(true); }}>
      <View style={[styles.hero, { minHeight: compact ? Math.max(height, 650) : Math.max(height, 820), backgroundColor: '#FFD200', justifyContent: 'flex-start' }]}>
        <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(650)} style={[styles.header, { paddingHorizontal: compact ? 20 : 48, minHeight: compact ? 58 : 84, justifyContent: compact ? 'center' : 'space-between' }]}>
          <Image source={{ uri: '/images/logo-lustosao.png' }} resizeMode="contain" style={[styles.logo, { tintColor: '#fff' }, compact ? { height: 48, width: 150 } : null]} accessibilityLabel="Lustosão" />
          {!compact ? <View style={styles.headerLinks}>
            <AnimatedPressable onPress={() => visit('/veiculos')}><Text style={styles.headerLink}>Veículos</Text></AnimatedPressable>
            <AnimatedPressable onPress={() => visit('/supermercado')}><Text style={styles.headerLink}>Supermercado</Text></AnimatedPressable>
          </View> : null}
        </Animated.View>
        <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(100).duration(720)} style={[styles.content, { paddingHorizontal: compact ? 16 : 48, paddingTop: compact ? 18 : 45, paddingBottom: compact ? 26 : 50, alignItems: 'center' }]}>
          <Animated.Text entering={reduceMotion ? undefined : FadeInDown.delay(180).duration(650)} style={[styles.eyebrow, { color: BLACK, textAlign: 'center', marginBottom: 8 }]}>MIX LUSTOSÃO · MARABÁ</Animated.Text>
          <Animated.Text entering={reduceMotion ? undefined : FadeInDown.delay(280).duration(700)} style={[styles.title, compact ? styles.titleCompact : null, { color: BLACK, textAlign: 'center' }]}>O Lustosão.{ '\n' }Tudo mais perto de você.</Animated.Text>
          <Animated.Text entering={reduceMotion ? undefined : FadeInDown.delay(400).duration(650)} style={[styles.description, { textAlign: 'center', color: BLACK, fontSize: compact ? 13 : 16, lineHeight: compact ? 19 : 24, marginTop: 8 }]}>Escolha sua próxima experiência com o Lustosão: veículos, supermercado ou transporte para empresas.</Animated.Text>
          <View style={{ width: '100%', alignItems: 'center', marginTop: compact ? 6 : 10, zIndex: 0 }} pointerEvents="none">
            <Image source={{ uri: '/images/lustosao-retrato-home.png' }} resizeMode="contain" accessibilityLabel="Representante da Lustosão Empresas em camisa polo preta, braços cruzados" style={{ width: compact ? Math.min(width - 32, 320) : 460, height: compact ? 425 : 600 }} />
          </View>
          {compact ? (
            <View style={{ width: '100%', flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: -105, zIndex: 2 }}>
              {[
                { label: 'VEÍCULOS', uri: '/images/logo-lustosao-veiculos-branca.png', path: '/veiculos' },
                { label: 'SUPERMERCADO', uri: '/images/logo-mix-lustosao-branco.svg', path: '/supermercado' },
                { label: 'TRANSPORTE', uri: '/images/logo-lustosao-empresas.svg', path: '/transportadora' },
              ].map((company, index) => {
                const cardSize = Math.floor((width - 48) / 3);
                return (
                  <AnimatedPressable key={company.path} onPress={() => visit(company.path)} accessibilityRole="button" accessibilityLabel={`Acessar ${company.label}`} style={{ width: cardSize, height: cardSize, borderRadius: 15, borderWidth: index === 0 ? 2 : 1, borderColor: index === 0 ? YELLOW : 'rgba(255,255,255,0.32)', backgroundColor: 'rgba(10,10,10,0.94)', padding: 7, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                    <Image source={{ uri: company.uri }} resizeMode="contain" style={{ width: '94%', height: Math.round(cardSize * .46) }} accessibilityLabel={`Logo ${company.label}`}/>
                    <Text style={{ color: WHITE, fontSize: width < 370 ? 8 : 9, fontWeight: '800', textAlign: 'center', letterSpacing: 0.3 }} numberOfLines={1}>{company.label}</Text>
                  </AnimatedPressable>
                );
              })}
            </View>
          ) : (
          <View style={[styles.options, { marginTop: -145, zIndex: 2 }]}>
            <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(520).duration(620)} style={[styles.option, styles.optionFeatured, compact ? styles.optionCompact : null]}>
              <View style={[styles.optionLogo, compact ? { height: 44, marginBottom: 4, alignItems: 'center' } : null]}><Image source={{ uri: '/images/logo-lustosao-veiculos-branca.png' }} resizeMode="contain" style={[styles.vehicleLogoFeatured, compact ? { height: 43, maxWidth: 160 } : null]} accessibilityLabel="Logo Lustosão Veículos" /></View>
              {!compact && <Text style={styles.optionDescription}>Carros selecionados e atendimento próximo para encontrar seu próximo veículo.</Text>}
              <GlassButton onPress={() => visit('/veiculos')} variant="primary" style={[styles.action, compact ? { height: 39, marginTop: 4 } : null]} accessibilityLabel="Entrar na loja de veículos">Ver carros disponíveis</GlassButton>
            </Animated.View>
            <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(640).duration(620)} style={[styles.option, compact ? styles.optionCompact : null]}>
              <View style={[styles.optionLogo, compact ? { height: 44, marginBottom: 4, alignItems: 'center' } : null]}><Image source={{ uri: '/images/logo-mix-lustosao-branco.svg' }} resizeMode="contain" style={[styles.marketLogo, compact ? { height: 43, maxWidth: 170 } : null]} accessibilityLabel="Logo Mix Lustosão Supermercado" /></View>
              {!compact && <Text style={styles.optionDescription}>Mercado, padaria, açougue, hortifruti e restaurante.</Text>}
              <GlassButton onPress={() => visit('/supermercado')} variant="primary" style={[styles.action, compact ? { height: 39, marginTop: 4 } : null]} accessibilityLabel="Entrar no supermercado">Acessar o supermercado</GlassButton>
            </Animated.View>
            <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(760).duration(620)} style={[styles.option, compact ? styles.optionCompact : null]}>
              <View style={[styles.optionLogo, compact ? { height: 44, marginBottom: 4, alignItems: 'center' } : null]}><Image source={{ uri: '/images/logo-lustosao-empresas.svg' }} resizeMode="contain" style={[styles.transportLogo, compact ? { height: 43, maxWidth: 170 } : null]} accessibilityLabel="Logo Lustosão Empresas Transportadora" /></View>
              {!compact && <Text style={styles.optionDescription}>Transporte e soluções logísticas para empresas.</Text>}
              <GlassButton onPress={() => visit('/transportadora')} variant="primary" style={[styles.action, compact ? { height: 39, marginTop: 4 } : null]} accessibilityLabel="Acessar a transportadora Lustosão Empresas">Acessar a transportadora</GlassButton>
            </Animated.View>
          </View>
          )}
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(880).duration(620)}>
            <AnimatedPressable onPress={() => Linking.openURL(MAPS)} style={[styles.locationCard, compact ? { marginTop: 18, paddingVertical: 10, paddingHorizontal: 12, minHeight: 70, backgroundColor: 'rgba(10,10,10,0.92)' } : { backgroundColor: 'rgba(10,10,10,0.92)' }]} accessibilityRole="link" accessibilityLabel="Como chegar. Abrir endereço no Maps">
              <View style={styles.locationIcon}><Feather name="map-pin" size={21} color={BLACK} /></View>
              <View style={styles.locationCopy}>
                <Text style={styles.locationEyebrow}>LOCALIZAÇÃO</Text>
                <Text style={styles.addressText}>BR 230 Transamazônica, km 02 - KM2, Marabá - PA, 68503-430 · após o aeroporto</Text>
              </View>
              <View style={[styles.locationAction, compact ? { display: 'none' } : null]}><Text style={styles.locationActionText}>COMO CHEGAR</Text><Feather name="arrow-up-right" size={16} color={YELLOW} /></View>
            </AnimatedPressable>
          </Animated.View>
        </Animated.View>
        {footerVisible ? <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(650)} style={styles.bottom}>
          <Text style={styles.bottomText}>LUSTOSÃO · MARABÁ, PARÁ</Text>
          <View style={[styles.footerLogos, compact ? styles.footerLogosCompact : null]}>
            <Image source={{ uri: '/images/logo-lustosao-veiculos-branca.png' }} resizeMode="contain" style={styles.footerBrandLogo} accessibilityLabel="Logo Lustosão Veículos" />
            <Image source={{ uri: '/images/logo-mix-lustosao-branco.svg' }} resizeMode="contain" style={styles.footerBrandLogo} accessibilityLabel="Logo Mix Lustosão Supermercado" />
            <Image source={{ uri: '/images/logo-lustosao-empresas.svg' }} resizeMode="contain" style={styles.footerBrandLogo} accessibilityLabel="Logo Lustosão Empresas Transportadora" />
          </View>
        </Animated.View> : null}
      </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, minHeight: '100vh' as any, backgroundColor: BLACK },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  hero: { width: '100%', justifyContent: 'space-between', overflow: 'hidden' },
  backgroundImage: { ...StyleSheet.absoluteFillObject },
  photo: { opacity: 0.88 },
  shade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10,10,10,0.34)' },
  slideLabel: { position: 'absolute', right: 24, bottom: 18, paddingHorizontal: 13, paddingVertical: 8, borderRadius: 999, backgroundColor: 'rgba(10,10,10,0.68)' },
  slideLabelText: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 11, letterSpacing: 0.3 },
  header: { width: '100%', minHeight: 84, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(10,10,10,0.84)' },
  logo: { width: 174, height: 62 },
  headerLinks: { flexDirection: 'row', alignItems: 'center', gap: 30 },
  headerLink: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 14 },
  content: { width: '100%', alignItems: 'flex-start', paddingBottom: 54 },
  eyebrow: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 11, fontWeight: '900', letterSpacing: 2.2, marginBottom: 15 },
  title: { color: '#FFFFFF', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 58, lineHeight: 64, maxWidth: 720, letterSpacing: -0.4 },
  titleCompact: { fontSize: 28, lineHeight: 33 },
  description: { color: 'rgba(255,255,255,0.92)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 16, lineHeight: 25, maxWidth: 580, marginTop: 16 },
  options: { width: '100%', maxWidth: 1160, flexDirection: 'row', gap: 16, marginTop: 34 },
  optionsCompact: { flexDirection: 'column', gap: 9, marginTop: 15 },
  option: { flex: 1, minWidth: 0, padding: 24, borderRadius: 20, backgroundColor: 'rgba(10,10,10,0.94)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  optionFeatured: { flex: 1.14, borderWidth: 2, borderColor: YELLOW, backgroundColor: 'rgba(10,10,10,0.98)' },
  optionCompact: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, minHeight: 102, flex: 0, alignItems: 'center' },
  optionLogo: { width: '100%', height: 112, alignItems: 'flex-start', justifyContent: 'center', marginBottom: 12 },
  vehicleLogo: { width: '100%', maxWidth: 228, height: 76 },
  vehicleLogoFeatured: { width: '100%', maxWidth: 270, height: 88 },
  marketLogo: { width: '100%', maxWidth: 252, height: 112 },
  transportLogo: { width: '100%', maxWidth: 252, height: 112 },
  optionDescription: { color: 'rgba(255,255,255,0.76)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '500', fontSize: 13, lineHeight: 20, height: 60, marginTop: 9 },
  action: { width: '100%', height: 52, marginTop: 18 },
  locationCard: { width: '100%', maxWidth: 780, minHeight: 90, flexDirection: 'row', alignItems: 'center', gap: 15, marginTop: 26, paddingHorizontal: 18, paddingVertical: 16, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', backgroundColor: 'rgba(10,10,10,0.82)' },
  locationIcon: { width: 46, height: 46, flexShrink: 0, borderRadius: 14, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center' },
  locationCopy: { flex: 1, gap: 5 },
  locationEyebrow: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 9, letterSpacing: 1.5 },
  addressText: { color: '#FFFFFF', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '600', fontSize: 12, lineHeight: 18 },
  locationAction: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  locationActionText: { color: '#FFFFFF', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 9, letterSpacing: 0.8 },
  bottom: { width: '100%', minHeight: 190, paddingHorizontal: 26, paddingVertical: 22, alignItems: 'center', justifyContent: 'center', gap: 14, backgroundColor: 'rgba(10,10,10,0.84)' },
  bottomText: { color: 'rgba(255,255,255,0.65)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 10, letterSpacing: 1.4 },
  footerLogos: { width: '100%', maxWidth: 760, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', gap: 20 },
  footerLogosCompact: { flexWrap: 'wrap', justifyContent: 'center', gap: 16 },
  footerBrandLogo: { width: 180, height: 58 },
});

