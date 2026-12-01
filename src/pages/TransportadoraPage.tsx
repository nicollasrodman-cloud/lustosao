import React from 'react';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { BackButton } from '../components/BackButton';
import { Image, Linking, Platform, ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';

const BLACK = '#0A0A0A';
const YELLOW = '#FFC107';
const WHITE = '#FFFFFF';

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
          <BackButton small={compact} onPress={() => visit('/')} accessibilityLabel="Voltar à página inicial" />
          <Image source={{ uri: '/images/logo-lustosao-empresas.svg' }} resizeMode="contain" style={[styles.logo, compact && { width: 152 }]} accessibilityLabel="Lustosão Empresas" />
        </View>
        <View style={[styles.hero, { paddingHorizontal: compact ? 20 : 44, paddingVertical: compact ? 36 : 54 }]}>
          <Text style={styles.eyebrow}>LUSTOSÃO EMPRESAS · MARABÁ, PA</Text>
          <Text style={[styles.title, compact && styles.titleCompact]}>Transporte que{ '\n' }move negócios.</Text>
          <Text style={[styles.subtitle, compact && styles.subtitleCompact]}>Soluções logísticas com a confiança de quem está na estrada todos os dias.</Text>
        </View>
        <Image
          source={{ uri: '/images/frota-lustosao.jpg' }}
          resizeMode="cover"
          style={[styles.fleetImage, { aspectRatio: compact ? 1.8 : 1800 / 599 }]}
          accessibilityLabel="Frota de caminhões da Lustosão Empresas ao entardecer"
        />
        <Text style={[styles.fleetCaption, { paddingHorizontal: compact ? 20 : 44 }]}>Nossa frota em movimento.</Text>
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
  logo: { width: 190, height: 58 },
  hero: { width: '100%', alignItems: 'center' },
  eyebrow: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 12, letterSpacing: 2.5 },
  title: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 66, lineHeight: 70, letterSpacing: -2, textAlign: 'center', marginTop: 18 },
  titleCompact: { fontSize: 42, lineHeight: 47, letterSpacing: -1.2 },
  subtitle: { color: 'rgba(255,255,255,0.72)', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 17, lineHeight: 27, textAlign: 'center', maxWidth: 620, marginTop: 14 },
  subtitleCompact: { fontSize: 15, lineHeight: 24, maxWidth: 420 },
  fleetImage: { width: '100%', maxWidth: 1800, alignSelf: 'center' },
  fleetCaption: { width: '100%', maxWidth: 1800, alignSelf: 'center', paddingVertical: 16, color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 16, fontWeight: '600' },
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

