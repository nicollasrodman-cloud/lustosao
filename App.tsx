import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image, ImageBackground, Linking, Modal, Platform, Pressable, ScrollView, StatusBar,
  StyleSheet, Text, TextInput, useWindowDimensions, View,
} from 'react-native';
import { Feather, FontAwesome } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { GlassButton } from './src/components/GlassButton';
import { LazyImage } from './src/components/LazyImage';
import { VehicleCard } from './src/components/VehicleCard';
import { BENEFITS, BUSINESS, DELIVERY_IMAGES, HERO_IMAGES, METRICS, VEHICLES } from './src/data';

const BLACK = '#0A0A0A';
const YELLOW = '#FFC107';
const WHITE = '#FFFFFF';
const maxWidth = 1160;

type Vehicle = (typeof VEHICLES)[number];
const waLink = (message: string) => `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(message)}`;
const navItems = [
  { label: 'Início', id: 'inicio' }, { label: 'Estoque', id: 'estoque' }, { label: 'Entregas', id: 'entregas' },
  { label: 'Sobre', id: 'sobre' }, { label: 'Contato', id: 'contato' },
];

export default function App() {
  const { width, height } = useWindowDimensions();
  const compact = width < 760;
  const reduceMotion = useReducedMotion();
  const scrollRef = useRef<ScrollView>(null);
  const [positions, setPositions] = useState<Record<string, number>>({});
  const [activeSlide, setActiveSlide] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [headerSolid, setHeaderSolid] = useState(false);
  const [filterType, setFilterType] = useState('Todos');
  const [filterBrand, setFilterBrand] = useState('Todas');
  const [filterPrice, setFilterPrice] = useState('Qualquer preço');
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [testimonial, setTestimonial] = useState(0);
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [formSent, setFormSent] = useState(false);
  const menuProgress = useSharedValue(0);
  const heroZoom = useSharedValue(1);
  const heroImageMotion = useAnimatedStyle(() => ({ transform: [{ scale: heroZoom.value }] }));

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const doc = (globalThis as any).document;
    if (!doc || doc.querySelector('link[data-lustosao-font]')) return;
    const link = doc.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://api.fontshare.com/v2/css?f[]=satoshi@400,500,600,700,900&display=swap';
    link.setAttribute('data-lustosao-font', 'true');
    doc.head.appendChild(link);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setActiveSlide((current) => (current + 1) % HERO_IMAGES.length), 6200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    heroZoom.value = 1;
    heroZoom.value = withTiming(1.075, { duration: 6200 });
  }, [activeSlide, reduceMotion]);

  useEffect(() => { menuProgress.value = reduceMotion ? (menuOpen ? 1 : 0) : withSpring(menuOpen ? 1 : 0, { damping: 20, stiffness: 180 }); }, [menuOpen, reduceMotion]);
  useEffect(() => {
    if (reduceMotion) return;
    const timer = setInterval(() => setTestimonial((current) => (current + 1) % 3), 7200);
    return () => clearInterval(timer);
  }, [reduceMotion]);
  const menuStyle = useAnimatedStyle(() => ({ opacity: menuProgress.value, transform: [{ translateY: (1 - menuProgress.value) * -14 }] }));

  const filteredVehicles = useMemo(() => VEHICLES.filter((vehicle) => {
    const price = Number(vehicle.price.replace(/\D/g, ''));
    const typeMatches = filterType === 'Todos' || vehicle.type === filterType;
    const brandMatches = filterBrand === 'Todas' || vehicle.brand === filterBrand;
    const priceMatches = filterPrice === 'Qualquer preço' || (filterPrice === 'Até R$ 100 mil' && price <= 100000) || (filterPrice === 'R$ 100–150 mil' && price > 100000 && price <= 150000) || (filterPrice === 'Acima de R$ 150 mil' && price > 150000);
    return typeMatches && brandMatches && priceMatches;
  }), [filterType, filterBrand, filterPrice]);
  const setPosition = (id: string, y: number) => setPositions((old) => ({ ...old, [id]: y }));
  const goTo = (id: string) => {
    const y = positions[id] ?? 0;
    scrollRef.current?.scrollTo({ y: Math.max(0, y - 72), animated: true });
    setMenuOpen(false);
  };

  const openInterest = (vehicle: Vehicle) => Linking.openURL(waLink(`Olá! Tenho interesse no ${vehicle.brand} ${vehicle.model} ${vehicle.year}. Pode me passar mais informações?`));
  const submitForm = () => {
    if (!form.name.trim() || !form.phone.trim()) return;
    const message = `Olá, sou ${form.name}. Meu telefone é ${form.phone}. ${form.message || 'Gostaria de conversar sobre os veículos disponíveis.'}`;
    Linking.openURL(waLink(message));
    setFormSent(true);
  };

  return (
    <View style={styles.app}>
      <StatusBar barStyle="light-content" />
      <View style={[styles.header, headerSolid ? styles.headerSolid : null, Platform.OS === 'web' ? ({ backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' } as any) : null]}>
        <View style={[styles.headerInner, { maxWidth, paddingHorizontal: compact ? 18 : 28 }]}>
          <Pressable onPress={() => goTo('inicio')} accessibilityRole="link" accessibilityLabel="Lustosão Veículos, início" style={styles.brandLockup}>
            <View style={styles.logoFrame}><Image source={{ uri: '/images/logo-lustosao.png' }} resizeMode="contain" style={[styles.headerLogo, compact ? styles.headerLogoCompact : null]} accessibilityLabel="Logo Lustosão Veículos" /></View>
          </Pressable>
          {!compact ? (
            <View style={styles.navRow}>
              {navItems.map((item) => <Pressable key={item.id} onPress={() => goTo(item.id)} style={styles.navButton}><Text style={styles.navText}>{item.label}</Text></Pressable>)}
              <GlassButton compact onPress={() => Linking.openURL(waLink('Olá! Gostaria de falar com um vendedor da Lustosão Veículos.'))}>Falar no WhatsApp</GlassButton>
            </View>
          ) : (
            <View style={styles.mobileHeaderActions}>
              <Pressable onPress={() => Linking.openURL(waLink('Olá! Gostaria de falar com um vendedor da Lustosão Veículos.'))} accessibilityLabel="Falar no WhatsApp" accessibilityRole="button" style={styles.mobileWhats}><FontAwesome name="whatsapp" size={19} color={BLACK} /></Pressable>
              <Pressable onPress={() => setMenuOpen((open) => !open)} accessibilityLabel={menuOpen ? 'Fechar menu' : 'Abrir menu'} accessibilityRole="button" style={styles.hamburger}><Feather name={menuOpen ? 'x' : 'menu'} size={25} color={WHITE} /></Pressable>
            </View>
          )}
        </View>
        {compact && menuOpen && (
          <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(180)} exiting={reduceMotion ? undefined : FadeOut.duration(130)} style={[styles.mobilePanel, menuStyle]}>
            {navItems.map((item, index) => <Animated.View key={item.id} entering={reduceMotion ? undefined : FadeInDown.delay(index * 45).duration(260)}><Pressable onPress={() => goTo(item.id)} style={styles.mobileNavItem}><Text style={styles.mobileNavText}>{item.label}</Text><Feather name="arrow-up-right" size={16} color={YELLOW} /></Pressable></Animated.View>)}
            <GlassButton onPress={() => Linking.openURL(waLink('Olá! Gostaria de falar com um vendedor da Lustosão Veículos.'))} style={{ marginTop: 14 }}>Falar no WhatsApp</GlassButton>
          </Animated.View>
        )}
      </View>

      <ScrollView
        ref={scrollRef}
        scrollEventThrottle={16}
        onScroll={(event) => setHeaderSolid(event.nativeEvent.contentOffset.y > 36)}
        showsVerticalScrollIndicator={false}
      >
        <View onLayout={(e) => setPosition('inicio', e.nativeEvent.layout.y)}>
          <View style={[styles.hero, { minHeight: Math.max(height, 690) }]}>
            <Animated.Image key={activeSlide} entering={reduceMotion ? undefined : FadeIn.duration(1200)} exiting={reduceMotion ? undefined : FadeOut.duration(900)} source={{ uri: HERO_IMAGES[activeSlide] }} style={[StyleSheet.absoluteFillObject, heroImageMotion]} resizeMode="cover" accessibilityLabel="Veículo em destaque" />
            <View style={styles.heroOverlay} />
            <View style={[styles.heroContent, { maxWidth, paddingHorizontal: compact ? 22 : 34, paddingTop: compact ? 132 : 148 }]}>
              <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(180).springify()} style={styles.heroEyebrow}><View style={styles.eyebrowDash} /><Text style={styles.heroEyebrowText}>LUSTOSÃO VEÍCULOS · MARABÁ, PA</Text></Animated.View>
              <Animated.Text entering={reduceMotion ? undefined : FadeInDown.delay(280).springify()} style={[styles.heroTitle, { fontSize: compact ? 46 : 70, lineHeight: compact ? 54 : 78, maxWidth: compact ? 600 : 800 }]}>
                Seu próximo <Text style={styles.yellowText}>carro</Text>{'\n'}começa aqui.
              </Animated.Text>
              <Animated.Text entering={reduceMotion ? undefined : FadeInDown.delay(400).springify()} style={[styles.heroLead, { fontSize: compact ? 15 : 18, maxWidth: 540 }]}>
                Confiança, procedência e condições facilitadas para você dirigir a próxima conquista.
              </Animated.Text>
              <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(520).springify()} style={[styles.heroActions, { flexDirection: compact ? 'column' : 'row', alignItems: compact ? 'stretch' : 'center', width: compact ? '100%' : undefined }]}>
                <GlassButton onPress={() => goTo('estoque')} style={compact ? { width: '100%' } : null}>Ver estoque <Text style={styles.buttonArrow}>↗</Text></GlassButton>
                <GlassButton variant="secondary" onPress={() => Linking.openURL(waLink('Olá! Gostaria de falar com um vendedor da Lustosão Veículos.'))} style={compact ? { width: '100%' } : null}>Falar com um vendedor</GlassButton>
              </Animated.View>
              <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(680).springify()} style={[styles.metricsRow, { flexDirection: compact ? 'column' : 'row', alignItems: compact ? 'flex-start' : 'center' }]}>
                {METRICS.map((metric, index) => <View key={metric.label} style={[styles.metric, !compact && index > 0 ? styles.metricBorder : null]}><Text style={styles.metricValue}>{metric.value}</Text><Text style={styles.metricLabel}>{metric.label}</Text></View>)}
              </Animated.View>
              <View style={styles.heroBottom}>
                <View style={styles.slideDots}>{HERO_IMAGES.map((_, index) => <Pressable key={index} onPress={() => setActiveSlide(index)} accessibilityLabel={`Mostrar imagem ${index + 1}`} style={[styles.dot, activeSlide === index ? styles.dotActive : null]} />)}</View>
                {!compact && <Pressable onPress={() => goTo('estoque')} style={styles.scrollHint}><Text style={styles.scrollHintText}>ROLE PARA DESCOBRIR</Text><View style={styles.scrollLine} /></Pressable>}
              </View>
            </View>
          </View>
        </View>

        <View onLayout={(e) => setPosition('estoque', e.nativeEvent.layout.y)} style={[styles.section, styles.lightSection]}>
          <View style={[styles.container, { paddingHorizontal: compact ? 20 : 30 }]}>
            <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(500)} style={styles.sectionHeader}>
              <View><Text style={styles.kicker}>ESCOLHA O SEU PRÓXIMO</Text><Text style={[styles.sectionTitle, { fontSize: compact ? 40 : 56, lineHeight: compact ? 48 : 64 }]}>Estoque em <Text style={styles.yellowText}>destaque</Text></Text></View>
              <Text style={[styles.sectionIntro, { maxWidth: compact ? 360 : 370 }]}>Opções para diferentes estilos de vida e caminhos. Fale com a equipe para confirmar disponibilidade.</Text>
            </Animated.View>
            <View style={styles.filtersRow}>
              {['Todos', 'Hatch', 'Sedã', 'SUV'].map((filter) => <Pressable key={filter} onPress={() => setFilterType(filter)} style={[styles.filterChip, filterType === filter ? styles.filterActive : null]}><Text style={[styles.filterText, filterType === filter ? styles.filterTextActive : null]}>{filter}</Text></Pressable>)}
              <Text style={styles.sampleNote}>Anúncios de exemplo editáveis</Text>
            </View>
            <View style={[styles.filtersRow, { marginTop: -9 }]}>
              {['Todas', 'Chevrolet', 'Toyota', 'Jeep'].map((brand) => <Pressable key={brand} onPress={() => setFilterBrand(brand)} style={[styles.filterChip, filterBrand === brand ? styles.filterActive : null]}><Text style={[styles.filterText, filterBrand === brand ? styles.filterTextActive : null]}>{brand}</Text></Pressable>)}
              <View style={{ width: 12 }} />
              {['Qualquer preço', 'Até R$ 100 mil', 'R$ 100–150 mil', 'Acima de R$ 150 mil'].map((price) => <Pressable key={price} onPress={() => setFilterPrice(price)} style={[styles.filterChip, filterPrice === price ? styles.filterActive : null]}><Text style={[styles.filterText, filterPrice === price ? styles.filterTextActive : null]}>{price}</Text></Pressable>)}
            </View>
            <View style={[styles.vehicleGrid, { flexDirection: compact ? 'column' : 'row' }]}>
              {filteredVehicles.map((vehicle, index) => <Animated.View key={vehicle.id} entering={reduceMotion ? undefined : FadeInDown.delay(index * 100).duration(450)} style={{ flex: 1, minWidth: compact ? '100%' : 265 }}><VehicleCard vehicle={vehicle} onInterest={openInterest} /></Animated.View>)}
            </View>
            <Text style={styles.stockDisclaimer}>Imagens e valores ilustrativos. Consulte o estoque atualizado e as condições com um vendedor.</Text>
          </View>
        </View>

        <View onLayout={(e) => setPosition('entregas', e.nativeEvent.layout.y)} style={[styles.section, styles.darkSection]}>
          <View style={[styles.container, { paddingHorizontal: compact ? 20 : 30 }]}>
            <View style={styles.sectionHeader}>
              <View><Text style={styles.kicker}>UM NOVO CAMINHO COMEÇA</Text><Text style={[styles.sectionTitle, styles.whiteTitle, { fontSize: compact ? 40 : 56 }]}>Entregas que <Text style={styles.yellowText}>marcam</Text></Text></View>
              <Text style={[styles.sectionIntro, styles.darkIntro, { maxWidth: 350 }]}>A melhor parte da venda é ver a alegria de quem sai dirigindo.</Text>
            </View>
            <View style={[styles.galleryGrid, { flexDirection: compact ? 'column' : 'row' }]}>
              {DELIVERY_IMAGES.map((item, index) => <Pressable key={item.uri} onPress={() => setLightbox(index)} accessibilityLabel="Ampliar imagem" style={[styles.galleryTile, { height: compact ? 260 : 340, flex: compact ? undefined : 1 }]}>
                <LazyImage source={{ uri: item.uri }} style={styles.galleryImage} resizeMode="cover" accessibilityLabel={item.alt} />
                <View style={styles.galleryShade} /><View style={styles.galleryCaption}><Text style={styles.galleryCaptionMain}>Mais um sonho realizado</Text><Text style={styles.galleryCaptionSub}>LUSTOSÃO VEÍCULOS</Text></View><View style={styles.galleryExpand}><Feather name="maximize-2" size={17} color={WHITE} /></View>
              </Pressable>)}
            </View>
            <Text style={styles.photoNotice}>Entrega registrada na Lustosão Veículos — mais um sonho realizado.</Text>
          </View>
        </View>

        <View style={[styles.section, styles.lightSection]}>
          <View style={[styles.container, { paddingHorizontal: compact ? 20 : 30 }]}>
            <Text style={styles.kicker}>SEU PRÓXIMO CARRO, COM TRANQUILIDADE</Text>
            <Text style={[styles.sectionTitle, { fontSize: compact ? 39 : 54, lineHeight: compact ? 47 : 62, marginBottom: 28 }]}>Por que escolher a <Text style={styles.yellowText}>Lustosão?</Text></Text>
            <View style={[styles.benefitGrid, { flexDirection: compact ? 'column' : 'row' }]}>
              {BENEFITS.map((benefit, index) => <Animated.View key={benefit.title} entering={reduceMotion ? undefined : FadeInDown.delay(index * 85)} style={[styles.benefitCard, { minWidth: compact ? '100%' : 210 }]}>
                <View style={styles.benefitIcon}><Feather name={benefit.icon as any} size={21} color={BLACK} /></View>
                <Text style={styles.benefitTitle}>{benefit.title}</Text><Text style={styles.benefitBody}>{benefit.body}</Text>
              </Animated.View>)}
            </View>
          </View>
        </View>

        <View onLayout={(e) => setPosition('sobre', e.nativeEvent.layout.y)} style={[styles.section, styles.darkSection]}>
          <View style={[styles.container, styles.aboutLayout, { paddingHorizontal: compact ? 20 : 30, flexDirection: compact ? 'column' : 'row' }]}>
            <View style={[styles.aboutImageWrap, { height: compact ? 310 : 480, width: compact ? '100%' : '48%' }]}>
              <LazyImage source={{ uri: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=85' }} style={styles.aboutImage} resizeMode="cover" accessibilityLabel="Automóvel em destaque; substituir pela fachada real da loja" />
              <View style={styles.aboutImageTag}><Text style={styles.aboutImageTagText}>LUSTOSÃO VEÍCULOS</Text></View>
            </View>
            <View style={styles.aboutTextCol}>
              <Text style={styles.kicker}>SOBRE A LOJA</Text>
              <Text style={[styles.sectionTitle, styles.whiteTitle, { fontSize: compact ? 42 : 58, lineHeight: compact ? 50 : 66 }]}>Mais do que carros.<Text style={styles.yellowText}> Novos começos.</Text></Text>
              <Text style={[styles.sectionIntro, styles.darkIntro, { maxWidth: 520, marginTop: 18 }]}>A Lustosão Veículos ajuda você a encontrar um carro que combina com a sua rotina e com os seus planos. Atendimento próximo, opções selecionadas e clareza do primeiro contato até a entrega.</Text>
              <View style={styles.aboutPoints}><View style={styles.aboutPoint}><Feather name="check-circle" size={17} color={YELLOW} /><Text style={styles.aboutPointText}>Atendimento transparente</Text></View><View style={styles.aboutPoint}><Feather name="check-circle" size={17} color={YELLOW} /><Text style={styles.aboutPointText}>Avaliação do seu veículo</Text></View><View style={styles.aboutPoint}><Feather name="check-circle" size={17} color={YELLOW} /><Text style={styles.aboutPointText}>Opções de financiamento</Text></View></View>
              <GlassButton variant="secondary" onPress={() => goTo('contato')} style={{ alignSelf: 'flex-start', marginTop: 26 }}>Conheça a loja <Text style={styles.buttonArrow}>↗</Text></GlassButton>
            </View>
          </View>
        </View>

        <View style={[styles.section, styles.testimonialSection]}>
          <View style={[styles.container, { paddingHorizontal: compact ? 20 : 30, alignItems: 'center' }]}>
            <Text style={[styles.kicker, { textAlign: 'center' }]}>A SUA PRÓXIMA HISTÓRIA</Text>
            <Text style={[styles.sectionTitle, { fontSize: compact ? 40 : 54, lineHeight: compact ? 48 : 62, textAlign: 'center' }]}>Histórias de quem <Text style={styles.yellowText}>confia</Text></Text>
            <View style={styles.testimonialCard}>
              <Text style={styles.quoteMark}>“</Text>
              <Text style={[styles.testimonialQuote, { fontSize: compact ? 21 : 27 }]}>{['Em breve, relatos reais de clientes que encontraram seu próximo carro na Lustosão.', 'Cada entrega começa com uma conversa. A próxima pode ser a sua.', 'Quer compartilhar sua experiência? Fale com a nossa equipe.'][testimonial]}</Text>
              <View style={styles.stars}><Feather name="star" size={15} color={YELLOW} /><Feather name="star" size={15} color={YELLOW} /><Feather name="star" size={15} color={YELLOW} /><Feather name="star" size={15} color={YELLOW} /><Feather name="star" size={15} color={YELLOW} /></View>
              <Text style={styles.testimonialNote}>Espaço reservado para avaliações reais de clientes.</Text>
              <View style={styles.testimonialControls}><Pressable onPress={() => setTestimonial((testimonial + 2) % 3)} style={styles.testimonialArrow} accessibilityLabel="Depoimento anterior"><Feather name="arrow-left" size={18} color={BLACK} /></Pressable><Text style={styles.testimonialCount}>0{testimonial + 1} / 03</Text><Pressable onPress={() => setTestimonial((testimonial + 1) % 3)} style={styles.testimonialArrow} accessibilityLabel="Próximo depoimento"><Feather name="arrow-right" size={18} color={BLACK} /></Pressable></View>
            </View>
          </View>
        </View>

        <View onLayout={(e) => setPosition('contato', e.nativeEvent.layout.y)} style={[styles.section, styles.lightSection]}>
          <View style={[styles.container, { paddingHorizontal: compact ? 20 : 30 }]}>
            <View style={styles.sectionHeader}>
              <View><Text style={styles.kicker}>FALE COM A LUSTOSÃO</Text><Text style={[styles.sectionTitle, { fontSize: compact ? 41 : 56, lineHeight: compact ? 50 : 64 }]}>Vamos conversar?</Text></View>
              <Text style={[styles.sectionIntro, { maxWidth: 350 }]}>Tire dúvidas sobre estoque, financiamento ou avaliação do seu usado.</Text>
            </View>
            <View style={[styles.contactGrid, { flexDirection: compact ? 'column' : 'row' }]}>
              <View style={[styles.contactCard, { flex: 1 }]}>
                <Text style={styles.contactHeading}>Deixe seu contato</Text><Text style={styles.contactSub}>A mensagem será aberta no WhatsApp da loja.</Text>
                <Text style={styles.inputLabel}>Seu nome</Text><TextInput accessibilityLabel="Seu nome" placeholder="Como podemos chamar você?" placeholderTextColor="#858585" value={form.name} onChangeText={(name) => setForm({ ...form, name })} style={styles.input} />
                <Text style={styles.inputLabel}>Telefone</Text><TextInput accessibilityLabel="Seu telefone" placeholder="(00) 00000-0000" placeholderTextColor="#858585" keyboardType="phone-pad" value={form.phone} onChangeText={(phone) => setForm({ ...form, phone })} style={styles.input} />
                <Text style={styles.inputLabel}>O que você procura?</Text><TextInput accessibilityLabel="Mensagem" placeholder="Conte para a equipe..." placeholderTextColor="#858585" value={form.message} onChangeText={(message) => setForm({ ...form, message })} multiline style={[styles.input, styles.textArea]} />
                <GlassButton onPress={submitForm} style={{ width: '100%' }}>{formSent ? 'Abrir conversa no WhatsApp' : 'Enviar pelo WhatsApp'} <Text style={styles.buttonArrow}>↗</Text></GlassButton>
              </View>
              <View style={[styles.contactInfo, { flex: 1 }]}>
                <Pressable onPress={() => Linking.openURL(waLink('Olá! Gostaria de saber mais sobre os veículos da Lustosão.'))} style={styles.infoLine}><View style={styles.infoIcon}><FontAwesome name="whatsapp" size={20} color={BLACK} /></View><View><Text style={styles.infoLabel}>WHATSAPP</Text><Text style={styles.infoValue}>{BUSINESS.phoneLabel}</Text></View><Feather name="arrow-up-right" size={18} color={BLACK} /></Pressable>
                <View style={styles.infoDivider} />
                <View style={styles.infoLine}><View style={styles.infoIcon}><Feather name="map-pin" size={20} color={BLACK} /></View><View style={{ flex: 1 }}><Text style={styles.infoLabel}>ONDE ESTAMOS</Text><Text style={styles.infoValue}>{BUSINESS.address}</Text><Text style={styles.infoSmall}>BR-230 · Jardim Vitória</Text></View></View>
                <Pressable onPress={() => Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(BUSINESS.mapQuery)}`)} style={styles.mapCard} accessibilityRole="link"><View style={styles.mapPattern} /><View style={styles.mapPin}><Feather name="map-pin" size={22} color={BLACK} /></View><View style={styles.mapPill}><Text style={styles.mapPillText}>ABRIR NO MAPA</Text><Feather name="arrow-up-right" size={14} color={BLACK} /></View></Pressable>
                <View style={styles.infoDivider} />
                <View style={styles.infoLine}><View style={styles.infoIcon}><Feather name="clock" size={20} color={BLACK} /></View><View><Text style={styles.infoLabel}>HORÁRIO DE ATENDIMENTO</Text>{BUSINESS.hours.map((hour) => <Text key={hour} style={styles.infoValue}>{hour}</Text>)}</View></View>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <View style={[styles.container, { paddingHorizontal: compact ? 20 : 30 }]}>
            <View style={[styles.footerTop, { flexDirection: compact ? 'column' : 'row' }]}>
              <View style={styles.footerBrand}><View style={styles.footerLogoRow}><View style={[styles.logoFrame, styles.footerLogoFrame]}><Image source={{ uri: '/images/logo-lustosao.png' }} resizeMode="contain" style={styles.footerLogo} accessibilityLabel="Logo Lustosão Veículos" /></View></View><Text style={styles.footerTag}>Seu próximo carro começa aqui.</Text></View>
              <View style={styles.footerLinks}><Text style={styles.footerHeading}>NAVEGUE</Text>{navItems.map((item) => <Pressable key={item.id} onPress={() => goTo(item.id)}><Text style={styles.footerLink}>{item.label}</Text></Pressable>)}</View>
              <View style={styles.footerLinks}><Text style={styles.footerHeading}>FALE COM A GENTE</Text><Pressable onPress={() => Linking.openURL(waLink('Olá!'))}><Text style={styles.footerLink}>{BUSINESS.phoneLabel}</Text></Pressable><Text style={styles.footerLink}>{BUSINESS.address}</Text><View style={styles.socials}><Pressable onPress={() => Linking.openURL(BUSINESS.instagram)} accessibilityLabel="Instagram Lustosão Veículos" style={styles.socialButton}><Feather name="instagram" size={17} color={YELLOW} /></Pressable><Pressable onPress={() => Linking.openURL(waLink('Olá!'))} accessibilityLabel="WhatsApp Lustosão Veículos" style={styles.socialButton}><FontAwesome name="whatsapp" size={17} color={YELLOW} /></Pressable></View></View>
            </View>
            <View style={styles.footerRule} /><View style={[styles.footerBottom, { flexDirection: compact ? 'column' : 'row' }]}><Text style={styles.copyright}>© Lustosão Veículos · Todos os direitos reservados</Text><Text style={styles.footerCity}>MARABÁ · PARÁ</Text></View>
          </View>
        </View>
      </ScrollView>

      <Pressable onPress={() => Linking.openURL(waLink('Olá! Gostaria de falar com um vendedor da Lustosão Veículos.'))} accessibilityRole="button" accessibilityLabel="Falar pelo WhatsApp" style={[styles.floatingWhats, { right: compact ? 16 : 26, bottom: compact ? 16 : 26 }]}>
        <FontAwesome name="whatsapp" size={25} color={BLACK} />
      </Pressable>

      <Modal visible={lightbox !== null} transparent animationType="fade" onRequestClose={() => setLightbox(null)}>
        <Pressable style={styles.lightbox} onPress={() => setLightbox(null)} accessibilityLabel="Fechar galeria">
          {lightbox !== null && <LazyImage source={{ uri: DELIVERY_IMAGES[lightbox].uri }} style={[styles.lightboxImage, { height: Math.min(height * 0.78, 760), width: Math.min(width * 0.92, 1100) }]} resizeMode="contain" accessibilityLabel={DELIVERY_IMAGES[lightbox].alt} />}
          <Pressable style={styles.lightboxClose} onPress={() => setLightbox(null)} accessibilityLabel="Fechar"><Feather name="x" size={24} color={WHITE} /></Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: BLACK },
  header: { position: 'absolute', left: 0, right: 0, top: 0, zIndex: 20, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(10,10,10,0.18)' },
  headerSolid: { backgroundColor: 'rgba(10,10,10,0.92)' },
  headerInner: { height: 88, width: '100%', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandLockup: { flexDirection: 'row', alignItems: 'center' },
  logoFrame: { width: 184, height: 62, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 10, backgroundColor: WHITE, alignItems: 'center', justifyContent: 'center' },
  headerLogo: { width: 166, height: 52 },
  headerLogoCompact: { width: 136, height: 44 },
  footerLogoFrame: { width: 174, height: 58 },
  footerLogo: { width: 156, height: 48 },
  navRow: { flexDirection: 'row', alignItems: 'center', gap: 22 },
  navButton: { paddingVertical: 12 },
  navText: { color: 'rgba(255,255,255,0.82)', fontFamily: 'Satoshi', fontWeight: '500', fontSize: 13 },
  mobileHeaderActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mobileWhats: { height: 39, width: 39, borderRadius: 20, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center' },
  hamburger: { height: 40, width: 40, alignItems: 'center', justifyContent: 'center' },
  mobilePanel: { paddingHorizontal: 22, paddingBottom: 22, paddingTop: 8, backgroundColor: 'rgba(10,10,10,0.98)', borderBottomWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  mobileNavItem: { minHeight: 54, borderBottomWidth: 1, borderColor: 'rgba(255,255,255,0.11)', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mobileNavText: { color: WHITE, fontFamily: 'Satoshi', fontWeight: '600', fontSize: 16 },
  hero: { width: '100%', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#111111' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.44)' },
  heroContent: { width: '100%', alignSelf: 'center', flex: 1, justifyContent: 'center', paddingBottom: 42 },
  heroEyebrow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  eyebrowDash: { width: 30, height: 2, backgroundColor: YELLOW },
  heroEyebrowText: { color: YELLOW, fontFamily: 'Satoshi', fontWeight: '700', fontSize: 11, letterSpacing: 2 },
  heroTitle: { color: WHITE, fontFamily: 'Satoshi', fontWeight: '900', fontStyle: 'italic', letterSpacing: -0.6 },
  yellowText: { color: YELLOW },
  heroLead: { color: 'rgba(255,255,255,0.84)', fontFamily: 'Satoshi', fontWeight: '400', lineHeight: 26, marginTop: 16 },
  heroActions: { gap: 13, marginTop: 24 },
  buttonArrow: { color: BLACK, fontWeight: '900' },
  metricsRow: { gap: 0, marginTop: 34 },
  metric: { paddingVertical: 2, paddingRight: 28, marginRight: 28, marginBottom: 9 },
  metricBorder: { borderLeftWidth: 1, borderColor: 'rgba(255,255,255,0.25)', paddingLeft: 28 },
  metricValue: { color: WHITE, fontFamily: 'Satoshi', fontWeight: '900', fontStyle: 'italic', fontSize: 27, lineHeight: 28 },
  metricLabel: { color: 'rgba(255,255,255,0.7)', fontFamily: 'Satoshi', fontWeight: '400', fontSize: 11, marginTop: 2 },
  heroBottom: { position: 'absolute', bottom: 30, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  slideDots: { flexDirection: 'row', gap: 8 },
  dot: { height: 4, width: 24, backgroundColor: 'rgba(255,255,255,0.4)', borderRadius: 99 },
  dotActive: { width: 42, backgroundColor: YELLOW },
  scrollHint: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  scrollHintText: { color: 'rgba(255,255,255,0.72)', fontFamily: 'Satoshi', fontWeight: '700', fontSize: 9, letterSpacing: 1.6 },
  scrollLine: { width: 35, height: 1, backgroundColor: YELLOW },
  section: { paddingVertical: 84 },
  lightSection: { backgroundColor: '#F7F7F5' },
  darkSection: { backgroundColor: BLACK },
  container: { width: '100%', maxWidth, alignSelf: 'center' },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 26, marginBottom: 28, flexWrap: 'wrap' },
  kicker: { fontFamily: 'Satoshi', fontWeight: '700', color: '#9A7400', fontSize: 10, letterSpacing: 1.8, marginBottom: 9 },
  sectionTitle: { color: BLACK, fontFamily: 'Satoshi', fontWeight: '900', fontStyle: 'italic', letterSpacing: -0.3 },
  whiteTitle: { color: WHITE },
  sectionIntro: { color: '#626262', fontFamily: 'Satoshi', fontWeight: '400', fontSize: 14, lineHeight: 23 },
  darkIntro: { color: 'rgba(255,255,255,0.67)' },
  filtersRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  filterChip: { borderRadius: 999, borderWidth: 1, borderColor: '#D4D4D4', paddingHorizontal: 15, paddingVertical: 9, backgroundColor: 'transparent' },
  filterActive: { backgroundColor: BLACK, borderColor: BLACK },
  filterText: { color: '#565656', fontFamily: 'Satoshi', fontWeight: '600', fontSize: 12 },
  filterTextActive: { color: WHITE },
  sampleNote: { color: '#7A7A7A', fontFamily: 'Satoshi', fontWeight: '400', fontSize: 11, marginLeft: 'auto' },
  vehicleGrid: { gap: 18, alignItems: 'stretch', flexWrap: 'wrap' },
  stockDisclaimer: { color: '#7B7B7B', fontFamily: 'Satoshi', fontWeight: '400', fontSize: 11, marginTop: 16 },
  galleryGrid: { gap: 16 },
  galleryTile: { borderRadius: 22, overflow: 'hidden', backgroundColor: '#242424', position: 'relative' },
  galleryImage: { width: '100%', height: '100%' },
  galleryShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.28)' },
  galleryCaption: { position: 'absolute', left: 18, bottom: 18 },
  galleryCaptionMain: { color: WHITE, fontFamily: 'Satoshi', fontWeight: '900', fontStyle: 'italic', fontSize: 24 },
  galleryCaptionSub: { color: YELLOW, fontFamily: 'Satoshi', fontWeight: '700', fontSize: 9, letterSpacing: 1.8, marginTop: 4 },
  galleryExpand: { position: 'absolute', top: 15, right: 15, height: 38, width: 38, borderRadius: 19, backgroundColor: 'rgba(10,10,10,0.5)', alignItems: 'center', justifyContent: 'center' },
  photoNotice: { color: 'rgba(255,255,255,0.4)', fontFamily: 'Satoshi', fontWeight: '400', fontSize: 10, marginTop: 14 },
  benefitGrid: { gap: 12, flexWrap: 'wrap' },
  benefitCard: { flex: 1, minHeight: 215, backgroundColor: WHITE, padding: 22, borderRadius: 20, borderWidth: 1, borderColor: '#ECECEC' },
  benefitIcon: { height: 44, width: 44, borderRadius: 15, backgroundColor: YELLOW, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  benefitTitle: { fontFamily: 'Satoshi', fontWeight: '700', fontSize: 15, color: BLACK, marginBottom: 9 },
  benefitBody: { fontFamily: 'Satoshi', fontWeight: '400', fontSize: 13, lineHeight: 21, color: '#666666' },
  aboutLayout: { flexDirection: 'row', alignItems: 'center', gap: 56 },
  aboutImageWrap: { borderRadius: 26, overflow: 'hidden', backgroundColor: '#252525', position: 'relative' },
  aboutImage: { width: '100%', height: '100%' },
  aboutImageTag: { position: 'absolute', left: 16, bottom: 16, borderRadius: 12, backgroundColor: YELLOW, paddingHorizontal: 14, paddingVertical: 9 },
  aboutImageTagText: { color: BLACK, fontFamily: 'Satoshi', fontWeight: '700', fontSize: 9, letterSpacing: 1.4 },
  aboutTextCol: { flex: 1, paddingVertical: 20 },
  aboutPoints: { gap: 13, marginTop: 24 },
  aboutPoint: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  aboutPointText: { color: 'rgba(255,255,255,0.86)', fontFamily: 'Satoshi', fontWeight: '500', fontSize: 13 },
  testimonialSection: { backgroundColor: '#ECEBE7', paddingVertical: 84 },
  testimonialCard: { width: '100%', maxWidth: 730, padding: 30, marginTop: 26, borderRadius: 24, backgroundColor: WHITE, alignItems: 'center', borderWidth: 1, borderColor: '#E5E3DD' },
  quoteMark: { color: YELLOW, fontFamily: 'Satoshi', fontWeight: '900', fontStyle: 'italic', fontSize: 62, lineHeight: 60, marginBottom: 8 },
  testimonialQuote: { color: BLACK, fontFamily: 'Satoshi', fontWeight: '900', fontStyle: 'italic', textAlign: 'center', lineHeight: 1.1, maxWidth: 610 },
  stars: { flexDirection: 'row', gap: 4, marginTop: 18 },
  testimonialNote: { color: '#777777', fontFamily: 'Satoshi', fontWeight: '400', fontSize: 11, marginTop: 10, textAlign: 'center' },
  testimonialControls: { flexDirection: 'row', alignItems: 'center', gap: 22, marginTop: 20 },
  testimonialArrow: { height: 40, width: 40, borderRadius: 20, backgroundColor: '#F2F2F2', alignItems: 'center', justifyContent: 'center' },
  testimonialCount: { color: '#777777', fontFamily: 'Satoshi', fontWeight: '700', fontSize: 10, letterSpacing: 1.3 },
  contactGrid: { gap: 24, alignItems: 'stretch' },
  contactCard: { backgroundColor: WHITE, borderRadius: 22, padding: 24, borderWidth: 1, borderColor: '#E6E6E6' },
  contactHeading: { color: BLACK, fontFamily: 'Satoshi', fontWeight: '900', fontStyle: 'italic', fontSize: 28 },
  contactSub: { color: '#6C6C6C', fontFamily: 'Satoshi', fontWeight: '400', fontSize: 12, marginTop: 5, marginBottom: 22 },
  inputLabel: { color: '#2A2A2A', fontFamily: 'Satoshi', fontWeight: '700', fontSize: 11, marginBottom: 6, marginTop: 11 },
  input: { minHeight: 46, borderRadius: 12, backgroundColor: '#F7F7F5', borderWidth: 1, borderColor: '#E7E7E4', paddingHorizontal: 13, color: BLACK, fontFamily: 'Satoshi', fontWeight: '400', fontSize: 13 },
  textArea: { minHeight: 88, paddingTop: 12, textAlignVertical: 'top', marginBottom: 18 },
  contactInfo: { backgroundColor: YELLOW, borderRadius: 22, padding: 24, justifyContent: 'space-between' },
  infoLine: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 5 },
  infoIcon: { width: 42, height: 42, borderRadius: 15, backgroundColor: 'rgba(10,10,10,0.08)', alignItems: 'center', justifyContent: 'center' },
  infoLabel: { fontFamily: 'Satoshi', fontWeight: '700', fontSize: 9, letterSpacing: 1.5, color: 'rgba(10,10,10,0.58)', marginBottom: 4 },
  infoValue: { fontFamily: 'Satoshi', fontWeight: '700', fontSize: 14, color: BLACK, marginTop: 2 },
  infoSmall: { fontFamily: 'Satoshi', fontWeight: '400', fontSize: 11, color: 'rgba(10,10,10,0.62)', marginTop: 4 },
  infoDivider: { height: 1, backgroundColor: 'rgba(10,10,10,0.15)', marginVertical: 17 },
  mapCard: { height: 155, borderRadius: 17, overflow: 'hidden', backgroundColor: '#D9D4C0', alignItems: 'center', justifyContent: 'center', position: 'relative', marginTop: 17 },
  mapPattern: { ...StyleSheet.absoluteFillObject, opacity: 0.75, backgroundColor: '#E4E0D0' },
  mapPin: { height: 48, width: 48, borderRadius: 24, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: 'rgba(255,255,255,0.75)' },
  mapPill: { position: 'absolute', bottom: 11, right: 11, flexDirection: 'row', gap: 7, alignItems: 'center', backgroundColor: WHITE, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  mapPillText: { color: BLACK, fontFamily: 'Satoshi', fontWeight: '700', fontSize: 8, letterSpacing: 0.8 },
  footer: { backgroundColor: BLACK, paddingTop: 60, paddingBottom: 24 },
  footerTop: { gap: 48, justifyContent: 'space-between' },
  footerBrand: { minWidth: 230 },
  footerLogoRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  footerTag: { color: 'rgba(255,255,255,0.56)', fontFamily: 'Satoshi', fontWeight: '400', fontSize: 12, marginTop: 16 },
  footerLinks: { gap: 11, maxWidth: 300 },
  footerHeading: { color: YELLOW, fontFamily: 'Satoshi', fontWeight: '700', fontSize: 10, letterSpacing: 1.6, marginBottom: 3 },
  footerLink: { color: 'rgba(255,255,255,0.76)', fontFamily: 'Satoshi', fontWeight: '400', fontSize: 12, lineHeight: 19 },
  socials: { flexDirection: 'row', gap: 9, marginTop: 6 },
  socialButton: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: 'rgba(255,193,7,0.45)', alignItems: 'center', justifyContent: 'center' },
  footerRule: { height: 1, backgroundColor: 'rgba(255,255,255,0.14)', marginTop: 44, marginBottom: 17 },
  footerBottom: { justifyContent: 'space-between', gap: 10 },
  copyright: { color: 'rgba(255,255,255,0.48)', fontFamily: 'Satoshi', fontWeight: '400', fontSize: 10 },
  footerCity: { color: YELLOW, fontFamily: 'Satoshi', fontWeight: '700', fontSize: 9, letterSpacing: 1.3 },
  floatingWhats: { position: 'absolute', zIndex: 18, width: 56, height: 56, borderRadius: 28, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.82)', shadowColor: YELLOW, shadowOpacity: 0.45, shadowRadius: 18, shadowOffset: { width: 0, height: 4 }, elevation: 9 },
  lightbox: { flex: 1, backgroundColor: 'rgba(0,0,0,0.94)', alignItems: 'center', justifyContent: 'center' },
  lightboxImage: { borderRadius: 16 },
  lightboxClose: { position: 'absolute', top: 50, right: 24, height: 44, width: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
});
