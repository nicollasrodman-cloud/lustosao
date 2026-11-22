import React, { useEffect, useRef, useState } from 'react';
import { Image, Linking, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { POSTO_MAPS_URL as MAPS } from '../location';
import { AnimatedPressable } from '../components/AnimatedPressable';

const BLACK = '#0A0A0A';
const YELLOW = '#FFD200';
const WHITE = '#FFFFFF';
const socialProfiles = [
  { title: 'Veículos', handle: '@lustosao_veiculos', url: 'https://www.instagram.com/lustosao_veiculos/' },
  { title: 'Supermercado', handle: '@supermercado_lustosao', url: 'https://www.instagram.com/supermercado_lustosao/' },
];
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

function FooterSection({ title, icon, compact, width, children }: {
  title: string; icon: 'clock' | 'instagram' | 'map-pin'; compact: boolean; width: '100%' | '45%' | '21%'; children: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const reduceMotion = useReducedMotion();
  const toggleId = `home-footer-toggle-${icon}`;
  const contentId = `home-footer-content-${icon}`;
  const content = <View style={compact ? styles.footerAccordionContent : undefined}>{children}</View>;
  return <View style={[styles.footerColumn, { width }, compact && styles.footerAccordion]}>
    {compact ? <AnimatedPressable nativeID={toggleId} onPress={() => setExpanded(value => !value)} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ expanded }} aria-expanded={expanded} aria-controls={contentId} style={styles.footerAccordionButton} pressDepth={0.015}>
      <Feather name={icon} size={17} color={YELLOW} />
      <Text style={[styles.footerHeading, styles.footerAccordionTitle]}>{title}</Text>
      <View style={[{ transform: [{ rotate: expanded ? '180deg' : '0deg' }] }, Platform.OS === 'web' && { transition: reduceMotion ? 'none' : 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)' } as ViewStyle]}><Feather name="chevron-down" size={19} color={YELLOW} /></View>
    </AnimatedPressable> : <View style={styles.footerHeadingRow}><Feather name={icon} size={16} color={YELLOW} /><Text accessibilityRole="header" style={styles.footerHeading}>{title}</Text></View>}
    {compact && Platform.OS === 'web' ? React.createElement('div', {
      id: contentId, role: 'region', 'aria-labelledby': toggleId, 'aria-hidden': !expanded, inert: !expanded ? true : undefined,
      style: { display: 'grid', gridTemplateRows: expanded ? '1fr' : '0fr', opacity: expanded ? 1 : 0, pointerEvents: expanded ? 'auto' : 'none', transition: reduceMotion ? 'none' : 'grid-template-rows 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease' },
    }, <View style={{ minHeight: 0, overflow: 'hidden' }}>{content}</View>) : (!compact || expanded) && content}
  </View>;
}

export function BusinessHome() {
  const { width, height } = useWindowDimensions();
  const compact = width < 760;
  const reduceMotion = useReducedMotion();
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const scrollProgress = useSharedValue(0);
  const scrollMetrics = useRef({ y: 0, contentHeight: 0, viewportHeight: 0 });
  const updateScrollProgress = () => {
    const { y, contentHeight, viewportHeight } = scrollMetrics.current;
    const distance = contentHeight - viewportHeight;
    scrollProgress.value = distance > 0 ? Math.max(0, Math.min(1, y / distance)) : 0;
  };
  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    scrollMetrics.current = { y: contentOffset.y, contentHeight: contentSize.height, viewportHeight: layoutMeasurement.height };
    updateScrollProgress();
  };
  const progressStyle = useAnimatedStyle(() => ({ width: `${scrollProgress.value * 100}%` as `${number}%` }));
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
  const headerHeight = compact ? 64 : 84;
  const mobilePortraitBudget = Math.max(150, (height - (width < 380 ? 405 : 380)) / 1.04);
  const portraitWidth = compact ? Math.min(width - 40, 320, mobilePortraitBudget) : Math.min(400, Math.max(300, height * 0.40));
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
        <View testID="home-fixed-header" style={[styles.header, { paddingHorizontal: sidePadding, height: headerHeight }]}>
          <View pointerEvents="none" style={styles.scrollProgressTrack}><Animated.View testID="home-scroll-progress" style={[styles.scrollProgressFill, progressStyle]} /></View>
              <Image source={{ uri: '/images/logo-lustosao-empresas.svg' }} resizeMode="contain" style={[styles.logo, compact && styles.logoCompact]} accessibilityLabel="Lustosão" />
              {!compact && <View style={styles.headerLinks}>
                <AnimatedPressable onPress={() => navigate('/veiculos')} accessibilityRole="link"><Text style={styles.headerLink}>Veículos</Text></AnimatedPressable>
                <AnimatedPressable onPress={() => navigate('/supermercado')} accessibilityRole="link"><Text style={styles.headerLink}>Supermercado</Text></AnimatedPressable>
              </View>}
        </View>
        <ScrollView ref={scrollRef} testID="home-scroll" style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator onScroll={handleScroll} scrollEventThrottle={16}
          onContentSizeChange={(_width, contentHeight) => { scrollMetrics.current.contentHeight = contentHeight; updateScrollProgress(); }}
          onLayout={event => { scrollMetrics.current.viewportHeight = event.nativeEvent.layout.height; updateScrollProgress(); }}>
          <View style={[styles.hero, { minHeight: height - headerHeight }]}>

            <View style={[styles.content, { paddingHorizontal: sidePadding, paddingTop: compact ? 22 : 28 }]}>
              <View style={styles.intro}>
                <HomeReveal reduceMotion={reduceMotion} delay={80} rise style={styles.textReveal}><Text style={styles.eyebrow}>MIX LUSTOSÃO · MARABÁ</Text></HomeReveal>
                <HomeReveal reduceMotion={reduceMotion} delay={140} rise style={styles.textReveal}><Text accessibilityRole="header" style={[styles.title, { fontSize: compact ? 28 : Math.min(56, width * 0.055), lineHeight: compact ? 34 : Math.min(64, width * 0.063) }]}>O Lustosão.{ '\n' }Tudo mais perto de você.</Text></HomeReveal>
                <HomeReveal reduceMotion={reduceMotion} delay={220} rise style={styles.textReveal}><Text style={[styles.description, compact && styles.descriptionCompact]}>Veículos, supermercado e transporte. Escolha onde entrar.</Text></HomeReveal>
              </View>
              <HomeReveal reduceMotion={reduceMotion} delay={220} pointerEvents="none" style={styles.portrait}>
                <View style={[{ width: portraitWidth, height: portraitHeight }, portraitBlend]}>
                  {Platform.OS === 'web' ? React.createElement('img', {
                    src: '/images/lustosao-retrato-home-640.webp',
                    srcSet: '/images/lustosao-retrato-home-640.webp 640w, /images/lustosao-retrato-home-960.webp 960w',
                    sizes: `${Math.ceil(portraitWidth)}px`,
                    width: 1086, height: 1448,
                    alt: 'Representante da Lustosão Empresas em camisa polo preta, braços cruzados',
                    fetchPriority: 'high', loading: 'eager', decoding: 'async',
                    style: { display: 'block', width: portraitWidth, height: portraitHeight, objectFit: 'contain' },
                    onError: (event: React.SyntheticEvent<HTMLImageElement>) => {
                      const image = event.currentTarget;
                      if (image.getAttribute('src') !== '/images/lustosao-retrato-home.png') {
                        image.removeAttribute('srcset');
                        image.src = '/images/lustosao-retrato-home.png';
                      }
                    },
                  }) : <Image source={{ uri: '/images/lustosao-retrato-home.png' }} resizeMode="contain" accessibilityLabel="Representante da Lustosão Empresas em camisa polo preta, braços cruzados" style={{ width: portraitWidth, height: portraitHeight }} />}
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
            <View style={[styles.bottom, { paddingHorizontal: compact ? 16 : 32 }]}>
              <View style={styles.footerContent}>
                <Text style={styles.bottomText}>LUSTOSÃO · MARABÁ, PARÁ</Text>
                <View style={styles.footerLogos}>
                  {companies.map(company => <Image key={company.path} source={{ uri: company.logo }} resizeMode="contain" style={[styles.footerBrandLogo, compact && { width: Math.min(cardSize, 150), height: 48 }]} accessibilityLabel={`Logo ${company.title}`} />)}
                </View>
                <View style={[styles.footerColumns, compact && styles.footerColumnsCompact]}>
                  <View style={[styles.footerColumn, { width: compact ? '100%' : width < 1100 ? '45%' : '21%' }]}>
                    <Text accessibilityRole="header" style={styles.footerHeading}>NAVEGUE</Text>
                    <AnimatedPressable onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: !reduceMotion })} accessibilityRole="link" accessibilityLabel="Voltar ao início" style={styles.footerNavLink}><Text style={styles.footerLinkText}>Início</Text></AnimatedPressable>
                    {companies.map(company => <AnimatedPressable key={company.path} onPress={() => navigate(company.path)} accessibilityRole="link" accessibilityLabel={`Ir para ${company.title}`} style={styles.footerNavLink}><Text style={styles.footerLinkText}>{company.title}</Text></AnimatedPressable>)}
                  </View>
                  <FooterSection title="HORÁRIOS" icon="clock" compact={compact} width={compact ? '100%' : width < 1100 ? '45%' : '21%'}>
                    <Text style={styles.footerBusinessName}>Veículos</Text>
                    <Text style={styles.footerDetail}>Segunda a sexta · 8h às 18h</Text>
                    <Text style={styles.footerDetail}>Sábado · 8h às 12h</Text>
                    <Text style={[styles.footerBusinessName, { marginTop: 18 }]}>Supermercado</Text>
                    <Text style={styles.footerDetail}>6h30 às 21h</Text>
                  </FooterSection>
                  <FooterSection title="INSTAGRAM" icon="instagram" compact={compact} width={compact ? '100%' : width < 1100 ? '45%' : '21%'}>
                    {socialProfiles.map(profile => <AnimatedPressable key={profile.url} onPress={() => Linking.openURL(profile.url)} accessibilityRole="link" accessibilityLabel={`Instagram ${profile.title} ${profile.handle}`} style={styles.footerSocialLink}>
                      <Feather name="instagram" size={19} color={YELLOW} /><View style={styles.footerSocialCopy}><Text style={styles.footerLinkText}>{profile.title}</Text><Text style={styles.footerHandle}>{profile.handle}</Text></View>
                    </AnimatedPressable>)}
                  </FooterSection>
                  <FooterSection title="ENDEREÇO" icon="map-pin" compact={compact} width={compact ? '100%' : width < 1100 ? '45%' : '21%'}>
                    <Text style={styles.footerBusinessName}>Posto Lustosão</Text>
                    <Text style={styles.footerDetail}>BR-230 Transamazônica, km 02</Text>
                    <Text style={styles.footerDetail}>Marabá – PA · após o aeroporto</Text>
                    <Text style={styles.footerDetail}>KM2 · CEP 68503-430</Text>
                    <AnimatedPressable onPress={() => Linking.openURL(MAPS)} accessibilityRole="link" accessibilityLabel="Abrir endereço no Google Maps" style={styles.footerMapLink}><Feather name="map-pin" size={16} color={YELLOW} /><Text style={styles.footerMapText}>Como chegar</Text></AnimatedPressable>
                  </FooterSection>
                </View>
                <View style={styles.footerLegal}><Text style={styles.footerLegalText}>© {new Date().getFullYear()} Lustosão. Todos os direitos reservados.</Text><Text style={styles.footerLegalText}>Marabá, Pará</Text></View>
                <Text style={styles.footerCredit}>Nicolas Rodmann</Text>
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
  header: { flexShrink: 0, zIndex: 10, width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: BLACK },
  scrollProgressTrack: { position: 'absolute', top: 0, left: 0, right: 0, height: 3, backgroundColor: '#1D1D1D', overflow: 'hidden' },
  scrollProgressFill: { height: 3, backgroundColor: YELLOW },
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
  mobileOptionDescription: { fontFamily: 'Satoshi, Arial, sans-serif', color: BLACK, fontSize: 14, fontWeight: '500', lineHeight: 20, textAlign: 'center', marginTop: 8, minHeight: 40, paddingHorizontal: 2 },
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
  bottom: { width: '100%', marginTop: 'auto', paddingVertical: 36, alignItems: 'center', backgroundColor: BLACK },
  footerContent: { width: '100%', maxWidth: 1160 },
  bottomText: { fontFamily: 'Satoshi, Arial, sans-serif', color: '#CFCFCF', fontWeight: '700', fontSize: 10, letterSpacing: 1.4, textAlign: 'center' },
  footerLogos: { width: '100%', maxWidth: 760, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 18, marginBottom: 28 },
  footerBrandLogo: { width: 180, height: 58 },
  footerColumns: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 28, paddingTop: 28, borderTopWidth: 1, borderTopColor: '#292929' },
  footerColumnsCompact: { flexDirection: 'column', flexWrap: 'nowrap', gap: 8 },
  footerColumn: { minWidth: 0 },
  footerAccordion: { borderBottomWidth: 1, borderBottomColor: '#292929' },
  footerAccordionButton: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10 },
  footerAccordionTitle: { flex: 1, marginBottom: 0, fontSize: 14 },
  footerAccordionContent: { paddingTop: 6, paddingBottom: 20 },
  footerHeading: { fontFamily: 'Satoshi, Arial, sans-serif', color: YELLOW, fontSize: 12, fontWeight: '800', letterSpacing: 1.4, marginBottom: 12 },
  footerHeadingRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  footerNavLink: { minHeight: 44, justifyContent: 'center', alignItems: 'flex-start' },
  footerLinkText: { fontFamily: 'Satoshi, Arial, sans-serif', color: WHITE, fontSize: 14, fontWeight: '600', lineHeight: 21 },
  footerBusinessName: { fontFamily: 'Satoshi, Arial, sans-serif', color: WHITE, fontSize: 14, fontWeight: '700', lineHeight: 21, marginBottom: 5 },
  footerDetail: { fontFamily: 'Satoshi, Arial, sans-serif', color: '#BBBBBB', fontSize: 13, lineHeight: 22 },
  footerSocialLink: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 62, marginBottom: 8 },
  footerSocialCopy: { flex: 1, minWidth: 0 },
  footerHandle: { fontFamily: 'Satoshi, Arial, sans-serif', color: '#BBBBBB', fontSize: 12, lineHeight: 20 },
  footerMapLink: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, marginTop: 10 },
  footerMapText: { fontFamily: 'Satoshi, Arial, sans-serif', color: YELLOW, fontSize: 14, fontWeight: '700' },
  footerLegal: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginTop: 28, paddingTop: 22, borderTopWidth: 1, borderTopColor: '#292929' },
  footerCredit: { fontFamily: 'Satoshi, Arial, sans-serif', color: '#999999', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 24 },
  footerLegalText: { fontFamily: 'Satoshi, Arial, sans-serif', color: '#999999', fontSize: 12, lineHeight: 18 },
});
