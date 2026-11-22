import React, { useEffect } from 'react';
import { Image, Linking, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { GlassButton } from '../components/GlassButton';

const BLACK = '#0A0A0A';
const YELLOW = '#FFD200';
const WHITE = '#FFFFFF';
const MAPS_QUERY = 'Posto Lustosão, Rodovia Transamazônica, S/N, KM 02, Loteamento do Aeroporto, Marabá - PA, 68502-700';
const MAPS = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(MAPS_QUERY)}`;
const companies = [
  { title: 'Veículos', logo: '/images/logo-lustosao-veiculos-branca.png', path: '/veiculos', description: 'Carros selecionados e atendimento próximo para encontrar seu próximo veículo.', action: 'Ver carros disponíveis' },
  { title: 'Supermercado', logo: '/images/logo-mix-lustosao-vetor.svg', path: '/supermercado', description: 'Mercado, padaria, açougue, hortifruti e restaurante.', action: 'Acessar o supermercado' },
  { title: 'Transporte', logo: '/images/logo-lustosao-empresas-vetor.svg', path: '/transportadora', description: 'Transporte e soluções logísticas para empresas.', action: 'Acessar a transportadora' },
];

function visit(path: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign(path);
  else Linking.openURL(path);
}

// Animate visual properties only so the layout stays fixed throughout the reveal.
function HomeReveal({ children, delay = 0, rise = false, reduceMotion, style, pointerEvents }: {
  children: React.ReactNode;
  delay?: number;
  rise?: boolean;
  reduceMotion: boolean;
  style?: StyleProp<ViewStyle>;
  pointerEvents?: 'none' | 'auto';
}) {
  const progress = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (reduceMotion) {
      progress.value = 1;
      return;
    }
    progress.value = withDelay(delay, withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) }));
    return () => cancelAnimation(progress);
  }, [delay, progress, reduceMotion]);
  const revealStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: rise ? 12 * (1 - progress.value) : 0 }],
  }));
  return <Animated.View pointerEvents={pointerEvents} style={[style, revealStyle]}>{children}</Animated.View>;
}

export function BusinessHome() {
  const { width, height } = useWindowDimensions();
  const compact = width < 760;
  const reduceMotion = useReducedMotion();
  const sidePadding = compact ? 16 : 32;
  const portraitWidth = compact ? Math.min(width - 40, 320) : 420;
  const portraitHeight = portraitWidth * 4 / 3;
  const cardSize = Math.floor((width - sidePadding * 2 - 16) / 3);
  // Opaque cards cover the bottom of the original portrait at every viewport width.
  const overlap = Math.round(portraitHeight * 0.22);

  return (
    <View style={styles.page}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator>
        <View style={[styles.hero, { minHeight: height }]}>
          <HomeReveal reduceMotion={reduceMotion} style={[styles.header, { paddingHorizontal: sidePadding, minHeight: compact ? 64 : 84 }]}>
            <Image source={{ uri: '/images/logo-lustosao-empresas-vetor.svg' }} resizeMode="contain" style={[styles.logo, compact && styles.logoCompact]} accessibilityLabel="Lustosão" />
            {!compact && <View style={styles.headerLinks}>
              <AnimatedPressable onPress={() => visit('/veiculos')} accessibilityRole="link"><Text style={styles.headerLink}>Veículos</Text></AnimatedPressable>
              <AnimatedPressable onPress={() => visit('/supermercado')} accessibilityRole="link"><Text style={styles.headerLink}>Supermercado</Text></AnimatedPressable>
            </View>}
          </HomeReveal>
          <View style={[styles.content, { paddingHorizontal: sidePadding, paddingTop: compact ? 22 : 40 }]}>
            <View style={styles.intro}>
              <HomeReveal reduceMotion={reduceMotion} delay={80} rise style={styles.textReveal}><Text style={styles.eyebrow}>MIX LUSTOSÃO · MARABÁ</Text></HomeReveal>
              <HomeReveal reduceMotion={reduceMotion} delay={140} rise style={styles.textReveal}><Text accessibilityRole="header" style={[styles.title, { fontSize: compact ? 28 : Math.min(56, width * 0.055), lineHeight: compact ? 34 : Math.min(64, width * 0.063) }]}>O Lustosão.{ '\n' }Tudo mais perto de você.</Text></HomeReveal>
              <HomeReveal reduceMotion={reduceMotion} delay={220} rise style={styles.textReveal}><Text style={[styles.description, compact && styles.descriptionCompact]}>Escolha sua próxima experiência com o Lustosão: veículos, supermercado ou transporte para empresas.</Text></HomeReveal>
            </View>
            <HomeReveal reduceMotion={reduceMotion} delay={220} pointerEvents="none" style={styles.portrait}>
              <Image source={{ uri: '/images/lustosao-retrato-home.png' }} resizeMode="contain" accessibilityLabel="Representante da Lustosão Empresas em camisa polo preta, braços cruzados" style={{ width: portraitWidth, height: portraitHeight }} />
            </HomeReveal>
            <View style={[styles.options, { marginTop: -overlap, gap: compact ? 8 : 16 }]}>
              {companies.map((company, index) => compact ? (
                <HomeReveal key={company.path} reduceMotion={reduceMotion} delay={340 + index * 90} style={{ width: cardSize, height: cardSize }}>
                <AnimatedPressable onPress={() => visit(company.path)} accessibilityRole="link" accessibilityLabel={`Acessar ${company.title}`} style={[styles.mobileCard, { width: '100%', height: '100%' }]}>
                  <View style={styles.mobileLogoPanel}>
                    <Image source={{ uri: company.logo }} resizeMode="contain" style={styles.mobileLogo} accessibilityLabel={`Logo ${company.title}`} />
                  </View>
                  <Text style={[styles.mobileCardTitle, { fontSize: width < 360 ? 10 : 11 }]}>{company.title}</Text>
                </AnimatedPressable>
                </HomeReveal>
              ) : (
                <HomeReveal key={company.path} reduceMotion={reduceMotion} delay={340 + index * 90} style={styles.option}>
                  <View style={styles.optionLogo}>
                    <Image source={{ uri: company.logo }} resizeMode="contain" style={styles.companyLogo} accessibilityLabel={`Logo ${company.title}`} />
                  </View>
                  <Text accessibilityRole="header" style={styles.cardTitle}>{company.title}</Text>
                  <Text style={styles.optionDescription}>{company.description}</Text>
                  <GlassButton onPress={() => visit(company.path)} variant="primary" style={styles.action} accessibilityLabel={`Acessar ${company.title}`}>{company.action}</GlassButton>
                </HomeReveal>
              ))}
            </View>
            <HomeReveal reduceMotion={reduceMotion} delay={580} rise style={styles.locationReveal}>
            <AnimatedPressable onPress={() => Linking.openURL(MAPS)} style={[styles.locationCard, compact && styles.locationCardCompact]} accessibilityRole="link" accessibilityLabel="Como chegar. Abrir endereço no Maps">
              <View style={styles.locationIcon}><Feather name="map-pin" size={21} color={BLACK} /></View>
              <View style={styles.locationCopy}>
                <Text style={styles.locationEyebrow}>LOCALIZAÇÃO</Text>
                <Text style={styles.addressText}>BR 230 Transamazônica, km 02 - KM2, Marabá - PA, 68503-430 · após o aeroporto</Text>
              </View>
              {!compact && <Text style={styles.locationAction}>COMO CHEGAR</Text>}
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
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, minHeight: '100vh' as any, backgroundColor: YELLOW },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  hero: { width: '100%', overflow: 'hidden', backgroundColor: YELLOW },
  header: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: BLACK },
  logo: { width: 174, height: 62 },
  logoCompact: { width: 150, height: 48 },
  headerLinks: { position: 'absolute', right: 32, flexDirection: 'row', alignItems: 'center', gap: 24 },
  headerLink: { fontFamily: 'Satoshi, Arial, sans-serif', color: WHITE, fontWeight: '700', fontSize: 14 },
  content: { width: '100%', maxWidth: 1280, alignSelf: 'center', alignItems: 'center', paddingBottom: 36 },
  textReveal: { width: '100%', alignItems: 'center' },
  intro: { width: '100%', alignItems: 'center' },
  eyebrow: { fontFamily: 'Satoshi, Arial, sans-serif', color: BLACK, fontSize: 11, fontWeight: '800', letterSpacing: 2, textAlign: 'center', marginBottom: 10 },
  title: { fontFamily: 'Satoshi, Arial, sans-serif', color: BLACK, fontWeight: '700', maxWidth: 960, textAlign: 'center' },
  description: { fontFamily: 'Satoshi, Arial, sans-serif', color: BLACK, fontSize: 16, lineHeight: 24, maxWidth: 600, marginTop: 12, textAlign: 'center' },
  descriptionCompact: { fontSize: 14, lineHeight: 21, maxWidth: 360 },
  portrait: { width: '100%', alignItems: 'center', marginTop: 18 },
  options: { width: '100%', maxWidth: 1160, flexDirection: 'row', justifyContent: 'center', alignItems: 'stretch', zIndex: 2, backgroundColor: YELLOW },
  option: { flex: 1, minWidth: 0, padding: 20, borderRadius: 20, backgroundColor: WHITE, borderWidth: 1, borderColor: '#E6E6E6', alignItems: 'center' },
  optionLogo: { width: '100%', height: 100, borderRadius: 12, backgroundColor: BLACK, alignItems: 'center', justifyContent: 'center' },
  companyLogo: { width: '88%', maxWidth: 252, height: 84 },
  cardTitle: { fontFamily: 'Satoshi, Arial, sans-serif', color: BLACK, fontSize: 20, fontWeight: '800', textAlign: 'center', marginTop: 16 },
  optionDescription: { fontFamily: 'Satoshi, Arial, sans-serif', color: '#444444', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8, marginBottom: 18, flexGrow: 1 },
  action: { width: '100%', minHeight: 52 },
  mobileCard: { flexShrink: 0, borderRadius: 14, backgroundColor: WHITE, borderWidth: 1, borderColor: '#E6E6E6', padding: 6, alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden' },
  mobileLogoPanel: { width: '100%', flex: 1, borderRadius: 8, backgroundColor: BLACK, alignItems: 'center', justifyContent: 'center' },
  mobileLogo: { width: '92%', height: '88%' },
  mobileCardTitle: { fontFamily: 'Satoshi, Arial, sans-serif', color: BLACK, fontWeight: '800', textAlign: 'center', paddingTop: 7, paddingBottom: 2 },
  locationReveal: { width: '100%', maxWidth: 780 },
  locationCard: { width: '100%', maxWidth: 780, minHeight: 90, flexDirection: 'row', alignItems: 'center', gap: 15, marginTop: 26, paddingHorizontal: 18, paddingVertical: 16, borderRadius: 18, backgroundColor: BLACK },
  locationCardCompact: { marginTop: 20, gap: 12, paddingVertical: 12, paddingHorizontal: 12 },
  locationIcon: { width: 44, height: 44, flexShrink: 0, borderRadius: 14, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center' },
  locationCopy: { flex: 1, minWidth: 0, gap: 5 },
  locationEyebrow: { fontFamily: 'Satoshi, Arial, sans-serif', color: YELLOW, fontWeight: '800', fontSize: 10, letterSpacing: 1.5 },
  addressText: { fontFamily: 'Satoshi, Arial, sans-serif', color: WHITE, fontWeight: '500', fontSize: 12, lineHeight: 18 },
  locationAction: { fontFamily: 'Satoshi, Arial, sans-serif', color: WHITE, fontWeight: '800', fontSize: 10, letterSpacing: 0.8 },
  bottom: { width: '100%', marginTop: 'auto', paddingHorizontal: 16, paddingVertical: 24, alignItems: 'center', justifyContent: 'center', gap: 16, backgroundColor: BLACK },
  bottomText: { fontFamily: 'Satoshi, Arial, sans-serif', color: '#CFCFCF', fontWeight: '700', fontSize: 10, letterSpacing: 1.4 },
  footerLogos: { width: '100%', maxWidth: 760, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  footerBrandLogo: { width: 180, height: 58 },
});
