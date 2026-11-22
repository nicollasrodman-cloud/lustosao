import React, { useEffect, useRef, useState } from 'react';
import { Image, Linking, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { AnimatedPressable } from '../components/AnimatedPressable';

const BLACK = '#0A0A0A';
const YELLOW = '#FFD200';
const WHITE = '#FFFFFF';
const MAPS_QUERY = 'Posto Lustosão, Rodovia Transamazônica, S/N, KM 02, Loteamento do Aeroporto, Marabá - PA, 68502-700';
const MAPS = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(MAPS_QUERY)}`;
const companies = [
  { title: 'Veículos', logo: '/images/logo-lustosao-veiculos-branca.png', path: '/veiculos', description: 'Carros selecionados e condições de financiamento para sua próxima conquista.', shortDescription: 'Carros e financiamento', action: 'Ver carros disponíveis' },
  { title: 'Supermercado', logo: '/images/logo-mix-lustosao-branco.svg', path: '/supermercado', description: 'Mercado, padaria, açougue, hortifruti e restaurante.', shortDescription: 'Compras do dia a dia', action: 'Acessar o supermercado' },
  { title: 'Transporte', logo: '/images/logo-lustosao-empresas.svg', path: '/transportadora', description: 'Transporte e soluções logísticas para empresas.', shortDescription: 'Transporte para empresas', action: 'Acessar a transportadora' },
];

function visit(path: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign(path);
  else Linking.openURL(path);
}

function HomeReveal({ children, delay = 0, rise = false, reduceMotion, style, pointerEvents }: {
  children: React.ReactNode; delay?: number; rise?: boolean; reduceMotion: boolean;
  style?: StyleProp<ViewStyle>; pointerEvents?: 'none' | 'auto';
}) {
  const progress = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (reduceMotion) { progress.value = 1; return; }
    progress.value = withDelay(delay, withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) }));
    return () => cancelAnimation(progress);
  }, [delay, progress, reduceMotion]);
  const revealStyle = useAnimatedStyle(() => ({ opacity: progress.value, transform: [{ translateY: rise ? 12 * (1 - progress.value) : 0 }] }));
  return <Animated.View pointerEvents={pointerEvents} style={[style, revealStyle]}>{children}</Animated.View>;
}

function CompanyCard({ company, compact, cardSize, featured, onVisit }: {
  company: typeof companies[number]; compact: boolean; cardSize: number; featured: boolean; onVisit: (path: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [focused, setFocused] = useState(false);
  const active = hovered || pressed || focused;
  return (
    <AnimatedPressable
      onPress={() => onVisit(company.path)}
      onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
      onPressIn={() => setPressed(true)} onPressOut={() => setPressed(false)}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      pressDepth={0.025}
      accessibilityRole="link" accessibilityLabel={`Acessar ${company.title}`} accessibilityHint={company.shortDescription}
      style={compact ? styles.mobileOption : [styles.option, featured && styles.optionFeatured, active && styles.optionActive]}
    >
      {compact ? <>
        <View style={[styles.mobileCard, { width: cardSize, height: cardSize }, featured && styles.optionFeatured, active && styles.optionActive]}>
          <View style={styles.mobileLogoPanel}><Image source={{ uri: company.logo }} resizeMode="contain" style={styles.mobileLogo} accessibilityLabel={`Logo ${company.title}`} /></View>
          <Text style={[styles.mobileCardTitle, { fontSize: cardSize < 100 ? 10 : 11 }]}>{company.title}</Text>
        </View>
        <Text style={styles.mobileOptionDescription}>{company.shortDescription}</Text>
      </> : <>
        <View style={styles.optionLogo}><Image source={{ uri: company.logo }} resizeMode="contain" style={styles.companyLogo} accessibilityLabel={`Logo ${company.title}`} /></View>
        <Text style={styles.cardTitle}>{company.title}</Text>
        <Text style={styles.optionDescription}>{company.description}</Text>
        <View style={[styles.cardAction, active && styles.cardActionActive]}><Text style={styles.cardActionText}>{company.action}</Text></View>
      </>}
    </AnimatedPressable>
  );
}

export function BusinessHome() {
  const { width, height } = useWindowDimensions();
  const compact = width < 760;
  const reduceMotion = useReducedMotion();
  const navigationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exitProgress = useSharedValue(1);
  useEffect(() => {
    const restore = () => {
      if (navigationTimer.current !== null) clearTimeout(navigationTimer.current);
      navigationTimer.current = null;
      cancelAnimation(exitProgress);
      exitProgress.value = 1;
    };
    if (Platform.OS === 'web') window.addEventListener('pageshow', restore);
    return () => {
      if (Platform.OS === 'web') window.removeEventListener('pageshow', restore);
      if (navigationTimer.current !== null) clearTimeout(navigationTimer.current);
      cancelAnimation(exitProgress);
    };
  }, [exitProgress]);
  const exitStyle = useAnimatedStyle(() => ({ opacity: exitProgress.value, transform: [{ translateY: -4 * (1 - exitProgress.value) }] }));
  const navigate = (path: string) => {
    if (navigationTimer.current !== null) return;
    if (reduceMotion) { visit(path); return; }
    exitProgress.value = withTiming(0, { duration: 180, easing: Easing.out(Easing.quad) });
    navigationTimer.current = setTimeout(() => visit(path), 180);
  };
  const sidePadding = compact ? 16 : 32;
  const portraitWidth = compact ? Math.min(width - 40, 320) : Math.min(300, Math.max(240, height * 0.30));
  const portraitHeight = portraitWidth * 4 / 3;
  const cardSize = Math.floor((width - sidePadding * 2 - 16) / 3);
  const overlap = Math.round(portraitHeight * 0.22);
  // Fade only the photograph's outer background into the page; preserve the face and shirt.
  const portraitBlend = Platform.OS === 'web' ? {
    maskImage: 'linear-gradient(to right, transparent, #000 8%, #000 92%, transparent), linear-gradient(to bottom, transparent, #000 3%, #000 96%, transparent)',
    maskComposite: 'intersect',
    WebkitMaskImage: 'linear-gradient(to right, transparent, #000 8%, #000 92%, transparent), linear-gradient(to bottom, transparent, #000 3%, #000 96%, transparent)',
    WebkitMaskComposite: 'source-in',
  } as ViewStyle : undefined;

  return (
    <View style={styles.page}>
      <Animated.View style={[styles.scroll, exitStyle]}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator>
          <View style={[styles.hero, { minHeight: height }]}>
            <HomeReveal reduceMotion={reduceMotion} style={[styles.header, { paddingHorizontal: sidePadding, minHeight: compact ? 64 : 84 }]}>
              <Image source={{ uri: '/images/logo-lustosao-empresas.svg' }} resizeMode="contain" style={[styles.logo, compact && styles.logoCompact]} accessibilityLabel="Lustosão" />
              {!compact && <View style={styles.headerLinks}>
                <AnimatedPressable onPress={() => navigate('/veiculos')} accessibilityRole="link"><Text style={styles.headerLink}>Veículos</Text></AnimatedPressable>
                <AnimatedPressable onPress={() => navigate('/supermercado')} accessibilityRole="link"><Text style={styles.headerLink}>Supermercado</Text></AnimatedPressable>
              </View>}
            </HomeReveal>
            <View style={[styles.content, { paddingHorizontal: sidePadding, paddingTop: compact ? 22 : 28 }]}>
              <View style={styles.intro}>
                <HomeReveal reduceMotion={reduceMotion} delay={80} rise style={styles.textReveal}><Text style={styles.eyebrow}>MIX LUSTOSÃO · MARABÁ</Text></HomeReveal>
                <HomeReveal reduceMotion={reduceMotion} delay={140} rise style={styles.textReveal}><Text accessibilityRole="header" style={[styles.title, { fontSize: compact ? 28 : Math.min(56, width * 0.055), lineHeight: compact ? 34 : Math.min(64, width * 0.063) }]}>O Lustosão.{ '\n' }Tudo mais perto de você.</Text></HomeReveal>
                <HomeReveal reduceMotion={reduceMotion} delay={220} rise style={styles.textReveal}><Text style={[styles.description, compact && styles.descriptionCompact]}>Veículos, supermercado e transporte. Escolha onde entrar.</Text></HomeReveal>
              </View>
              <HomeReveal reduceMotion={reduceMotion} delay={220} pointerEvents="none" style={styles.portrait}>
                <View style={[{ width: portraitWidth, height: portraitHeight }, portraitBlend]}>
                  <Image source={{ uri: '/images/lustosao-retrato-home.png' }} resizeMode="contain" accessibilityLabel="Representante da Lustosão Empresas em camisa polo preta, braços cruzados" style={{ width: portraitWidth, height: portraitHeight }} />
                </View>
              </HomeReveal>
              <View style={[styles.options, { marginTop: -overlap, gap: compact ? 8 : 16 }]}>
                {companies.map((company, index) => (
                  <HomeReveal key={company.path} reduceMotion={reduceMotion} delay={340 + index * 90} style={compact ? { width: cardSize } : styles.desktopOption}>
                    <CompanyCard company={company} compact={compact} cardSize={cardSize} featured={index === 0} onVisit={navigate} />
                  </HomeReveal>
                ))}
              </View>
              <HomeReveal reduceMotion={reduceMotion} delay={580} rise style={styles.locationReveal}>
                <AnimatedPressable onPress={() => Linking.openURL(MAPS)} pressDepth={0.02} style={[styles.locationCard, compact && styles.locationCardCompact]} accessibilityRole="link" accessibilityLabel="Como chegar. Abrir endereço no Maps">
                  <View style={styles.locationMain}>
                    <View style={styles.locationIcon}><Feather name="map-pin" size={21} color={BLACK} /></View>
                    <View style={styles.locationCopy}>
                      <Text style={styles.locationEyebrow}>POSTO LUSTOSÃO</Text>
                      <Text style={styles.addressText}>BR-230 Transamazônica, km 02{ '\n' }Marabá – PA · após o aeroporto</Text>
                      <Text style={styles.addressDetail}>KM2 · CEP 68503-430</Text>
                    </View>
                  </View>
                  <View style={[styles.locationAction, compact && styles.locationActionCompact]}><Feather name="map" size={17} color={BLACK} /><Text style={styles.locationActionText}>Como chegar</Text></View>
                </AnimatedPressable>
              </HomeReveal>
            </View>
            <View style={styles.bottom}>
              <Text style={styles.bottomText}>LUSTOSÃO · MARABÁ, PARÁ</Text>
              <View style={styles.footerLogos}>
                {companies.map(company => <Image key={company.path} source={{ uri: company.logo }} resizeMode="contain" style={[styles.footerBrandLogo, compact && { width: Math.min(cardSize, 150), height: 48 }]} accessibilityLabel={`Logo ${company.title}`} />)}
              </View>
            </View>
          </View>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, minHeight: '100vh' as any, backgroundColor: YELLOW },
  scroll: { flex: 1 }, scrollContent: { flexGrow: 1 },
  hero: { width: '100%', overflow: 'hidden', backgroundColor: YELLOW },
  header: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: BLACK },
  logo: { width: 174, height: 62 }, logoCompact: { width: 150, height: 48 },
  headerLinks: { position: 'absolute', right: 32, flexDirection: 'row', alignItems: 'center', gap: 24 },
  headerLink: { fontFamily: 'Satoshi, Arial, sans-serif', color: WHITE, fontWeight: '700', fontSize: 14 },
  content: { width: '100%', maxWidth: 1280, alignSelf: 'center', alignItems: 'center', paddingBottom: 36 },
  textReveal: { width: '100%', alignItems: 'center' }, intro: { width: '100%', alignItems: 'center' },
  eyebrow: { fontFamily: 'Satoshi, Arial, sans-serif', color: BLACK, fontSize: 11, fontWeight: '800', letterSpacing: 2, textAlign: 'center', marginBottom: 10 },
  title: { fontFamily: 'Satoshi, Arial, sans-serif', color: BLACK, fontWeight: '700', maxWidth: 960, textAlign: 'center' },
  description: { fontFamily: 'Satoshi, Arial, sans-serif', color: BLACK, fontSize: 16, lineHeight: 24, maxWidth: 600, marginTop: 12, textAlign: 'center' },
  descriptionCompact: { fontSize: 14, lineHeight: 21, maxWidth: 360 },
  portrait: { width: '100%', alignItems: 'center', marginTop: 18 },
  options: { width: '100%', maxWidth: 1160, flexDirection: 'row', justifyContent: 'center', alignItems: 'stretch', zIndex: 2, backgroundColor: YELLOW },
  desktopOption: { flex: 1, minWidth: 0 },
  option: { flex: 1, minWidth: 0, padding: 20, borderRadius: 20, backgroundColor: WHITE, borderWidth: 1, borderColor: '#E6E6E6', alignItems: 'center' },
  optionFeatured: { borderWidth: 2, borderColor: '#D99A00', shadowColor: BLACK, shadowOpacity: 0.13, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } },
  optionActive: { borderColor: BLACK, backgroundColor: '#FFFDF1', shadowColor: BLACK, shadowOpacity: 0.15, shadowRadius: 16, shadowOffset: { width: 0, height: 7 } },
  optionLogo: { width: '100%', height: 100, borderRadius: 12, backgroundColor: BLACK, alignItems: 'center', justifyContent: 'center' },
  companyLogo: { width: '88%', maxWidth: 252, height: 84 },
  cardTitle: { fontFamily: 'Satoshi, Arial, sans-serif', color: BLACK, fontSize: 20, fontWeight: '800', textAlign: 'center', marginTop: 16 },
  optionDescription: { fontFamily: 'Satoshi, Arial, sans-serif', color: '#444444', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8, marginBottom: 18, flexGrow: 1 },
  cardAction: { width: '100%', minHeight: 52, borderRadius: 26, backgroundColor: '#FFC107', paddingHorizontal: 14, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  cardActionActive: { backgroundColor: '#F0B400' },
  cardActionText: { fontFamily: 'Satoshi, Arial, sans-serif', color: BLACK, fontSize: 14, fontWeight: '800', textAlign: 'center' },
  mobileOption: { width: '100%', alignItems: 'center' },
  mobileCard: { flexShrink: 0, borderRadius: 14, backgroundColor: WHITE, borderWidth: 1, borderColor: '#E6E6E6', padding: 6, alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden' },
  mobileLogoPanel: { width: '100%', flex: 1, borderRadius: 8, backgroundColor: BLACK, alignItems: 'center', justifyContent: 'center' },
  mobileLogo: { width: '92%', height: '88%' },
  mobileCardTitle: { fontFamily: 'Satoshi, Arial, sans-serif', color: BLACK, fontWeight: '800', textAlign: 'center', paddingTop: 7, paddingBottom: 2 },
  mobileOptionDescription: { fontFamily: 'Satoshi, Arial, sans-serif', color: BLACK, fontSize: 11, lineHeight: 15, textAlign: 'center', marginTop: 7, minHeight: 30, paddingHorizontal: 2 },
  locationReveal: { width: '100%', maxWidth: 780 },
  locationCard: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 26, padding: 20, borderRadius: 18, backgroundColor: BLACK },
  locationCardCompact: { flexDirection: 'column', alignItems: 'stretch', gap: 16, marginTop: 20, padding: 16 },
  locationMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 },
  locationIcon: { width: 44, height: 44, flexShrink: 0, borderRadius: 14, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center' },
  locationCopy: { flex: 1, minWidth: 0, gap: 5 },
  locationEyebrow: { fontFamily: 'Satoshi, Arial, sans-serif', color: YELLOW, fontWeight: '800', fontSize: 10, letterSpacing: 1.5 },
  addressText: { fontFamily: 'Satoshi, Arial, sans-serif', color: WHITE, fontWeight: '500', fontSize: 14, lineHeight: 21 },
  addressDetail: { fontFamily: 'Satoshi, Arial, sans-serif', color: '#BBBBBB', fontSize: 12, lineHeight: 18 },
  locationAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: YELLOW },
  locationActionCompact: { width: '100%' },
  locationActionText: { fontFamily: 'Satoshi, Arial, sans-serif', color: BLACK, fontWeight: '800', fontSize: 13 },
  bottom: { width: '100%', marginTop: 'auto', paddingHorizontal: 16, paddingVertical: 24, alignItems: 'center', justifyContent: 'center', gap: 16, backgroundColor: BLACK },
  bottomText: { fontFamily: 'Satoshi, Arial, sans-serif', color: '#CFCFCF', fontWeight: '700', fontSize: 10, letterSpacing: 1.4 },
  footerLogos: { width: '100%', maxWidth: 760, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  footerBrandLogo: { width: 180, height: 58 },
});
