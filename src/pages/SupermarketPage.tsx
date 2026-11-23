import React, { useEffect, useRef, useState } from 'react';
import { Image, ImageBackground, Linking, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion, useSharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { POSTO_MAPS_URL as MAPS } from '../location';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { BackButton } from '../components/BackButton';
import { hasExternalMediaConsent } from '../components/SitePolicies';
import { GlassButton } from '../components/GlassButton';

const BLACK = '#0A0A0A';
const YELLOW = '#FFC107';
const INSTAGRAM = 'https://www.instagram.com/supermercado_lustosao/';
const MAPS_COORDINATES = '-5.3761816,-49.1393762';
const departments = [
  { icon: 'coffee', title: 'Padaria e lanchonete', description: 'Pães, lanches e opções para uma pausa no seu dia.' },
  { icon: 'shopping-bag', title: 'Açougue', description: 'Uma seção dedicada para as compras da sua casa e do seu churrasco.' },
  { icon: 'sun', title: 'Hortifruti', description: 'Frutas, verduras e legumes para levar mais frescor à mesa.' },
  { icon: 'home', title: 'Restaurante', description: 'Uma opção prática para fazer uma refeição durante o dia.' },
] as const;
const photos = [
  { uri: '/images/mercado-visao-geral.jpg', alt: 'Visão geral do interior do Mix Lustosão', title: 'O mercado por dentro', text: 'Um lugar completo para resolver o seu dia.' },
  { uri: '/images/mercado-padaria.jpg', alt: 'Padaria e lanchonete do Mix Lustosão', title: 'Padaria e lanchonete', text: 'Café, doces, salgados e opções para a pausa.' },
  { uri: '/images/mercado-hortifruti.jpg', alt: 'Hortifruti, frios e congelados do Mix Lustosão', title: 'Hortifruti, frios e congelados', text: 'Mais variedade para as compras da casa.' },
];

function visit(path: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign(path);
  else Linking.openURL(path);
}

/** Animate once when visible; content stays readable if motion or observation is unavailable. */
function Reveal({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const ref = useRef<React.ElementRef<typeof View>>(null);
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    if (Platform.OS !== 'web' || reduceMotion || typeof IntersectionObserver === 'undefined') return;
    const element = ref.current as unknown as HTMLElement | null;
    if (!element || typeof element.animate !== 'function') return;
    let animation: Animation | undefined;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      animation = element.animate([
        { opacity: 0, transform: 'translateY(14px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ], { duration: 550, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      observer.disconnect();
    }, { threshold: 0.08 });
    observer.observe(element);
    return () => { observer.disconnect(); animation?.cancel(); };
  }, [reduceMotion]);
  return <View ref={ref} style={style}>{children}</View>;
}

function MapsPreview({ compact }: { compact: boolean }) {
  const [externalAllowed, setExternalAllowed] = useState(hasExternalMediaConsent);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const update = (event: Event) => setExternalAllowed((event as CustomEvent).detail === 'all');
    window.addEventListener('lustosao:privacy-preference', update);
    return () => window.removeEventListener('lustosao:privacy-preference', update);
  }, []);
  return <View style={[styles.mapPreview, compact && styles.mapPreviewCompact]}>
    {Platform.OS === 'web' && externalAllowed ? React.createElement('iframe', {
      title: 'Mapa da unidade Mix Lustosão', src: `https://maps.google.com/maps?q=${MAPS_COORDINATES}&z=17&output=embed`, loading: 'lazy',
      referrerPolicy: 'no-referrer-when-downgrade', style: { width: '100%', height: '100%', border: 0, display: 'block' },
    }) : <AnimatedPressable onPress={() => Linking.openURL(MAPS)} style={styles.mapFallback} accessibilityRole="link" accessibilityLabel="Abrir localização do Mix Lustosão no Maps"><Feather name="map-pin" size={30} color={YELLOW} /><Text style={styles.footerText}>{Platform.OS === 'web' ? 'Mapa externo bloqueado · altere em Privacidade ou abra no Maps' : 'Abrir localização no Maps'}</Text></AnimatedPressable>}
  </View>;
}

