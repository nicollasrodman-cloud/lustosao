import React, { useMemo, useRef, useState } from 'react';
import { Image, Linking, PanResponder, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';

const BLACK = '#0A0A0A';
const YELLOW = '#FFC107';
const WHITE = '#FFFFFF';
const WHATSAPP = 'https://wa.me/5594991320060?text=Ol%C3%A1!%20Gostaria%20de%20conhecer%20as%20solu%C3%A7%C3%B5es%20da%20Lustos%C3%A3o%20Empresas.';
const frames = [
  '/images/transportadora-caminhao-01.jpg',
  '/images/transportadora-caminhao-02.jpg',
  '/images/transportadora-caminhao-03.jpg',
  '/images/transportadora-caminhao-04.jpg',
];

function visit(path: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign(path);
  else Linking.openURL(path);
}

export function TransportadoraPage() {
  const { width } = useWindowDimensions();
  const compact = width < 760;
  const [frame, setFrame] = useState(0);
  const dragStartFrame = useRef(0);
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 4,
    onPanResponderGrant: () => { dragStartFrame.current = frame; },
    onPanResponderMove: (_, gesture) => {
      const steps = Math.round(gesture.dx / 78);
      setFrame((dragStartFrame.current - steps + frames.length * 10) % frames.length);
    },
    onPanResponderRelease: () => { dragStartFrame.current = frame; },
  }), [frame]);

  const rotate = (direction: number) => setFrame((current) => (current + direction + frames.length) % frames.length);

  return (
    <View style={styles.page}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator>
        <View style={[styles.header, { paddingHorizontal: compact ? 20 : 44 }]}>
          <Pressable onPress={() => visit('/')} style={styles.back} accessibilityRole="button" accessibilityLabel="Voltar para a página inicial">
            <Feather name="arrow-left" size={18} color={YELLOW} /><Text style={styles.backText}>Página inicial</Text>
          </Pressable>
          <Image source={{ uri: '/images/logo-lustosao-empresas.svg' }} resizeMode="contain" style={styles.logo} accessibilityLabel="Lustosão Empresas" />
          <Pressable onPress={() => Linking.openURL(WHATSAPP)} style={styles.contactTop} accessibilityRole="link">
            <Text style={styles.contactTopText}>Fale com a equipe</Text>
          </Pressable>
        </View>

        <View style={[styles.hero, { paddingHorizontal: compact ? 20 : 44, paddingTop: compact ? 42 : 70 }]}>
          <Text style={styles.eyebrow}>LUSTOSÃO EMPRESAS · MARABÁ, PA</Text>
          <Text style={[styles.title, compact && styles.titleCompact]}>Transporte que{ '\n' }move negócios.</Text>
          <Text style={[styles.subtitle, compact && styles.subtitleCompact]}>Soluções logísticas com a confiança de quem está na estrada todos os dias.</Text>
        </View>

        <View style={[styles.viewerSection, { paddingHorizontal: compact ? 16 : 44 }]}>
          <View style={styles.viewerHead}>
            <View><Text style={styles.viewerEyebrow}>NOSSA FROTA</Text><Text style={styles.viewerTitle}>Volvo FH 540 · Tanque</Text></View>
            <View style={styles.angleLabel}><Text style={styles.angleLabelText}>{['Frente e lateral', 'Lateral', 'Traseira e lateral', 'Frente e lateral'][frame]}</Text></View>
          </View>
          <View style={[styles.viewer, compact && styles.viewerCompact]} {...responder.panHandlers} accessibilityRole="image" accessibilityLabel="Visualização em vários ângulos do caminhão-tanque Volvo FH 540. Arraste para girar.">
            <Image source={{ uri: frames[frame] }} resizeMode="cover" style={styles.truckImage} />
            <View style={styles.viewerGradient} pointerEvents="none" />
            <Pressable onPress={() => rotate(-1)} style={[styles.rotateButton, styles.rotateLeft]} accessibilityRole="button" accessibilityLabel="Girar para a vista anterior"><Feather name="chevron-left" size={24} color={WHITE} /></Pressable>
            <Pressable onPress={() => rotate(1)} style={[styles.rotateButton, styles.rotateRight]} accessibilityRole="button" accessibilityLabel="Girar para a próxima vista"><Feather name="chevron-right" size={24} color={WHITE} /></Pressable>
            <View style={styles.dragHint} pointerEvents="none"><Feather name="move" size={15} color={YELLOW} /><Text style={styles.dragHintText}>Arraste para girar</Text></View>
          </View>
          <Text style={styles.viewerNote}>Visualização demonstrativa em quatro ângulos. As vistas foram reconstruídas a partir da foto enviada.</Text>
        </View>

        <View style={[styles.details, { paddingHorizontal: compact ? 20 : 44 }]}>
          <View style={styles.detailHeading}><Text style={styles.detailEyebrow}>TRANSPORTE DE CARGAS</Text><Text style={[styles.detailTitle, compact && styles.detailTitleCompact]}>Estrutura pronta para{ '\n' }seguir com você.</Text></View>
          <View style={[styles.detailGrid, compact && styles.detailGridCompact]}>
            <View style={styles.detailCard}><View style={styles.iconBox}><Feather name="truck" size={21} color={BLACK} /></View><Text style={styles.cardTitle}>Frota preparada</Text><Text style={styles.cardText}>Veículos e implementos para diferentes operações de transporte.</Text></View>
            <View style={styles.detailCard}><View style={styles.iconBox}><Feather name="map" size={21} color={BLACK} /></View><Text style={styles.cardTitle}>Atuação logística</Text><Text style={styles.cardText}>Atendimento para empresas que precisam de parceria confiável na estrada.</Text></View>
            <View style={styles.detailCard}><View style={styles.iconBox}><Feather name="message-circle" size={21} color={BLACK} /></View><Text style={styles.cardTitle}>Contato direto</Text><Text style={styles.cardText}>Converse com nossa equipe para apresentar sua demanda de transporte.</Text></View>
          </View>
          <Pressable onPress={() => Linking.openURL(WHATSAPP)} style={styles.cta} accessibilityRole="link"><Text style={styles.ctaText}>Solicitar atendimento</Text><Feather name="arrow-up-right" size={18} color={BLACK} /></Pressable>
        </View>

        <View style={styles.footer}><Image source={{ uri: '/images/logo-lustosao-empresas.svg' }} resizeMode="contain" style={styles.footerLogo} /><Text style={styles.footerText}>BR 230 Transamazônica, km 02 - KM2, Marabá - PA, 68503-430 · após o aeroporto</Text><Pressable onPress={() => visit('/')}><Text style={styles.footerLink}>Voltar para Lustosão</Text></Pressable></View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, minHeight: '100vh' as any, backgroundColor: BLACK },
  scroll: { flexGrow: 1 },
  header: { minHeight: 82, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 140 },
  backText: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 14, fontWeight: '600' },
  logo: { width: 190, height: 58 },
  contactTop: { minWidth: 140, alignItems: 'flex-end' },
  contactTopText: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 14, fontWeight: '700' },
  hero: { width: '100%', alignItems: 'center', paddingBottom: 42 },
  eyebrow: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 12, letterSpacing: 2.5 },
  title: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '800', fontSize: 66, lineHeight: 70, letterSpacing: -2, textAlign: 'center', marginTop: 18 },
  titleCompact: { fontSize: 42, lineHeight: 47, letterSpacing: -1.2 },
  subtitle: { color: 'rgba(255,255,255,0.72)', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 17, lineHeight: 27, textAlign: 'center', maxWidth: 620, marginTop: 14 },
  subtitleCompact: { fontSize: 15, lineHeight: 24, maxWidth: 420 },
  viewerSection: { width: '100%', paddingBottom: 70 },
  viewerHead: { maxWidth: 1120, width: '100%', alignSelf: 'center', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: 16 },
  viewerEyebrow: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 10, fontWeight: '800', letterSpacing: 1.7 },
  viewerTitle: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 22, fontWeight: '700', marginTop: 5 },
  angleLabel: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  angleLabelText: { color: 'rgba(255,255,255,0.7)', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 12, fontWeight: '600' },
  viewer: { maxWidth: 1120, width: '100%', height: 460, alignSelf: 'center', overflow: 'hidden', borderRadius: 22, backgroundColor: '#151515', position: 'relative', cursor: 'grab' as any, touchAction: 'pan-y' as any },
  viewerCompact: { height: 270, borderRadius: 16 },
  truckImage: { width: '100%', height: '100%' },
  viewerGradient: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.08)' },
  rotateButton: { position: 'absolute', top: '45%', width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.62)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  rotateLeft: { left: 14 },
  rotateRight: { right: 14 },
  dragHint: { position: 'absolute', bottom: 15, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(0,0,0,0.68)', borderRadius: 99, paddingHorizontal: 14, paddingVertical: 9 },
  dragHintText: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 12, fontWeight: '600' },
  viewerNote: { maxWidth: 1120, alignSelf: 'center', width: '100%', color: 'rgba(255,255,255,0.48)', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 12, lineHeight: 18, marginTop: 12 },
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
  cta: { maxWidth: 1120, width: '100%', minHeight: 58, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: YELLOW, borderRadius: 13, marginTop: 22 },
  ctaText: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 15, fontWeight: '700' },
  footer: { minHeight: 190, alignItems: 'center', justifyContent: 'center', gap: 13, paddingHorizontal: 22, paddingVertical: 30 },
  footerLogo: { width: 190, height: 56 },
  footerText: { color: 'rgba(255,255,255,0.65)', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 12, textAlign: 'center', lineHeight: 18 },
  footerLink: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 13, fontWeight: '700', marginTop: 4 },
});
