import React from 'react';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { Image, Linking, Platform, ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';

const BLACK = '#0A0A0A';
const YELLOW = '#FFC107';
const WHITE = '#FFFFFF';
const WHATSAPP = 'https://wa.me/5594991320060?text=Ol%C3%A1!%20Gostaria%20de%20conhecer%20as%20solu%C3%A7%C3%B5es%20da%20Lustos%C3%A3o%20Empresas.';

function visit(path: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign(path);
  else Linking.openURL(path);
}

export function TransportadoraPage() {
  const { width } = useWindowDimensions();
  const compact = width < 760;

  return (
    <View style={styles.page}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator>
        <View style={[styles.header, { paddingHorizontal: compact ? 20 : 44 }]}>
          <AnimatedPressable onPress={() => visit('/')} style={styles.back} accessibilityRole="button" accessibilityLabel="Voltar para a página inicial">
            <Feather name="arrow-left" size={18} color={YELLOW} /><Text style={styles.backText}>Página inicial</Text>
          </AnimatedPressable>
          <Image source={{ uri: '/images/logo-lustosao-empresas.svg' }} resizeMode="contain" style={styles.logo} accessibilityLabel="Lustosão Empresas" />
          <AnimatedPressable onPress={() => Linking.openURL(WHATSAPP)} style={styles.contactTop} accessibilityRole="link"><Text style={styles.contactTopText}>Fale com a equipe</Text></AnimatedPressable>
        </View>
        <View style={[styles.hero, { paddingHorizontal: compact ? 20 : 44, paddingTop: compact ? 58 : 92 }]}>
          <Text style={styles.eyebrow}>LUSTOSÃO EMPRESAS · MARABÁ, PA</Text>
          <Text style={[styles.title, compact && styles.titleCompact]}>Transporte que{ '\n' }move negócios.</Text>
          <Text style={[styles.subtitle, compact && styles.subtitleCompact]}>Soluções logísticas com a confiança de quem está na estrada todos os dias.</Text>
          <AnimatedPressable onPress={() => Linking.openURL(WHATSAPP)} style={styles.cta} accessibilityRole="link"><Text style={styles.ctaText}>Solicitar atendimento</Text><Feather name="arrow-up-right" size={18} color={BLACK} /></AnimatedPressable>
        </View>
        <View style={[styles.fleetSection, { paddingHorizontal: compact ? 20 : 44 }]}>
          <View style={styles.fleetHeading}>
            <Text style={styles.fleetEyebrow}>LUSTOSÃO EMPRESAS</Text>
            <Text style={[styles.fleetTitle, compact && styles.fleetTitleCompact]}>Nossa frota em movimento.</Text>
          </View>
          <Image source={{ uri: '/images/frota-lustosao.jpg' }} resizeMode="contain" style={[styles.fleetImage, { height: compact ? Math.round((width - 40) / 3.75) : 360 }]} accessibilityLabel="Frota de caminhões da Lustosão Empresas ao entardecer" />
        </View>
        <View style={[styles.details, { paddingHorizontal: compact ? 20 : 44 }]}>
          <View style={styles.detailHeading}><Text style={styles.detailEyebrow}>TRANSPORTE DE CARGAS</Text><Text style={[styles.detailTitle, compact && styles.detailTitleCompact]}>Estrutura pronta para{ '\n' }seguir com você.</Text></View>
          <View style={[styles.detailGrid, compact && styles.detailGridCompact]}>
            <View style={styles.detailCard}><View style={styles.iconBox}><Feather name="truck" size={21} color={BLACK} /></View><Text style={styles.cardTitle}>Frota preparada</Text><Text style={styles.cardText}>Veículos e implementos para diferentes operações de transporte.</Text></View>
            <View style={styles.detailCard}><View style={styles.iconBox}><Feather name="map" size={21} color={BLACK} /></View><Text style={styles.cardTitle}>Atuação logística</Text><Text style={styles.cardText}>Atendimento para empresas que precisam de parceria confiável na estrada.</Text></View>
            <View style={styles.detailCard}><View style={styles.iconBox}><Feather name="message-circle" size={21} color={BLACK} /></View><Text style={styles.cardTitle}>Contato direto</Text><Text style={styles.cardText}>Converse com nossa equipe para apresentar sua demanda de transporte.</Text></View>
          </View>
        </View>
        <View style={styles.footer}><Image source={{ uri: '/images/logo-lustosao-empresas.svg' }} resizeMode="contain" style={styles.footerLogo} /><Text style={styles.footerText}>BR 230 Transamazônica, km 02 - KM2, Marabá - PA, 68503-430 · após o aeroporto</Text><AnimatedPressable onPress={() => visit('/')}><Text style={styles.footerLink}>Voltar para Lustosão</Text></AnimatedPressable><Text style={styles.footerCredit}>Nicolas Rodmann</Text></View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  footerCredit: { width: '100%', fontFamily: 'Satoshi, Arial, sans-serif', color: '#999999', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 24 },

  page: { flex: 1, minHeight: '100vh' as any, backgroundColor: BLACK },
  scroll: { flexGrow: 1 },
  header: { minHeight: 82, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 140 },
  backText: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 14, fontWeight: '600' },
  logo: { width: 190, height: 58 },
  contactTop: { minWidth: 140, alignItems: 'flex-end' },
  contactTopText: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 14, fontWeight: '700' },
  hero: { width: '100%', alignItems: 'center', paddingBottom: 76 },
  eyebrow: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 12, letterSpacing: 2.5 },
  title: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 66, lineHeight: 70, letterSpacing: -2, textAlign: 'center', marginTop: 18 },
  titleCompact: { fontSize: 42, lineHeight: 47, letterSpacing: -1.2 },
  subtitle: { color: 'rgba(255,255,255,0.72)', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 17, lineHeight: 27, textAlign: 'center', maxWidth: 620, marginTop: 14 },
  subtitleCompact: { fontSize: 15, lineHeight: 24, maxWidth: 420 },
  cta: { minHeight: 56, minWidth: 230, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: YELLOW, borderRadius: 13, marginTop: 28 },
  ctaText: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 15, fontWeight: '700' },
  fleetSection: { width: '100%', paddingTop: 38, paddingBottom: 24, backgroundColor: BLACK },
  fleetHeading: { maxWidth: 1200, width: '100%', alignSelf: 'center', marginBottom: 16 },
  fleetEyebrow: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 10, letterSpacing: 1.8 },
  fleetTitle: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 30, marginTop: 8 },
  fleetTitleCompact: { fontSize: 24, lineHeight: 30 },
  fleetImage: { width: '100%', maxWidth: 1200, alignSelf: 'center' },
  details: { width: '100%', paddingTop: 62, paddingBottom: 70, backgroundColor: '#F2F2F2' },
  detailHeading: { maxWidth: 1120, width: '100%', alignSelf: 'center' },
  detailEyebrow: { color: '#7A5B00', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 11, fontWeight: '800', letterSpacing: 1.8 },
  detailTitle: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 38, lineHeight: 44, marginTop: 12 },
  detailTitleCompact: { fontSize: 29, lineHeight: 34 },
  detailGrid: { maxWidth: 1120, width: '100%', alignSelf: 'center', flexDirection: 'row', gap: 14, marginTop: 30 },
  detailGridCompact: { flexDirection: 'column' },
  detailCard: { flex: 1, minHeight: 190, padding: 22, borderRadius: 18, backgroundColor: WHITE },
  iconBox: { width: 44, height: 44, borderRadius: 13, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  cardTitle: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 18, fontWeight: '700' },
  cardText: { color: '#555', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 14, lineHeight: 21, marginTop: 8 },
  footer: { minHeight: 190, alignItems: 'center', justifyContent: 'center', gap: 13, paddingHorizontal: 22, paddingVertical: 30 },
  footerLogo: { width: 190, height: 56 },
  footerText: { color: 'rgba(255,255,255,0.65)', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 12, textAlign: 'center', lineHeight: 18 },
  footerLink: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 13, fontWeight: '700', marginTop: 4 },
});