export function SupermarketPage() {
  const { width } = useWindowDimensions();
  const compact = width < 760;
  const photoHeight = compact ? Math.min(480, Math.max(360, width * 1.05)) : 300;
  const padding = compact ? 20 : 48;
  const headerHeight = compact ? 64 : 84;
  const scrollProgress = useSharedValue(0);
  const progressStyle = useAnimatedStyle(() => ({ width: `${scrollProgress.value * 100}%` as `${number}%` }));
  return <View style={styles.page}>
    <View testID="market-fixed-header" style={[styles.header, { height: headerHeight, paddingHorizontal: compact ? 18 : 48 }]}>
      <View pointerEvents="none" style={styles.progressTrack}><Animated.View testID="market-scroll-progress" style={[styles.progressFill, progressStyle]} /></View>
      <BackButton onPress={() => setTimeout(() => visit('/'), 130)} accessibilityLabel="Voltar à página inicial" />
      <AnimatedPressable onPress={() => visit('/')} accessibilityRole="link" accessibilityLabel="Página inicial Lustosão" style={styles.centeredLogo}><Image source={{ uri: '/images/logo-mix-lustosao-branco.svg' }} resizeMode="contain" style={[styles.logo, compact && styles.logoCompact]} accessibilityLabel="Mix Lustosão Supermercado" /></AnimatedPressable>
      {!compact && <View style={styles.nav}><AnimatedPressable onPress={() => visit('/veiculos')} accessibilityRole="link"><Text style={styles.navText}>Veículos</Text></AnimatedPressable><AnimatedPressable onPress={() => visit('/')} accessibilityRole="link"><Text style={styles.navText}>Início</Text></AnimatedPressable></View>}
    </View>
    <ScrollView style={styles.bodyScroll} contentContainerStyle={styles.pageContent} onScroll={event => { const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent; const distance = contentSize.height - layoutMeasurement.height; scrollProgress.value = distance > 0 ? Math.max(0, Math.min(1, contentOffset.y / distance)) : 0; }} scrollEventThrottle={16}>
    <ImageBackground source={{ uri: '/images/mercado-visao-geral.jpg' }} resizeMode="cover" style={[styles.hero, { minHeight: compact ? 610 : 680 }]} imageStyle={styles.heroPhoto}>
      <View style={styles.shade} />
      <Reveal style={[styles.heroContent, { paddingHorizontal: padding }]}>
        <Text style={styles.eyebrow}>MIX LUSTOSÃO · MARABÁ</Text>
        <Text accessibilityRole="header" style={[styles.title, compact && styles.titleCompact]}>Seu mercado,{ '\n' }sua parada.</Text>
        <View style={styles.hoursBadge}><Feather name="clock" size={18} color={YELLOW} /><Text style={styles.hoursText}>Horário de atendimento · 6h30 às 21h</Text></View>
        <View style={styles.heroActions}>
          <GlassButton onPress={() => Linking.openURL(MAPS)} variant="primary">Como chegar</GlassButton>
          <GlassButton onPress={() => Linking.openURL(INSTAGRAM)} variant="dark" accessibilityLabel="Falar com o Mix Lustosão pelo Instagram">Falar no Instagram</GlassButton>
        </View>
      </Reveal>
    </ImageBackground>

    <View style={[styles.sections, { paddingHorizontal: padding }]}>
      <Reveal><Text style={styles.sectionEyebrow}>O MIX LUSTOSÃO</Text><Text accessibilityRole="header" style={[styles.sectionTitle, compact && styles.sectionTitleCompact]}>Um lugar para resolver o seu dia.</Text><Text style={styles.sectionIntro}>Conheça as áreas do supermercado e venha nos visitar em Marabá.</Text></Reveal>
      <View style={[styles.grid, compact && styles.gridCompact]}>
        {departments.map(item => <Reveal key={item.title} style={[styles.card, compact && styles.cardCompact]}>
          <View style={styles.icon}><Feather name={item.icon} size={22} color={YELLOW} /></View><Text style={styles.cardTitle}>{item.title}</Text><Text style={styles.cardText}>{item.description}</Text>
        </Reveal>)}
      </View>
    </View>

    <View style={[styles.photoSection, { paddingHorizontal: padding }]}>
      <Reveal><Text style={styles.sectionEyebrow}>CONHEÇA O MIX LUSTOSÃO</Text><Text accessibilityRole="header" style={[styles.sectionTitle, compact && styles.sectionTitleCompact]}>Cada área, do seu jeito.</Text></Reveal>
      <View style={[styles.photoGrid, compact && styles.photoGridCompact]}>
        {photos.map(photo => <Reveal key={photo.uri} style={[styles.photoCard, compact && styles.photoCardCompact]}>
          <Image source={{ uri: photo.uri }} resizeMode="cover" style={[styles.galleryPhoto, { height: photoHeight }]} accessibilityLabel={photo.alt} />
          <View style={styles.photoCaption}><Text style={styles.photoTitle}>{photo.title}</Text><Text style={styles.photoText}>{photo.text}</Text></View>
        </Reveal>)}
      </View>
    </View>

    <View style={[styles.socialSection, { paddingHorizontal: padding }]}>
      <Reveal style={[styles.socialCard, compact && styles.socialCardCompact]}>
        <View style={styles.socialIcon}><Feather name="instagram" size={32} color={YELLOW} /></View>
        <View style={styles.socialCopy}><Text style={styles.sectionEyebrow}>ACOMPANHE O MIX</Text><Text accessibilityRole="header" style={[styles.sectionTitle, compact && styles.sectionTitleCompact]}>O mercado mais perto de você.</Text><Text style={styles.sectionIntro}>Novidades, momentos do mercado e um canal direto para conversar com a equipe.</Text><Text style={styles.socialHandle}>@supermercado_lustosao</Text><GlassButton onPress={() => Linking.openURL(INSTAGRAM)} variant="dark" accessibilityLabel="Abrir Instagram do Mix Lustosão">Acompanhar no Instagram</GlassButton></View>
      </Reveal>
    </View>

    <View style={[styles.visit, { paddingHorizontal: padding }]}>
      <Reveal style={[styles.visitLayout, compact && styles.visitLayoutCompact]}>
        <View style={styles.visitCopy}>
          <Text style={styles.eyebrow}>ENCONTRE O MIX</Text><Text accessibilityRole="header" style={styles.visitTitle}>Sua próxima parada é aqui.</Text>
          <Text style={styles.visitText}>BR-230 Transamazônica, km 02 · KM2{ '\n' }Marabá – PA · após o aeroporto{ '\n' }CEP 68503-430</Text>
          <View style={styles.visitHours}><Feather name="clock" size={18} color={YELLOW} /><Text style={styles.footerText}>Atendimento das 6h30 às 21h</Text></View>
          <GlassButton onPress={() => Linking.openURL(MAPS)} variant="primary" accessibilityLabel="Como chegar ao Mix Lustosão pelo Posto Lustosão no Google Maps">Como chegar no Google Maps</GlassButton>
        </View>
        <View style={[styles.locationVisual, compact && styles.locationVisualCompact]}>
          <Image source={{ uri: '/images/mercado-fachada.jpg' }} resizeMode="cover" style={styles.locationPhoto} accessibilityLabel="Fachada do Mix Lustosão no Posto Lustosão" />
          <View style={styles.locationCaption}><Feather name="map-pin" size={17} color={YELLOW} /><Text style={styles.locationCaptionText}>Mix Lustosão · no Posto Lustosão</Text></View>
          <MapsPreview compact={compact} />
        </View>
      </Reveal>
    </View>

    <View style={[styles.footer, { paddingHorizontal: padding }]}>
      <View style={styles.footerInner}>
        <View style={[styles.footerColumns, compact && styles.footerColumnsCompact]}>
          <View style={[styles.footerBrand, compact && styles.footerColumnCompact]}><Image source={{ uri: '/images/logo-mix-lustosao-branco.svg' }} resizeMode="contain" style={styles.footerLogo} accessibilityLabel="Mix Lustosão Supermercado" /><Text style={styles.footerText}>Seu mercado, sua parada.{ '\n' }Marabá, Pará.</Text></View>
          <View style={[styles.footerColumn, compact && styles.footerColumnCompact]}><Text accessibilityRole="header" style={styles.footerHeading}>HORÁRIO</Text><Text style={styles.footerText}>6h30 às 21h</Text><Text style={styles.footerSmall}>Horário de atendimento</Text></View>
          <View style={[styles.footerColumn, compact && styles.footerColumnCompact]}><Text accessibilityRole="header" style={styles.footerHeading}>FALE COM O MIX</Text><Text style={styles.footerText}>Atendimento pelo Instagram</Text><AnimatedPressable onPress={() => Linking.openURL(INSTAGRAM)} style={styles.footerLink} accessibilityRole="link" accessibilityLabel="Instagram do Mix Lustosão"><Feather name="instagram" size={18} color={YELLOW} /><Text style={styles.footerLinkText}>@supermercado_lustosao</Text></AnimatedPressable></View>
          <View style={[styles.footerColumn, compact && styles.footerColumnCompact]}><Text accessibilityRole="header" style={styles.footerHeading}>ONDE ESTAMOS</Text><Text style={styles.footerText}>BR-230 Transamazônica, km 02{ '\n' }KM2 · Marabá – PA{ '\n' }Após o aeroporto · CEP 68503-430</Text><AnimatedPressable onPress={() => Linking.openURL(MAPS)} style={styles.footerLink} accessibilityRole="link" accessibilityLabel="Abrir localização do Mix Lustosão no Google Maps"><Feather name="map-pin" size={17} color={YELLOW} /><Text style={styles.footerLinkText}>Como chegar</Text></AnimatedPressable></View>
        </View>
        <View style={styles.footerBottom}><AnimatedPressable onPress={() => visit('/veiculos')} accessibilityRole="link"><Text style={styles.footerSmall}>Lustosão Veículos</Text></AnimatedPressable><AnimatedPressable onPress={() => visit('/')} accessibilityRole="link"><Text style={styles.footerSmall}>Página inicial Lustosão</Text></AnimatedPressable><Text style={styles.footerSmall}>© {new Date().getFullYear()} Mix Lustosão · Marabá, Pará</Text></View>
        <Text style={styles.footerCredit}>Nicolas Rodmann</Text>
      </View>
    </View>
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  footerCredit: { width: '100%', fontFamily: 'Satoshi, Arial, sans-serif', color: '#999999', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 24 },

  page: { flex: 1, backgroundColor: '#FFFFFF', minHeight: '100vh' as any }, bodyScroll: { flex: 1 }, pageContent: { paddingBottom: 0 },
  hero: { width: '100%', justifyContent: 'space-between', overflow: 'hidden', backgroundColor: BLACK },
  heroPhoto: { opacity: 0.82 }, shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(5,7,9,0.57)' },
  header: { flexShrink: 0, zIndex: 10, width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: BLACK },
  progressTrack: { position: 'absolute', top: 0, left: 0, right: 0, height: 3, backgroundColor: '#1D1D1D', overflow: 'hidden' }, progressFill: { height: 3, backgroundColor: YELLOW },
  centeredLogo: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  backButton: { minHeight: 44, minWidth: 44, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.32)' },
  backButtonCompact: { width: 44, height: 44, paddingHorizontal: 0 },
  backButtonText: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 14 },
  logo: { width: 174, height: 62 }, logoCompact: { width: 124 }, nav: { flexDirection: 'row', alignItems: 'center', gap: 22 }, navText: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 14 },
  heroContent: { width: '100%', maxWidth: 1296, alignSelf: 'center', alignItems: 'flex-start', paddingTop: 60, paddingBottom: 64 },
  eyebrow: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 12, letterSpacing: 2, marginBottom: 14 },
  title: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 60, lineHeight: 68, maxWidth: 740 }, titleCompact: { fontSize: 38, lineHeight: 45 },
  hoursBadge: { marginTop: 22, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 9, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: 'rgba(10,10,10,0.76)', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,193,7,0.42)' },
  hoursText: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 16, lineHeight: 24, fontWeight: '600', flexShrink: 1 },
  heroActions: { flexDirection: 'row', gap: 12, flexWrap: 'wrap', marginTop: 24 },
  sections: { paddingTop: 62, paddingBottom: 58, maxWidth: 1200, width: '100%', alignSelf: 'center' },
  sectionEyebrow: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 12, letterSpacing: 2 },
  sectionTitle: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 40, lineHeight: 47, marginTop: 10, maxWidth: 720 }, sectionTitleCompact: { fontSize: 30, lineHeight: 36 },
  sectionIntro: { color: '#585858', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 16, lineHeight: 25, marginTop: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 30 }, gridCompact: { flexDirection: 'column' },
  card: { width: '48%', flexGrow: 1, padding: 24, minHeight: 184, borderRadius: 18, backgroundColor: '#111' }, cardCompact: { width: '100%', minHeight: 148 },
  icon: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,193,7,0.14)', alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  cardTitle: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 18 }, cardText: { color: '#CCCCCC', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 16, lineHeight: 24, marginTop: 7 },
  photoSection: { paddingBottom: 62, maxWidth: 1296, width: '100%', alignSelf: 'center' }, photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 26 }, photoGridCompact: { flexDirection: 'column', alignItems: 'center' },
  photoCard: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 190, overflow: 'hidden', borderRadius: 16, backgroundColor: '#fff' }, photoCardCompact: { width: '100%', maxWidth: 560, flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  galleryPhoto: { width: '100%', alignSelf: 'center', borderRadius: 16 }, photoCaption: { marginTop: 13, gap: 5, paddingHorizontal: 2, paddingBottom: 8 },
  photoTitle: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 18 }, photoText: { color: '#656565', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 16, lineHeight: 24 },
  socialSection: { paddingBottom: 64 }, socialCard: { width: '100%', maxWidth: 1200, alignSelf: 'center', backgroundColor: YELLOW, borderRadius: 24, padding: 40, flexDirection: 'row', gap: 30, alignItems: 'flex-start' }, socialCardCompact: { padding: 24, flexDirection: 'column', gap: 16 },
  socialIcon: { width: 66, height: 66, borderRadius: 20, backgroundColor: BLACK, alignItems: 'center', justifyContent: 'center' }, socialCopy: { flex: 1, minWidth: 0, alignItems: 'flex-start' }, socialHandle: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 16, lineHeight: 24, marginTop: 18, marginBottom: 22 },
  visit: { paddingVertical: 64, backgroundColor: '#111' }, visitLayout: { width: '100%', maxWidth: 1200, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 40 }, visitLayoutCompact: { flexDirection: 'column', alignItems: 'stretch', gap: 32 },
  visitCopy: { flex: 1, minWidth: 0, alignItems: 'flex-start' }, visitTitle: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 34, lineHeight: 41 }, visitText: { color: '#D0D0D0', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 16, lineHeight: 26, marginTop: 18 },
  visitHours: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20, marginBottom: 24 }, locationVisual: { width: '48%', overflow: 'hidden', borderRadius: 20, backgroundColor: '#202326' }, locationVisualCompact: { width: '100%' },
  locationPhoto: { width: '100%', height: 190 }, locationCaption: { paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', gap: 8, alignItems: 'center' }, locationCaptionText: { color: '#fff', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 14, lineHeight: 20, flexShrink: 1 },
  mapPreview: { width: '100%', height: 250, overflow: 'hidden' }, mapPreviewCompact: { height: 250 }, mapFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  footer: { backgroundColor: BLACK, paddingTop: 48, paddingBottom: 28 }, footerInner: { width: '100%', maxWidth: 1200, alignSelf: 'center' }, footerColumns: { flexDirection: 'row', flexWrap: 'wrap', gap: 30, justifyContent: 'space-between' }, footerColumnsCompact: { flexDirection: 'column', gap: 30 },
  footerBrand: { width: '21%', minWidth: 180, gap: 18 }, footerColumn: { flexGrow: 1, flexBasis: 180, minWidth: 0, maxWidth: 285 }, footerColumnCompact: { width: '100%', maxWidth: '100%', flexGrow: 0, flexBasis: 'auto' }, footerLogo: { width: 160, height: 68 },
  footerHeading: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 14, letterSpacing: 1, marginBottom: 16 }, footerText: { color: '#DDDDDD', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 16, lineHeight: 25 }, footerSmall: { color: '#999999', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 14, lineHeight: 22 },
  footerLink: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, marginTop: 6 }, footerLinkText: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '600', fontSize: 14, lineHeight: 22, flexShrink: 1 }, footerBottom: { borderTopWidth: 1, borderTopColor: '#292929', marginTop: 36, paddingTop: 24, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16 },
});
