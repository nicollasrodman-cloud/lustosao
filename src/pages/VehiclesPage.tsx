import { SoldStamp } from '../components/SoldStamp';
import { buttonShape } from '../components/GlassButton';
import React, { useEffect, useRef, useState } from 'react';
import {
  Image, ImageBackground, Linking, Modal, Platform, ScrollView, StatusBar,
  StyleSheet, Text, TextInput, useWindowDimensions, View,
} from 'react-native';
import { Feather, FontAwesome } from '@expo/vector-icons';
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { AutoCarousel } from '../components/AutoCarousel';
import { AnimatedPressable } from '../components/AnimatedPressable';
import { BackButton } from '../components/BackButton';
import { GlassButton } from '../components/GlassButton';
import { FitImage } from '../components/FitImage';
import { EvaluateCar } from '../components/EvaluateCar';
import { LazyImage } from '../components/LazyImage';
import { LUSTOSAO_API_URL, LUSTOSAO_PUBLISHABLE_KEY } from '../config';
import { BUSINESS, DELIVERY_IMAGES, HERO_IMAGES } from '../data';
import { POSTO_MAPS_URL } from '../location';
import { useVehicleFavorites } from '../useVehicleFavorites';
import { GlassHeader } from '../components/GlassHeader';
import { VehiclesHero } from '../components/VehiclesHero';
import { FeaturedStrip } from '../components/FeaturedStrip';
import { ReviewsShowcase } from '../components/ReviewsShowcase';
import { BackToTop } from '../components/BackToTop';
import { installMotion, motion, smoothScrollTo } from '../web/motion';

const BLACK = '#0A0A0A';
const YELLOW = '#FFC107';
const WHITE = '#FFFFFF';
const maxWidth = 1160;

const waLink = (message: string) => `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(message)}`;
// Where the visitor was in the stock list when they opened a vehicle, so "Voltar" brings them back there.
const RETURN_KEY = 'lustosao-veiculos-retorno';
const saveReturnPoint = (y: number, id?: string) => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  // Remember where the opened car's card sat on screen, so we can put it back in the same spot.
  const card = id ? document.getElementById('carro-' + id) : null;
  const top = card ? card.getBoundingClientRect().top : null;
  try { window.sessionStorage.setItem(RETURN_KEY, JSON.stringify({ y, id, top, at: Date.now() })); } catch {}
};
const peekReturnPoint = (): { y: number; id?: string; top: number | null } | null => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(RETURN_KEY) || 'null');
    return saved && Date.now() - saved.at < 30 * 60 * 1000 && Number.isFinite(saved.y) ? saved : null;
  } catch { return null; }
};
const takeReturnPoint = (): number | null => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(RETURN_KEY);
    window.sessionStorage.removeItem(RETURN_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    return saved && Date.now() - saved.at < 30 * 60 * 1000 && Number.isFinite(saved.y) ? saved.y : null;
  } catch { return null; }
};
// Opening a car happens inside the page (no reload), so it shows instantly; the list stays mounted below.
export const navigateTo = (path: string) => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  window.history.pushState({ lx: true }, '', path);
  window.dispatchEvent(new Event('lx-nav'));
};
// Last stock list fetched, so the detail page can draw right away.
let stockCache: any[] | null = null;
const goToSite = (path: string) => { if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign(path); else Linking.openURL(path); };
/** Vehicles chosen as highlights in the admin panel come first, in the chosen order. */
function featuredFirst<T extends { featured?: boolean; featured_order?: number | null }>(list: T[]) {
  const featured = list.filter(v => v.featured).sort((a, b) => (a.featured_order ?? 999) - (b.featured_order ?? 999));
  return [...featured, ...list.filter(v => !v.featured)];
}

const navItems = [
  { label: 'Início', id: 'inicio' }, { label: 'Estoque', id: 'estoque' }, { label: 'Entregas', id: 'entregas' },
  { label: 'Sobre', id: 'sobre' }, { label: 'Avaliações', id: 'avaliacoes' }, { label: 'Contato', id: 'contato' },
];
const CUSTOMER_REVIEWS = [
  { name: 'Evandro Lopes', rating: 4, comment: 'Ótimo atendimento. Super recomendo.' },
  { name: 'Fabiano Ramos', rating: 5, comment: 'Excelente atendimento.' },
  { name: 'Francesco Fernando De Vasconcelos Silva', rating: 5, comment: 'Muito boa...' },
];

export function VehiclesPage() {
  const { width, height } = useWindowDimensions();
  const compact = width < 760;
  const galleryContentWidth = compact ? Math.max(280, width - 40) : Math.min(width, maxWidth) - 76;
  const galleryFrameWidth = Math.round(compact ? galleryContentWidth * 0.86 : galleryContentWidth * 0.46);
  const galleryHeight = Math.round(galleryFrameWidth * 0.9);
  const reviewWidth = Math.max(260, width - 40);
  const reduceMotion = useReducedMotion();
  const wide = width >= 1080;
  useEffect(() => installMotion({ cursor: false }), []);
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const reviewDeckWidth = compact ? Math.min(reviewWidth, 460) : 560;
  const deliveryLoop = [...DELIVERY_IMAGES, ...DELIVERY_IMAGES, ...DELIVERY_IMAGES];
  const [positions, setPositions] = useState<Record<string, number>>({});
  const scrollFraction = useSharedValue(0);
  const progressStyle = useAnimatedStyle(() => ({ width: `${scrollFraction.value * 100}%` as `${number}%` }));
  const [headerSolid, setHeaderSolid] = useState(false);
  const [showTop, setShowTop] = useState(false);
  const [activeSection, setActiveSection] = useState('inicio');
  const navLock = useRef(0);
  const [evaluating, setEvaluating] = useState(false);
  const viewportHeight = useRef(height);
  const scrollY = useRef(0);
  const [loadingStock, setLoadingStock] = useState(true);
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [formSent, setFormSent] = useState(false);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [stockSearch, setStockSearch] = useState('');
  const [mobileFiltersExpanded, setMobileFiltersExpanded] = useState(false);
  const [stockBrand, setStockBrand] = useState('Todas');
  const [stockYear, setStockYear] = useState('Todos');
  const [stockPrice, setStockPrice] = useState('Todos');
  const [stockMileage, setStockMileage] = useState('Todos');
  const [stockType, setStockType] = useState('Todos');
  const [stockSort, setStockSort] = useState('Recentes');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const { favoriteIds, isFavorite, toggleFavorite } = useVehicleFavorites();
  const stockBrands = ['Todas', ...Array.from(new Set(vehicles.map(v => String(v.brand || '').trim()).filter(Boolean))).sort((a,b) => a.localeCompare(b, 'pt-BR'))];
  const stockYears = ['Todos', ...Array.from(new Set(vehicles.map(v => String(v.year || '').trim()).filter(Boolean))).sort((a,b) => b.localeCompare(a, 'pt-BR', { numeric: true }))];
  const stockTypes = ['Todos', ...Array.from(new Set(vehicles.map(v => String(v.vehicle_type || '').trim()).filter(Boolean))).sort((a,b) => a.localeCompare(b, 'pt-BR'))];
  const normalizedSearch = stockSearch.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const shownVehicles = vehicles.filter(v => {
    const searchable = [v.brand, v.model, v.version, v.year, v.vehicle_type, v.color, v.fuel, v.transmission, ...(v.options || []), v.description].filter(Boolean).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const price = Number(v.promo_price || v.price) || 0;
    const mileageText = String(v.mileage || '').trim();
    const mileage = Number(mileageText.replace(/\D/g, ''));
    const priceMatches = stockPrice === 'Todos' || (stockPrice === 'Até R$ 50 mil' && price <= 50000) || (stockPrice === 'R$ 50–100 mil' && price > 50000 && price <= 100000) || (stockPrice === 'Acima de R$ 100 mil' && price > 100000);
    const mileageMatches = stockMileage === 'Todos' || (stockMileage === 'Até 30 mil km' && mileageText !== '' && mileage <= 30000) || (stockMileage === '30–60 mil km' && mileageText !== '' && mileage > 30000 && mileage <= 60000) || (stockMileage === '60–100 mil km' && mileageText !== '' && mileage > 60000 && mileage <= 100000) || (stockMileage === 'Acima de 100 mil km' && mileageText !== '' && mileage > 100000) || (stockMileage === 'Não informado' && mileageText === '');
    return (!normalizedSearch || searchable.includes(normalizedSearch)) && (stockBrand === 'Todas' || v.brand === stockBrand) && (stockYear === 'Todos' || String(v.year) === stockYear) && (stockType === 'Todos' || String(v.vehicle_type || '') === stockType) && mileageMatches && priceMatches && (!favoritesOnly || isFavorite(String(v.id)));
  }).sort((a,b) => stockSort === 'Menor preço' ? Number(a.promo_price || a.price) - Number(b.promo_price || b.price) : stockSort === 'Maior preço' ? Number(b.promo_price || b.price) - Number(a.promo_price || a.price) : 0);
  const resetStockFilters = () => { setStockSearch(''); setStockBrand('Todas'); setStockYear('Todos'); setStockPrice('Todos'); setStockMileage('Todos'); setStockType('Todos'); setStockSort('Recentes'); setFavoritesOnly(false); };

  useEffect(() => {
    fetch(LUSTOSAO_API_URL, { method: 'POST', headers: { 'content-type': 'application/json', apikey: LUSTOSAO_PUBLISHABLE_KEY }, body: JSON.stringify({ action: 'public_vehicles' }) })
      .then((response) => response.ok ? response.json() : { vehicles: [] })
      .then((result) => { stockCache = result.vehicles || []; setVehicles(featuredFirst(result.vehicles || [])); })
      .catch(() => setVehicles([]))
      .finally(() => setLoadingStock(false));
  }, []);

  useEffect(() => {
    const doc = (globalThis as any).document;
    if (Platform.OS === 'web' && doc) HERO_IMAGES.forEach((uri) => { const image = doc.createElement('img'); image.src = uri; });
    else HERO_IMAGES.forEach((uri) => { void Image.prefetch(uri); });
  }, []);

  const openedStockAnchor = useRef(false);
  const restoredReturn = useRef(false);
  useEffect(() => {
    if (loadingStock || restoredReturn.current) return;
    restoredReturn.current = true;
    const saved = peekReturnPoint();
    takeReturnPoint();
    if (!saved) return;
    openedStockAnchor.current = true;
    // Sections above the stock keep settling (images, featured strip), so re-align on the car's card a few times.
    const node: HTMLElement | null = (scrollRef.current as any)?.getScrollableNode?.() ?? null;
    let stop = false;
    const quit = () => { stop = true; };
    window.addEventListener('wheel', quit, { once: true, passive: true });
    window.addEventListener('touchstart', quit, { once: true, passive: true });
    const place = () => {
      if (stop || !node) return;
      const card = saved.id ? document.getElementById('carro-' + saved.id) : null;
      if (card && saved.top !== null) {
        const delta = card.getBoundingClientRect().top - saved.top;
        if (Math.abs(delta) > 2) node.scrollTop += delta;
      } else if (Math.abs(node.scrollTop - saved.y) > 2) node.scrollTop = saved.y;
    };
    // Keep it aligned for a few seconds while photos and sections above finish loading.
    const timer = setInterval(place, 120);
    requestAnimationFrame(place);
    setTimeout(() => { clearInterval(timer); window.removeEventListener('wheel', quit); window.removeEventListener('touchstart', quit); }, 4000);
  }, [loadingStock]);
  const openVehicle = (vehicleId: string) => {
    if (Platform.OS === 'web') { navigateTo('/veiculos/' + encodeURIComponent(vehicleId)); return; }
    saveReturnPoint(scrollY.current, vehicleId);
    goToSite('/veiculos/' + encodeURIComponent(vehicleId));
  };

  useEffect(() => {
    if (Platform.OS !== 'web' || window.location.hash !== '#estoque' || positions.estoque === undefined || openedStockAnchor.current) return;
    const frame = requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: Math.max(0, positions.estoque - 72), animated: !reduceMotion });
      openedStockAnchor.current = true;
    });
    return () => cancelAnimationFrame(frame);
  }, [positions.estoque, reduceMotion]);

  const liveTop = (id: string): number | undefined => {
    if (Platform.OS !== 'web') return positions[id];
    const el = document.getElementById('secao-' + id);
    const node: HTMLElement | null = (scrollRef.current as any)?.getScrollableNode?.() ?? null;
    if (!el || !node) return positions[id];
    return el.getBoundingClientRect().top - node.getBoundingClientRect().top + node.scrollTop;
  };
  const setPosition = (id: string, y: number) => setPositions((old) => ({ ...old, [id]: y }));
  const goTo = (id: string) => {
    setActiveSection(id);
    navLock.current = Date.now() + 1100;
    const y = id === 'inicio' ? 0 : Math.max(0, (liveTop(id) ?? 0) - (compact ? 74 : 86));
    smoothScrollTo(scrollRef.current, scrollY.current, y, reduceMotion);
  };

  const submitForm = () => {
    if (!form.name.trim() || !form.phone.trim()) return;
    const message = `Olá, sou ${form.name}. Meu telefone é ${form.phone}. ${form.message || 'Gostaria de conversar sobre os veículos disponíveis.'}`;
    Linking.openURL(waLink(message));
    setFormSent(true);
  };

  return (
    <View style={styles.app}>
      <StatusBar barStyle="light-content" />
      <GlassHeader compact={compact} solid={headerSolid} maxWidth={maxWidth} navItems={navItems} activeId={activeSection} onNavigate={goTo} onVisit={goToSite}
        onWhatsApp={() => Linking.openURL(waLink('Olá! Gostaria de falar com um vendedor da Lustosão Veículos.'))} />
      {!reduceMotion && <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, height: 3, backgroundColor: YELLOW, zIndex: 50 }, progressStyle]} />}

      <ScrollView
        ref={scrollRef}
        scrollEventThrottle={16}
        onScroll={({ nativeEvent }) => {
          const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
          scrollY.current = contentOffset.y;
          viewportHeight.current = layoutMeasurement.height;
          // Scrollspy: the section crossing the upper third of the screen is the active one.
          // Section that sits right under the floating header is the active one.
          const probe = contentOffset.y + (compact ? 66 : 78) + 40;
          let current = 'inicio';
          navItems.forEach((item) => { const top = liveTop(item.id); if (top !== undefined && top <= probe) current = item.id; });
          if (contentOffset.y + layoutMeasurement.height >= contentSize.height - 4) current = 'contato';
          if (Date.now() > navLock.current) setActiveSection(current);
          setHeaderSolid(contentOffset.y > 36);
          setShowTop(contentOffset.y > 700);
          scrollFraction.value = Math.min(1, Math.max(0, contentOffset.y / Math.max(1, contentSize.height - layoutMeasurement.height)));
        }}
        showsVerticalScrollIndicator={false}
      >
        <View nativeID={'secao-inicio'} onLayout={(e) => setPosition('inicio', e.nativeEvent.layout.y)}>
          <VehiclesHero compact={compact} wide={wide} maxWidth={maxWidth} images={HERO_IMAGES} vehicles={vehicles} loading={loadingStock} reduceMotion={reduceMotion}
            minHeight={compact ? 0 : Math.max(height, 720)}
            onStock={() => goTo('estoque')} onWhatsApp={() => Linking.openURL(waLink('Olá! Gostaria de falar com um vendedor da Lustosão Veículos.'))}
            onEvaluate={() => setEvaluating(true)} onOpenVehicle={openVehicle} />
        </View>

        <FeaturedStrip items={vehicles.filter(v => v.featured && v.status !== 'vendido')} compact={compact} maxWidth={maxWidth} onOpen={openVehicle} />

        <View nativeID={'secao-estoque'} onLayout={(e) => setPosition('estoque', e.nativeEvent.layout.y)} style={[styles.section, styles.lightSection, compact && styles.sectionCompact]}>
          <View style={[styles.container, { paddingHorizontal: compact ? 20 : 30 }]}>
            <View {...motion({ reveal: 'up' })} style={[styles.sectionHeader, compact && styles.sectionHeaderCompact, compact ? { alignItems: 'center' } : null]}>
              <View style={compact ? { width: '100%', alignItems: 'center' } : undefined}><Text style={[styles.sectionTitle, { fontSize: compact ? 34 : 56, lineHeight: compact ? 41 : 64, width: compact ? '100%' : undefined, textAlign: compact ? 'center' : 'left' }]}>Veículos em estoque</Text></View>
              <Text style={[styles.sectionIntro, { maxWidth: compact ? 360 : 370, textAlign: compact ? 'center' : 'left' }]}>A disponibilidade muda rápido. Consulte a equipe e receba fotos e informações dos veículos em estoque.</Text>
            </View>
            {vehicles.length > 0 && (
              <View {...motion({ reveal: 'up', delay: 80 })} style={{ width: '100%', backgroundColor: '#F2F2F2', padding: compact ? 14 : 20, borderRadius: 18, gap: 14, marginBottom: 22 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 7 : 12 }}>
                  <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', backgroundColor: WHITE, borderRadius: 10, borderWidth: 1, borderColor: '#DBDBDB', paddingHorizontal: compact ? 10 : 13, minHeight: compact ? 42 : 48, gap: 8 }}>
                    <Feather name="search" size={compact ? 16 : 18} color="#555" />
                    <TextInput accessibilityLabel="Pesquisar veículo por marca, modelo, ano ou detalhes do anúncio" placeholder={compact ? 'Marca, modelo ou ano...' : 'Marca, modelo, ano, câmbio ou combustível...'} placeholderTextColor="#888" value={stockSearch} onChangeText={setStockSearch} style={{ flex: 1, minWidth: 0, minHeight: compact ? 40 : 46, fontSize: compact ? 12 : 14, color: BLACK }} />
                    {stockSearch !== '' && <AnimatedPressable onPress={() => setStockSearch('')} accessibilityLabel="Limpar busca"><Feather name="x" size={16} color="#555"/></AnimatedPressable>}
                  </View>
                  {compact && <AnimatedPressable onPress={() => setMobileFiltersExpanded(value => !value)} accessibilityRole="button" accessibilityState={{ expanded: mobileFiltersExpanded }} style={{ paddingHorizontal: 11, minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: mobileFiltersExpanded ? BLACK : WHITE, borderWidth: 1, borderColor: mobileFiltersExpanded ? BLACK : '#CCC', borderRadius: 10 }}>
                    <Feather name="sliders" size={15} color={mobileFiltersExpanded ? WHITE : BLACK}/><Text style={{ color: mobileFiltersExpanded ? WHITE : BLACK, fontWeight: '700', fontSize: 12 }}>Filtros</Text>
                  </AnimatedPressable>}
                  <AnimatedPressable onPress={resetStockFilters} accessibilityRole="button" accessibilityLabel="Limpar filtros" style={{ paddingHorizontal: compact ? 9 : 16, minHeight: compact ? 42 : 46, borderWidth: 1, borderColor: '#CCC', borderRadius: 10, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: BLACK, fontWeight: '700', fontSize: compact ? 11 : 13 }}>{compact ? 'Limpar' : 'Limpar filtros'}</Text>
                  </AnimatedPressable>
                </View>
                {compact && !mobileFiltersExpanded && stockBrands.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -14 }} contentContainerStyle={{ paddingHorizontal: 14, gap: 6 }}>
                  {stockBrands.map(brand => <AnimatedPressable key={brand} accessibilityRole="button" accessibilityState={{ selected: brand === stockBrand }} onPress={() => setStockBrand(brand)} style={{ paddingHorizontal: 13, paddingVertical: 8, borderRadius: 999, backgroundColor: brand === stockBrand ? BLACK : WHITE, borderWidth: 1, borderColor: brand === stockBrand ? BLACK : '#DDD' }}>
                    <Text style={{ color: brand === stockBrand ? WHITE : BLACK, fontSize: 12, fontWeight: '700' }}>{brand}</Text>
                  </AnimatedPressable>)}
                </ScrollView>}
                {(!compact || mobileFiltersExpanded) && <View style={{ gap: compact ? 10 : 14 }}>
                <View style={{ gap: 7 }}>
                  <Text style={{ color: '#555', fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>MARCA</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: compact ? 6 : 8 }}>
                    {stockBrands.map(brand => <AnimatedPressable key={brand} accessibilityRole="button" onPress={() => setStockBrand(brand)} style={{ paddingHorizontal: compact ? 10 : 14, paddingVertical: compact ? 7 : 10, borderRadius: 8, backgroundColor: brand === stockBrand ? BLACK : WHITE, borderWidth: 1, borderColor: brand === stockBrand ? BLACK : '#DDD' }}>
                      <Text style={{ color: brand === stockBrand ? WHITE : BLACK, fontSize: compact ? 11 : 12, fontWeight: '700' }}>{brand}</Text>
                    </AnimatedPressable>)}
                  </View>
                </View>
                <View style={{ gap: 7 }}>
                  <Text style={{ color: '#555', fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>ANO</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: compact ? 6 : 8 }}>
                    {stockYears.map(year => <AnimatedPressable key={year} accessibilityRole="button" accessibilityState={{ selected: year === stockYear }} onPress={() => setStockYear(year)} style={{ paddingHorizontal: compact ? 10 : 12, paddingVertical: compact ? 7 : 10, borderRadius: 8, backgroundColor: year === stockYear ? BLACK : WHITE, borderWidth: 1, borderColor: year === stockYear ? BLACK : '#DDD' }}>
                      <Text style={{ color: year === stockYear ? WHITE : BLACK, fontSize: compact ? 11 : 12, fontWeight: '700' }}>{year}</Text>
                    </AnimatedPressable>)}
                  </View>
                </View>
                {stockTypes.length > 1 && <View style={{ gap: 7 }}>
                  <Text style={{ color: '#555', fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>TIPO</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: compact ? 6 : 8 }}>
                    {stockTypes.map(type => <AnimatedPressable key={type} accessibilityRole="button" accessibilityState={{ selected: type === stockType }} onPress={() => setStockType(type)} style={{ paddingHorizontal: compact ? 10 : 12, paddingVertical: compact ? 7 : 10, borderRadius: 8, backgroundColor: type === stockType ? BLACK : WHITE, borderWidth: 1, borderColor: type === stockType ? BLACK : '#DDD' }}>
                      <Text style={{ color: type === stockType ? WHITE : BLACK, fontSize: compact ? 11 : 12, fontWeight: '700' }}>{type}</Text>
                    </AnimatedPressable>)}
                  </View>
                </View>}
                <View style={{ gap: 7 }}>
                  <Text style={{ color: '#555', fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>FAIXA DE PREÇO</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: compact ? 6 : 8 }}>
                    {['Todos', 'Até R$ 50 mil', 'R$ 50–100 mil', 'Acima de R$ 100 mil'].map(price => <AnimatedPressable key={price} accessibilityRole="button" onPress={() => setStockPrice(price)} style={{ paddingHorizontal: compact ? 10 : 12, paddingVertical: compact ? 7 : 10, borderRadius: 8, backgroundColor: price === stockPrice ? YELLOW : WHITE, borderWidth: 1, borderColor: price === stockPrice ? YELLOW : '#DDD' }}>
                      <Text style={{ color: BLACK, fontSize: compact ? 11 : 12, fontWeight: price === stockPrice ? '900' : '600' }}>{price}</Text>
                    </AnimatedPressable>)}
                  </View>
                </View>
                <View style={{ gap: 7 }}>
                  <Text style={{ color: '#555', fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>QUILOMETRAGEM</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: compact ? 6 : 8 }}>
                    {['Todos', 'Até 30 mil km', '30–60 mil km', '60–100 mil km', 'Acima de 100 mil km', 'Não informado'].map(range => <AnimatedPressable key={range} accessibilityRole="button" accessibilityState={{ selected: range === stockMileage }} onPress={() => setStockMileage(range)} style={{ paddingHorizontal: compact ? 10 : 12, paddingVertical: compact ? 7 : 10, borderRadius: 8, backgroundColor: range === stockMileage ? YELLOW : WHITE, borderWidth: 1, borderColor: range === stockMileage ? YELLOW : '#DDD' }}>
                      <Text style={{ color: BLACK, fontSize: compact ? 11 : 12, fontWeight: range === stockMileage ? '900' : '600' }}>{range}</Text>
                    </AnimatedPressable>)}
                  </View>
                </View>
                <View style={{ flexDirection: compact ? 'column' : 'row', gap: 8, justifyContent: 'space-between', alignItems: compact ? 'flex-start' : 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <Text style={{ color: BLACK, fontWeight: '800', fontSize: 13 }}>{shownVehicles.length} {shownVehicles.length === 1 ? 'veículo encontrado' : 'veículos encontrados'}</Text>
                    <AnimatedPressable onPress={() => setFavoritesOnly(value => !value)} accessibilityRole="button" accessibilityLabel={favoritesOnly ? 'Mostrar todos os veículos' : 'Mostrar veículos favoritos'} accessibilityState={{ selected: favoritesOnly }} style={{ minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: favoritesOnly ? '#231516' : WHITE, borderWidth: 1, borderColor: favoritesOnly ? '#B63C42' : '#DDD' }}>
                      <Feather name={favoritesOnly ? 'heart' : 'heart'} size={15} color={favoritesOnly ? '#B63C42' : '#555'} /><Text style={{ color: favoritesOnly ? '#8B1F26' : '#444', fontWeight: '800', fontSize: 12 }}>Favoritos ({favoriteIds.length})</Text>
                    </AnimatedPressable>
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
                    {['Recentes', 'Menor preço', 'Maior preço'].map(order => <AnimatedPressable key={order} accessibilityRole="button" onPress={() => setStockSort(order)} style={{ paddingVertical: 7, paddingHorizontal: 10, backgroundColor: order === stockSort ? '#222' : WHITE, borderRadius: 8, borderWidth: 1, borderColor: '#DDD' }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: order === stockSort ? WHITE : '#444' }}>{order}</Text>
                    </AnimatedPressable>)}
                  </View>
                </View>
                </View>}
                {compact && !mobileFiltersExpanded && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text style={{ color: BLACK, fontWeight: '800', fontSize: 12 }}>{shownVehicles.length} {shownVehicles.length === 1 ? 'veículo' : 'veículos'}</Text><Text style={{ color: '#666', fontSize: 11 }}>Mais filtros em Filtros</Text></View>}
              </View>
            )}
            {loadingStock ? <View style={[styles.stockGrid, { flexDirection: 'row', gap: compact ? 8 : 18 }]} accessibilityLabel="Carregando estoque">
              {Array.from({ length: compact ? 4 : 3 }, (_, i) => <View key={i} style={[styles.publicVehicleCard, { backgroundColor: '#F2F2F2' }, compact ? { width: '48%', minWidth: 0, maxWidth: '48%' } : { width: '31%' }]}>
                <View style={[styles.publicVehicleImage, { backgroundColor: '#E6E6E6' }, compact && { height: 112 }]} {...motion({ shimmer: true })} />
                <View style={{ padding: compact ? 10 : 17, gap: 10 }}>
                  <View style={{ height: 12, width: '40%', borderRadius: 6, backgroundColor: '#E2E2E2' }} {...motion({ shimmer: true })} />
                  <View style={{ height: 20, width: '75%', borderRadius: 6, backgroundColor: '#E2E2E2' }} {...motion({ shimmer: true })} />
                  <View style={{ height: 38, borderRadius: 9, backgroundColor: '#E2E2E2' }} {...motion({ shimmer: true })} />
                </View>
              </View>)}
            </View> : vehicles.length > 0 ? shownVehicles.length > 0 ? <View style={[styles.stockGrid, { flexDirection: 'row', gap: compact ? 8 : 18 }]}>
              {shownVehicles.map((vehicle, cardIndex) => {
                const id = String(vehicle.id);
                const favorite = isFavorite(id);
                return <View key={id} nativeID={'carro-' + id} {...motion({ reveal: 'up', delay: (cardIndex % (compact ? 2 : 3)) * 90, tilt: !compact })} style={[styles.publicVehicleCard, compact ? { width: '48%', minWidth: 0, maxWidth: '48%', borderRadius: 13 } : { width: '31%' }]}>
                  <View style={{ position: 'relative' }}>
                    <View style={vehicle.status === 'vendido' ? { filter: 'grayscale(100%)' } as any : undefined}>
                      {vehicle.image_url ? <FitImage lazy uri={vehicle.image_url} accessibilityLabel={`${vehicle.brand} ${vehicle.model}`} /> : <View style={[styles.publicVehicleImage, compact && { height: 112 }, { alignItems: 'center', justifyContent: 'center', gap: 10 }]}><Feather name="camera-off" size={compact ? 22 : 33} color="#777" /><Text style={{ color: '#666', fontWeight: '700', fontSize: compact ? 10 : 14 }}>Foto sob consulta</Text></View>}
                    </View>
                    {vehicle.status === 'vendido' && <SoldStamp small={compact} />}
                    <AnimatedPressable onPress={() => toggleFavorite(id)} accessibilityRole="button" accessibilityLabel={favorite ? `Remover ${vehicle.brand} ${vehicle.model} dos favoritos` : `Salvar ${vehicle.brand} ${vehicle.model} nos favoritos`} accessibilityState={{ selected: favorite }} style={{ position: 'absolute', top: compact ? 7 : 12, right: compact ? 7 : 12, width: compact ? 30 : 42, height: compact ? 30 : 42, borderRadius: compact ? 15 : 21, backgroundColor: 'rgba(255,255,255,.95)', alignItems: 'center', justifyContent: 'center', elevation: 3 }}>
                      <Feather name="heart" size={compact ? 15 : 19} color={favorite ? '#C3313A' : '#333'} />
                    </AnimatedPressable>
                    {vehicle.status === 'reservado' && <View style={{ position: 'absolute', bottom: compact ? 8 : 13, left: compact ? 8 : 13, backgroundColor: BLACK, paddingHorizontal: compact ? 8 : 11, paddingVertical: compact ? 3 : 5, borderRadius: 999 }}><Text style={{ color: YELLOW, fontWeight: '800', fontSize: compact ? 9 : 11 }}>RESERVADO</Text></View>}
                    {vehicle.status !== 'vendido' && vehicle.featured && <View style={{ position: 'absolute', top: compact ? 8 : 13, left: compact ? 8 : 13, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: YELLOW, paddingHorizontal: compact ? 7 : 10, paddingVertical: compact ? 3 : 5, borderRadius: 999 }}><Feather name="star" size={compact ? 9 : 11} color={BLACK} /><Text style={{ color: BLACK, fontWeight: '800', fontSize: compact ? 9 : 11 }}>Destaque</Text></View>}
                  </View>
                  <AnimatedPressable onPress={() => openVehicle(id)} accessibilityRole="link" accessibilityLabel={`Ver fotos e detalhes de ${vehicle.brand} ${vehicle.model}`} style={[styles.publicVehicleBody, compact && { padding: 10 }]}>
                    <Text style={[styles.publicVehicleBrand, compact && { fontSize: 9, letterSpacing: .7 }]} numberOfLines={1}>{vehicle.brand}</Text><Text style={[styles.publicVehicleModel, compact && { fontSize: 14, lineHeight: 18 }]} numberOfLines={1}>{vehicle.model}{vehicle.version ? <Text style={{ fontWeight: '500', color: '#555' }}> {vehicle.version}</Text> : null}</Text><Text style={[styles.publicVehicleMeta, compact && { fontSize: 10, marginTop: 5 }]} numberOfLines={1}>{vehicle.year} · {vehicle.mileage || 'Consulte a quilometragem'}</Text>{vehicle.promo_price ? <Text style={{ color: '#888', textDecorationLine: 'line-through', fontSize: compact ? 10 : 12, marginTop: compact ? 6 : 10 }} numberOfLines={1}>R$ {Number(vehicle.price).toLocaleString('pt-BR')}</Text> : null}<Text style={[styles.publicVehiclePrice, compact && { fontSize: 15, marginTop: 7 }, vehicle.promo_price ? { marginTop: 2 } : null]} numberOfLines={1}>{vehicle.description?.includes('DEMONSTRAÇÃO — NÃO ESTÁ À VENDA') ? 'DEMONSTRAÇÃO · NÃO À VENDA' : `R$ ${Number(vehicle.promo_price || vehicle.price).toLocaleString('pt-BR')}`}</Text>{vehicle.description ? <Text style={[styles.publicVehicleDescription, compact && { fontSize: 10, lineHeight: 14, marginTop: 5 }]} numberOfLines={compact ? 2 : undefined}>{vehicle.description}</Text> : null}<View style={{ marginTop: compact ? 8 : 12, backgroundColor: YELLOW, padding: compact ? 8 : 13, borderRadius: 9, alignItems: 'center' }}><Text style={{ color: BLACK, fontWeight: '800', fontSize: compact ? 10 : 14 }}>Ver detalhes</Text></View>
                  </AnimatedPressable>
                </View>;
              })}
              <AnimatedPressable onPress={() => Linking.openURL(waLink('Olá! Quero consultar os veículos disponíveis na Lustosão.'))} style={styles.stockMore} {...motion({ magnetic: true, ripple: 'dark' })}><Feather name="message-circle" size={20} color={BLACK}/><Text style={styles.stockMoreText}>Fale com a equipe sobre o estoque</Text></AnimatedPressable>
            </View> : <View style={[styles.stockInquiryCard, { gap: 12 }]}>
              <Feather name="filter" size={27} color={YELLOW}/>
              <Text style={styles.stockInquiryTitle}>Nenhum veículo encontrado</Text>
              <Text style={styles.stockInquiryText}>Tente outra busca, faixa de preço, ano ou quilometragem. Para câmbio e combustível, pesquise também pelos termos que aparecem na descrição do anúncio.</Text>
              <GlassButton textStyle={styles.buttonText} onPress={resetStockFilters}>Ver todos os veículos</GlassButton>
            </View> : <View style={styles.stockInquiryCard}>
              <View style={styles.stockInquiryIcon}><Feather name="message-circle" size={23} color={BLACK} /></View>
              <Text style={styles.stockInquiryTitle}>Consulte o estoque atualizado</Text>
              <Text style={styles.stockInquiryText}>Os veículos disponíveis mudam com frequência. Fale com a equipe para receber opções reais, fotos atuais e condições.</Text>
              <GlassButton textStyle={styles.buttonText} onPress={() => Linking.openURL(waLink('Olá! Quero consultar os veículos disponíveis na Lustosão. Pode me enviar o estoque atualizado?'))} style={{ marginTop: 20 }}>Consultar pelo WhatsApp</GlassButton>
            </View>}
          </View>
        </View>

        <View nativeID={'secao-entregas'} onLayout={(e) => setPosition('entregas', e.nativeEvent.layout.y)} style={[styles.section, styles.darkSection, compact && styles.sectionCompact]}>
          <View style={[styles.container, { paddingHorizontal: compact ? 20 : 30 }]}>
            <View {...motion({ reveal: 'up' })} style={[styles.sectionHeader, compact && styles.sectionHeaderCompact, compact ? { width: '100%', alignItems: 'center', justifyContent: 'center' } : null]}>
              <View style={compact ? { width: '100%', alignItems: 'center' } : undefined}><Text style={[styles.sectionTitle, styles.whiteTitle, { fontSize: compact ? 34 : 56, lineHeight: compact ? 41 : 64, width: compact ? '100%' : undefined, textAlign: compact ? 'center' : 'left' }]}>Entregas da loja</Text></View>
              <Text style={[styles.sectionIntro, styles.darkIntro, { maxWidth: 350, textAlign: compact ? 'center' : 'left' }]}>Clientes no dia da retirada do veículo.</Text>
            </View>
            <View style={{ width: '100%', alignItems: 'center' }} {...motion({ reveal: 'scale', delay: 100 })}>
              <View pointerEvents="none" style={{ width: galleryContentWidth, borderRadius: 10, overflow: 'hidden' }}>
                <AutoCarousel width={galleryContentWidth} itemWidth={galleryFrameWidth + 8} itemCount={DELIVERY_IMAGES.length}
                  pixelsPerSecond={compact ? 30 : 40.5} reduceMotion={reduceMotion} testID="delivery-carousel" accessibilityLabel="Fotos das entregas">
                  {deliveryLoop.map((item, index) => (
                    <View key={index}
                      style={{ width: galleryFrameWidth, height: galleryHeight, marginRight: 8, borderRadius: 8, overflow: 'hidden' }}>
                      <Image source={{ uri: item.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel={item.alt} />
                    </View>
                  ))}
                </AutoCarousel>
              </View>

            </View>
          </View>
        </View>

        <View nativeID={'secao-sobre'} onLayout={(e) => setPosition('sobre', e.nativeEvent.layout.y)} style={[styles.section, styles.darkSection, compact && styles.sectionCompact]}>
          <View style={[styles.container, styles.aboutLayout, { gap: compact ? 24 : 56, paddingHorizontal: compact ? 20 : 30, flexDirection: 'column', alignItems: 'center' }]}>
            <View {...motion({ reveal: 'up' })} style={[styles.aboutTextCol, { paddingVertical: compact ? 0 : 20, width: '100%', maxWidth: 780, alignItems: 'center' }]}>

              <Text style={[styles.sectionTitle, styles.whiteTitle, { fontSize: compact ? 39 : 58, lineHeight: compact ? 47 : 66, textAlign: 'center' }]}>A loja em Marabá</Text>
              <Text style={[styles.sectionIntro, styles.darkIntro, { maxWidth: 620, marginTop: 18, textAlign: 'center' }]}>O Lustosão Veículos é uma revenda independente de Fiat, Toyota, Jeep e Ram. Ajudamos você a encontrar um carro que combina com a sua rotina e com os seus planos, com atendimento próximo e clareza do primeiro contato até a entrega.</Text>
              <View style={[styles.aboutPoints, { alignItems: 'center' }]}><View style={styles.aboutPoint}><Feather name="check-circle" size={17} color={YELLOW} /><Text style={styles.aboutPointText}>Atendimento transparente</Text></View><View style={styles.aboutPoint}><Feather name="check-circle" size={17} color={YELLOW} /><Text style={styles.aboutPointText}>Avaliação do seu veículo</Text></View><View style={styles.aboutPoint}><Feather name="check-circle" size={17} color={YELLOW} /><Text style={styles.aboutPointText}>Opções de financiamento</Text></View></View>
              <GlassButton textStyle={styles.buttonText} variant="secondary" onPress={() => goTo('contato')} style={{ alignSelf: 'center', marginTop: 26 }}>Conheça a loja </GlassButton>
            </View>
          </View>
        </View>

        <View style={{ backgroundColor: BLACK, paddingVertical: compact ? 32 : 76, borderTopWidth: 1, borderTopColor: '#292929' }}>
          <View style={{ maxWidth, width: '100%', alignSelf: 'center', paddingHorizontal: compact ? 20 : 30 }}>
            <View {...motion({ reveal: 'up' })}>
            <Text style={[styles.kicker, { textAlign: 'center' }]}>MARCAS COM QUE TRABALHAMOS</Text>
            <Text style={[styles.sectionTitle, styles.whiteTitle, { textAlign: 'center', fontSize: compact ? 36 : 50, lineHeight: compact ? 43 : 58, marginTop: 10 }]}>
              Representante <Text style={styles.yellowText}>independente</Text>
            </Text>
            <Text style={{ color: '#D2D2D2', textAlign: 'center', fontSize: compact ? 14 : 16, lineHeight: 24, marginTop: 14, maxWidth: 720, alignSelf: 'center' }}>
              Trabalhamos de forma independente com veículos das marcas FIAT, Toyota, Jeep e RAM.
            </Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginTop: 32 }}>
              {[
                { name: 'FIAT', logo: 'https://cdn.simpleicons.org/fiat/FFFFFF' },
                { name: 'Toyota', logo: 'https://cdn.simpleicons.org/toyota/FFFFFF' },
                { name: 'Jeep', logo: 'https://cdn.simpleicons.org/jeep/FFFFFF' },
                { name: 'RAM', logo: 'https://cdn.simpleicons.org/ram/FFFFFF' },
              ].map((brand, brandIndex) => (
                <View key={brand.name} {...motion({ reveal: 'scale', delay: brandIndex * 80, hover: 'lift' })} style={{ width: compact ? '46%' : '23%', minHeight: compact ? 118 : 158, paddingHorizontal: 18, paddingVertical: 23, backgroundColor: '#171717', borderWidth: 1, borderColor: '#383838', borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}>
                  <Image source={{ uri: brand.logo }} resizeMode="contain" style={{ width: compact ? 64 : 82, height: compact ? 64 : 82 }} accessibilityLabel={`Logomarca ${brand.name}`} />
                  <Text style={{ marginTop: 12, color: WHITE, fontWeight: '700', fontSize: 14, letterSpacing: 0.8 }}>{brand.name}</Text>
                </View>
              ))}
            </View>
            <View style={{ marginTop: 34, gap: 16 }}>
              <Text style={{ color: YELLOW, letterSpacing: 2, fontSize: 11, fontWeight: '800', textAlign: 'center' }}>EXPERIÊNCIAS NA LUSTOSÃO</Text>
              <Text style={{ color: WHITE, fontSize: compact ? 25 : 32, fontWeight: '900', textAlign: 'center' }}>Veículos das marcas com que trabalhamos</Text>
              <View style={{ flexDirection: compact ? 'column' : 'row', gap: 17 }}>
                {[
                  { name: 'Toyota Hilux', subtitle: 'Toyota · Lustosão Veículos', uri: '/images/lustosao-hilux-representantes.jpg' },
                  { name: 'Jeep Renegade', subtitle: 'Jeep · Lustosão Veículos', uri: '/images/lustosao-renegade-representantes.jpg' },
                ].map((car, carIndex) => (
                  <View key={car.name} {...motion({ reveal: 'up', delay: carIndex * 120, tilt: !compact })} style={{ flex: 1, minWidth: 0, backgroundColor: '#191919', borderColor: '#333', borderWidth: 1, borderRadius: 15, overflow: 'hidden' }}>
                    <Image source={{ uri: car.uri }} resizeMode="cover" style={{ width: '100%', height: compact ? Math.round((width - 40) * .55) : 260 }} accessibilityLabel={`Foto de ${car.name} da Lustosão em Test Drive`}/>
                    <View style={{ paddingHorizontal: 18, paddingVertical: 15 }}>
                      <Text style={{ color: WHITE, fontSize: 20, fontWeight: '800' }}>{car.name}</Text>
                      <Text style={{ color: YELLOW, fontSize: compact ? 11 : 12, fontWeight: '700', marginTop: 5 }}>{car.subtitle}</Text>
                    </View>
                  </View>
                ))}
              </View>
              <Text style={{ color: '#AAAAAA', fontSize: 12, textAlign: 'center' }}>Imagens institucionais. Consulte o estoque para verificar os veículos disponíveis.</Text>
            </View>
          </View>
        </View>

        <View nativeID={'secao-avaliacoes'} onLayout={(e) => setPosition('avaliacoes', e.nativeEvent.layout.y)} style={[styles.section, styles.testimonialSection, compact && styles.sectionCompact]}>
          <View style={[styles.container, { paddingHorizontal: compact ? 20 : 30, flexDirection: wide ? 'row' : 'column', alignItems: 'center', gap: wide ? 64 : 28 }]}>
            <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', alignItems: wide ? 'flex-start' : 'center' }} {...motion({ reveal: 'left' })}>
              <Text style={[styles.kicker, { textAlign: wide ? 'left' : 'center' }]}>AVALIAÇÕES DE CLIENTES</Text>
              <Text style={[styles.sectionTitle, { fontSize: compact ? 38 : 56, lineHeight: compact ? 45 : 62, textAlign: wide ? 'left' : 'center', letterSpacing: -1.2 }]}>O que dizem sobre o <Text style={styles.yellowText}>Lustosão</Text></Text>
              <Text style={[styles.sectionIntro, { marginTop: 14, maxWidth: 430, textAlign: wide ? 'left' : 'center', fontSize: 15, lineHeight: 24 }]}>Avaliações publicadas por clientes no Google. Já foi atendido pela loja? Sua experiência ajuda outras pessoas a escolher com confiança.</Text>
              <View style={[styles.reviewActions, { justifyContent: wide ? 'flex-start' : 'center' }]}>
                <GlassButton textStyle={styles.buttonText} onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(BUSINESS.mapQuery)}`)}>Avaliar no Google</GlassButton>
                <GlassButton textStyle={styles.buttonText} variant="secondary" onPress={() => Linking.openURL(waLink('Olá! Gostaria de compartilhar uma avaliação real sobre meu atendimento na Lustosão Veículos.'))}>Falar com a equipe</GlassButton>
              </View>
            </View>
            <View style={{ width: wide ? reviewDeckWidth : '100%', alignItems: 'center' }} {...motion({ reveal: 'right', delay: 120 })}>
              <ReviewsShowcase reviews={CUSTOMER_REVIEWS} compact={compact} cardWidth={reviewDeckWidth} />
            </View>
          </View>
        </View>

        <View style={{ backgroundColor: '#F5F5F5', paddingVertical: compact ? 32 : 74 }}>
          <View style={{ maxWidth, width: '100%', alignSelf: 'center', paddingHorizontal: compact ? 20 : 30, alignItems: 'center' }}>
            <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center' }}>
              <Feather name="credit-card" size={24} color={BLACK} />
            </View>
            <Text style={{ fontSize: compact ? 31 : 44, lineHeight: compact ? 38 : 51, color: BLACK, fontWeight: '900', marginTop: 16, textAlign: 'center' }}>
              Financiamento para seu próximo carro
            </Text>
            <Text style={{ fontSize: 15, color: '#545454', lineHeight: 24, maxWidth: 650, textAlign: 'center', marginTop: 14 }}>
              Consulte nossa equipe sobre as opções de financiamento e instituições financeiras disponíveis para sua proposta. Condições, taxas e aprovação de crédito dependem da análise da instituição.
            </Text>
            <Text style={{ fontSize: 12, fontWeight: '800', letterSpacing: 1.6, color: '#555', marginTop: 32, marginBottom: 15, textAlign: 'center' }}>INSTITUIÇÕES PARA FINANCIAMENTO</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: compact ? 10 : 15, width: '100%' }}>
              {[
                { name: 'Banco BV', logo: 'https://commons.wikimedia.org/wiki/Special:FilePath/Banco_BV_Logo.svg' },
                { name: 'Santander', logo: 'https://commons.wikimedia.org/wiki/Special:FilePath/Banco_Santander_Logotipo.svg' },
                { name: 'Itaú', logo: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ita%C3%BA_Unibanco_logo_2023.svg' },
                { name: 'Bradesco', logo: 'https://commons.wikimedia.org/wiki/Special:FilePath/Banco_Bradesco_logo.svg' },
              ].map((bank, bankIndex) => (
                <View key={bank.name} {...motion({ reveal: 'up', delay: bankIndex * 70, hover: 'lift' })} style={{ width: compact ? '46%' : '23%', maxWidth: 230, height: compact ? 105 : 135, padding: 14, backgroundColor: WHITE, borderRadius: 14, borderWidth: 1, borderColor: '#E0E0E0', alignItems: 'center', justifyContent: 'center' }}>
                  <Image source={{ uri: bank.logo }} resizeMode="contain" style={{ width: compact ? 105 : 135, height: compact ? 60 : 73 }} accessibilityLabel={`Logo ${bank.name}`} />
                  <Text style={{ color: BLACK, fontSize: 13, fontWeight: '800', textAlign: 'center', marginTop: 5 }}>{bank.name}</Text>
                </View>
              ))}
            </View>
            <Text style={{ fontSize: 11, lineHeight: 17, color: '#737373', maxWidth: 660, textAlign: 'center', marginTop: 16 }}>
              Financiamento sujeito à análise de crédito, aprovação e condições das instituições financeiras. Consulte a disponibilidade com nossa equipe.
            </Text>
            <GlassButton textStyle={styles.buttonText} onPress={() => Linking.openURL(waLink('Olá! Gostaria de conhecer as opções de financiamento disponíveis na Lustosão Veículos.'))} style={{ marginTop: 24 }}>
              Consultar financiamento
            </GlassButton>
          </View>
        </View>

        <View nativeID={'secao-contato'} onLayout={(e) => setPosition('contato', e.nativeEvent.layout.y)} style={[styles.section, styles.lightSection, compact && styles.sectionCompact]}>
          <View style={[styles.container, { paddingHorizontal: compact ? 20 : 30 }]}>
            <View style={[styles.sectionHeader, compact && styles.sectionHeaderCompact, compact ? { alignItems: 'center' } : null]}>
              <View style={compact ? { width: '100%', alignItems: 'center' } : undefined}><Text style={[styles.kicker, compact ? { textAlign: 'center' } : null]}>FALE COM O LUSTOSÃO</Text><Text style={[styles.sectionTitle, { fontSize: compact ? 36 : 56, lineHeight: compact ? 44 : 64, width: compact ? '100%' : undefined, textAlign: compact ? 'center' : 'left' }]}>Vamos conversar?</Text></View>
              <Text style={[styles.sectionIntro, { maxWidth: 350, textAlign: compact ? 'center' : 'left' }]}>Tire dúvidas sobre estoque, financiamento ou avaliação do seu usado.</Text>
            </View>
            <View {...motion({ reveal: 'up' })} style={[styles.contactGrid, { flexDirection: compact ? 'column' : 'row', width: '100%', alignItems: 'stretch' }]}>
              <View style={[styles.contactCard, compact ? { width: '100%', flexGrow: 0, flexShrink: 0, flexBasis: 'auto', alignSelf: 'stretch', padding: 20, minHeight: 450 } : { flex: 1 }]}>
                <Text style={[styles.contactHeading, compact ? { fontSize: 25, lineHeight: 33, textAlign: 'center' } : null]}>Deixe seu contato</Text><Text style={[styles.contactSub, compact ? { textAlign: 'center' } : null]}>A mensagem será aberta no WhatsApp da loja.</Text>
                <Text style={styles.inputLabel}>Seu nome</Text><TextInput accessibilityLabel="Seu nome" placeholder="Como podemos chamar você?" placeholderTextColor="#858585" value={form.name} onChangeText={(name) => setForm({ ...form, name })} style={styles.input} />
                <Text style={styles.inputLabel}>Telefone</Text><TextInput accessibilityLabel="Seu telefone" placeholder="(00) 00000-0000" placeholderTextColor="#858585" keyboardType="phone-pad" value={form.phone} onChangeText={(phone) => setForm({ ...form, phone })} style={styles.input} />
                <Text style={styles.inputLabel}>O que você procura?</Text><TextInput accessibilityLabel="Mensagem" placeholder="Conte para a equipe..." placeholderTextColor="#858585" value={form.message} onChangeText={(message) => setForm({ ...form, message })} multiline style={[styles.input, styles.textArea]} />
                <GlassButton textStyle={styles.buttonText} onPress={submitForm} style={{ width: '100%' }}>{formSent ? 'Abrir conversa no WhatsApp' : 'Enviar pelo WhatsApp'} </GlassButton>
              </View>
              <View style={[styles.contactInfo, compact ? { width: '100%', flexGrow: 0, flexShrink: 0, flexBasis: 'auto', alignSelf: 'stretch', padding: 20, paddingBottom: 32, minWidth: 0, gap: 18 } : { flex: 1 }]}>
                <AnimatedPressable onPress={() => Linking.openURL(waLink('Olá! Gostaria de saber mais sobre os veículos da Lustosão.'))} style={styles.infoLine}><View style={styles.infoIcon}><FontAwesome name="whatsapp" size={20} color={BLACK} /></View><View><Text style={styles.infoLabel}>WHATSAPP</Text><Text style={styles.infoValue}>{BUSINESS.phoneLabel}</Text></View></AnimatedPressable>
                <AnimatedPressable onPress={() => Linking.openURL(BUSINESS.instagram)} style={styles.infoLine} accessibilityRole="link" accessibilityLabel="Abrir Instagram @lustosao_veiculos"><View style={styles.infoIcon}><Feather name="instagram" size={20} color={BLACK} /></View><View><Text style={styles.infoLabel}>INSTAGRAM</Text><Text style={styles.infoValue}>@lustosao_veiculos</Text></View></AnimatedPressable>
                <View style={styles.infoLine}><View style={styles.infoIcon}><Feather name="map-pin" size={20} color={BLACK} /></View><View style={{ flex: 1 }}><Text style={styles.infoLabel}>ONDE ESTAMOS</Text><Text style={styles.infoValue}>{BUSINESS.address}</Text><Text style={styles.infoSmall}>BR-230 · Jardim Vitória</Text></View></View>
                <AnimatedPressable onPress={() => Linking.openURL(POSTO_MAPS_URL)} style={styles.mapCard} accessibilityRole="link"><View style={styles.mapPattern} /><View style={styles.mapPin}><Feather name="map-pin" size={22} color={BLACK} /></View><View style={styles.mapPill}><Text style={styles.mapPillText}>ABRIR NO MAPA</Text></View></AnimatedPressable>

                <View style={[styles.infoLine, compact ? { alignItems: 'flex-start', paddingVertical: 10, minHeight: 104 } : null]}><View style={styles.infoIcon}><Feather name="clock" size={20} color={BLACK} /></View><View style={{ flex: 1, minWidth: 0, paddingBottom: 3 }}><Text style={[styles.infoLabel, compact ? { fontSize: 9, lineHeight: 14, letterSpacing: 1.0 } : null]}>HORÁRIO DE ATENDIMENTO</Text>{BUSINESS.hours.map((hour) => <Text key={hour} style={[styles.infoValue, compact ? { fontSize: 13, lineHeight: 21, flexShrink: 1 } : null]}>{hour}</Text>)}</View></View>
              </View>
            </View>
          </View>
        </View>

        <View style={[styles.footer, compact && { paddingTop: 32, paddingBottom: 20 }]}>
          <View style={[styles.container, { paddingHorizontal: compact ? 20 : 30 }]}>
            <View style={[styles.footerTop, { flexDirection: compact ? 'column' : 'row', gap: compact ? 24 : 48 }]}>
              <View style={styles.footerBrand}><View style={styles.footerLogoRow}><View style={[styles.logoFrame, styles.footerLogoFrame]}><Image source={{ uri: '/images/logo-lustosao.png' }} resizeMode="contain" style={styles.footerLogo} accessibilityLabel="Logo Lustosão Veículos" /></View></View><Text style={styles.footerTag}>Seu próximo carro começa aqui.</Text></View>
              <View style={styles.footerLinks}><Text style={styles.footerHeading}>NAVEGUE</Text>{navItems.map((item) => <AnimatedPressable key={item.id} onPress={() => goTo(item.id)}><Text style={styles.footerLink}>{item.label}</Text></AnimatedPressable>)}</View>
              <View style={styles.footerLinks}><Text style={styles.footerHeading}>FALE COM A GENTE</Text><AnimatedPressable onPress={() => Linking.openURL(waLink('Olá!'))}><Text style={styles.footerLink}>{BUSINESS.phoneLabel}</Text></AnimatedPressable><Text style={styles.footerLink}>{BUSINESS.address}</Text><View style={styles.socials}><AnimatedPressable onPress={() => Linking.openURL(BUSINESS.instagram)} accessibilityLabel="Instagram @lustosao_veiculos" style={styles.socialButton}><Feather name="instagram" size={17} color={YELLOW} /></AnimatedPressable><AnimatedPressable onPress={() => Linking.openURL(waLink('Olá!'))} accessibilityLabel="WhatsApp Lustosão Veículos" style={styles.socialButton}><FontAwesome name="whatsapp" size={17} color={YELLOW} /></AnimatedPressable></View></View>
            </View>
            <View style={[styles.footerBottom, { flexDirection: compact ? 'column' : 'row' }]}><Text style={styles.copyright}>© Lustosão Veículos · Todos os direitos reservados</Text><Text style={styles.footerCity}>MARABÁ · PARÁ</Text></View>
            <Text style={styles.footerCredit}>Nicolas Rodmann</Text>
          </View>
        </View>
      </ScrollView>

      {compact && showTop && activeSection !== 'estoque' && <AnimatedPressable onPress={() => goTo('estoque')} accessibilityRole="button" accessibilityLabel="Ver veículos em estoque" style={{ position: 'absolute', zIndex: 30, bottom: 70, alignSelf: 'center', left: '50%', transform: [{ translateX: -78 }], width: 156, height: 46, borderRadius: 23, backgroundColor: BLACK, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0 8px 24px rgba(0,0,0,.28)' } as any}>
        <Feather name="search" size={16} color={YELLOW} /><Text style={{ color: WHITE, fontWeight: '800', fontSize: 14 }}>Ver estoque</Text>
      </AnimatedPressable>}
      <EvaluateCar open={evaluating} onClose={() => setEvaluating(false)} />
      <BackToTop visible={showTop} onPress={() => smoothScrollTo(scrollRef.current, scrollY.current, 0, reduceMotion)} right={compact ? 16 : 26} bottom={(compact ? 16 : 26) + 70} />
      <AnimatedPressable onPress={() => Linking.openURL(waLink('Olá! Gostaria de falar com um vendedor da Lustosão Veículos.'))} accessibilityRole="button" accessibilityLabel="Falar pelo WhatsApp" style={[styles.floatingWhats, { right: compact ? 16 : 26, bottom: compact ? 16 : 26 }]} {...motion({ magnetic: true, ripple: 'dark' })}>
        <FontAwesome name="whatsapp" size={25} color={BLACK} />
      </AnimatedPressable>

    </View>
  );
}


type VehicleDetailRecord = {
  id: string; brand: string; model: string; year: string; mileage?: string;
  price: number; image_url: string; image_urls?: string[]; description?: string; vehicle_type?: string;
  version?: string; color?: string; fuel?: string; transmission?: string; promo_price?: number | null; options?: string[]; status?: string;
};
const salePrice = (v: { price: number; promo_price?: number | null }) => Number(v.promo_price || v.price);
const brl = (n: number) => `R$ ${Number(n).toLocaleString('pt-BR')}`;
export function VehicleDetailPage({ id }: { id: string }) {
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const compact = width < 740;
  const [vehicles, setVehicles] = useState<VehicleDetailRecord[]>(() => (stockCache as VehicleDetailRecord[]) || []);
  const [loading, setLoading] = useState(() => !stockCache);
  const [selected, setSelected] = useState(0);
  const [zoom, setZoom] = useState(false);
  const { isFavorite, toggleFavorite } = useVehicleFavorites();
  useEffect(() => {
    let live = true;
    fetch(LUSTOSAO_API_URL, { method: 'POST', headers: { 'content-type': 'application/json', apikey: LUSTOSAO_PUBLISHABLE_KEY }, body: JSON.stringify({ action: 'public_vehicles' }) })
      .then(response => { if (!response.ok) throw Error('Falha ao carregar estoque'); return response.json(); })
      .then(result => { stockCache = result.vehicles || []; if (live) setVehicles(result.vehicles || []); })
      .catch(() => { if (live) setVehicles([]); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, []);
  const backToStock = () => {
    if (Platform.OS === 'web' && window.history.state?.lx) window.history.back();
    else if (Platform.OS === 'web') navigateTo('/veiculos');
    else goToSite('/veiculos');
  };
  const openOther = (otherId: string) => { if (Platform.OS === 'web') navigateTo('/veiculos/' + encodeURIComponent(otherId)); else goToSite('/veiculos/' + encodeURIComponent(otherId)); };
  useEffect(() => { setSelected(0); }, [id]);
  const vehicle = vehicles.find(v => v.id === id);
  const photos = vehicle ? Array.from(new Set([...(vehicle.image_urls || []), vehicle.image_url].filter(Boolean))) : [];
  const gallery = photos.length ? photos : [];
  const sold = vehicle?.status === 'vendido';
  const soldPhoto = sold ? { filter: 'grayscale(100%)' } as any : undefined;
  const related = vehicles.filter(v => v.status !== 'vendido' && v.id !== id && v.brand === vehicle?.brand).slice(0, 3);
  const white = '#FFFFFF';
  const headline = vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Veículo';
  return <View style={{ flex: 1, backgroundColor: '#0A0A0A', minHeight: '100vh' as any }}>
    <ScrollView contentContainerStyle={{ paddingBottom: 80 }}>
      <View style={{ backgroundColor: '#101010', borderBottomWidth: 1, borderBottomColor: '#303030', paddingHorizontal: compact ? 18 : 38, paddingVertical: 19, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <BackButton small plain onPress={backToStock} accessibilityLabel="Voltar ao estoque de veículos" />
        <Text style={{ color: YELLOW, fontWeight: '900', fontSize: compact ? 15 : 20 }}>LUSTOSÃO VEÍCULOS</Text>
      </View>
      {loading ? <Text style={{ color: white, padding: 32, textAlign: 'center' }}>Carregando detalhes do veículo...</Text> : !vehicle ? <View style={{ padding: 35, alignItems: 'center', gap: 16 }}><Text style={{ color: white, fontSize: 24, fontWeight: '800' }}>Veículo não disponível</Text><Text style={{ color: '#BBB', textAlign: 'center' }}>Este anúncio pode ter sido removido ou desativado.</Text><GlassButton onPress={() => goToSite('/veiculos')} textStyle={styles.buttonText}>Ver estoque</GlassButton></View> :
      <Animated.View style={{ width: '100%', maxWidth: 1380, alignSelf: 'center', paddingHorizontal: compact ? 18 : 30, paddingTop: 34 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 10 }}>
          <Text accessibilityRole="header" style={{ color: white, fontSize: compact ? 36 : 54, fontWeight: '900', flex: 1 }}>{headline}</Text>
          <AnimatedPressable onPress={() => toggleFavorite(String(vehicle?.id || id))} accessibilityRole="button" accessibilityLabel={isFavorite(String(vehicle?.id || id)) ? 'Remover dos favoritos' : 'Salvar nos favoritos'} accessibilityState={{ selected: isFavorite(String(vehicle?.id || id)) }} style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: isFavorite(String(vehicle?.id || id)) ? '#C3313A' : '#555', backgroundColor: isFavorite(String(vehicle?.id || id)) ? '#251416' : '#151515' }}>
            <Feather name="heart" size={16} color={isFavorite(String(vehicle?.id || id)) ? '#F17A7F' : '#ddd'} /><Text style={{ color: white, fontWeight: '700', fontSize: 12 }}>{isFavorite(String(vehicle?.id || id)) ? 'Salvo' : 'Salvar'}</Text>
          </AnimatedPressable>
        </View>
        <Text style={{ color: '#BEBEBE', marginTop: 7 }}>{vehicle.year} · {vehicle.mileage || 'Quilometragem sob consulta'}</Text>
        <View style={{ flexDirection: compact ? 'column' : 'row', gap: 26, marginTop: 28 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <AnimatedPressable onPress={() => { if (gallery.length) setZoom(true); }} accessibilityLabel="Ampliar foto do veículo" style={{ alignItems: 'center' }}>
              <View style={{ width: '100%', maxWidth: gallery.length ? Math.round((compact ? Math.round(height * .6) : Math.min(560, Math.round(height * .66))) * 4 / 3) : undefined, borderRadius: 18, overflow: 'hidden' }}>
                {gallery.length ? <FitImage uri={gallery[selected] || vehicle.image_url} style={[{ borderRadius: 18 }, soldPhoto]} /> : <View style={{ height: compact ? Math.round(width * .62) : Math.min(460, Math.round(width * .32)), justifyContent: 'center', alignItems: 'center', gap: 12 }}><Feather name="camera-off" size={48} color="#999"/><Text style={{ color: '#CCC', fontWeight: '700' }}>Fotos em breve</Text></View>}
              {sold && <SoldStamp large={!compact} />}
              </View>
              {gallery.length > 0 && <View style={{ position: 'absolute', bottom: 16, right: 16, backgroundColor: 'rgba(0,0,0,.8)', borderRadius: 8, padding: 10, flexDirection: 'row', gap: 8, alignItems: 'center' }}><Feather name="maximize" size={15} color={white}/><Text style={{ color: white, fontSize: 12 }}>Ampliar · {selected + 1}/{gallery.length}</Text></View>}
            </AnimatedPressable>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 13 }}>
              {gallery.map((uri, index) => <AnimatedPressable key={uri + index} onPress={() => setSelected(index)} accessibilityLabel={`Ver foto ${index + 1}`} style={{ width: compact ? 74 : 104, height: compact ? 61 : 78, borderWidth: selected === index ? 3 : 1, borderColor: selected === index ? YELLOW : '#555', borderRadius: 8, overflow: 'hidden' }}><Image source={{ uri }} style={[{ width: '100%', height: '100%' }, soldPhoto]} resizeMode="cover" /></AnimatedPressable>)}
            </View>
            {gallery.length > 1 && <View style={{ flexDirection: 'row', gap: 12, marginTop: 14 }}>
              <AnimatedPressable onPress={() => setSelected((selected - 1 + gallery.length) % gallery.length)} style={{ padding: 12, backgroundColor: '#222', borderRadius: 9 }} accessibilityLabel="Foto anterior"><Feather name="chevron-left" size={22} color={white}/></AnimatedPressable>
              <AnimatedPressable onPress={() => setSelected((selected + 1) % gallery.length)} style={{ padding: 12, backgroundColor: '#222', borderRadius: 9 }} accessibilityLabel="Próxima foto"><Feather name="chevron-right" size={22} color={white}/></AnimatedPressable>
            </View>}
          </View>
          <View style={{ width: compact ? '100%' : 335, backgroundColor: '#181818', padding: 23, borderRadius: 18, alignSelf: 'flex-start', borderWidth: 1, borderColor: '#333' }}>
            <Text style={{ color: '#BABABA', fontSize: 12 }}>{sold ? 'VENDIDO · VALOR ANUNCIADO' : 'VALOR DO VEÍCULO'}</Text>
            {vehicle.status === 'reservado' && <View style={{ alignSelf: 'flex-start', backgroundColor: YELLOW, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, marginTop: 10 }}><Text style={{ color: BLACK, fontWeight: '800', fontSize: 11 }}>RESERVADO · consulte disponibilidade</Text></View>}
            {vehicle.promo_price ? <Text style={{ color: '#9A9A9A', textDecorationLine: 'line-through', marginTop: 8 }}>{brl(vehicle.price)}</Text> : null}
            <Text style={{ color: YELLOW, fontSize: compact ? 23 : 34, fontWeight: '900', marginTop: vehicle.promo_price ? 0 : 6 }}>{vehicle.description?.includes('DEMONSTRAÇÃO — NÃO ESTÁ À VENDA') ? 'EXEMPLO · NÃO À VENDA' : brl(salePrice(vehicle))}</Text>
            {([['Marca', vehicle.brand], ['Modelo', vehicle.model], ['Versão', vehicle.version], ['Ano', vehicle.year], ['Quilometragem', vehicle.mileage || 'Sob consulta'], ['Câmbio', vehicle.transmission], ['Combustível', vehicle.fuel], ['Cor', vehicle.color], ['Tipo', vehicle.vehicle_type || 'Sob consulta']] as [string, string | undefined][]).filter(([, value]) => !!value).map(([label, value]) => <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#333' }}><Text style={{ color: '#AFAFAF' }}>{label}</Text><Text style={{ color: white, fontWeight: '700', flexShrink: 1, textAlign: 'right' }}>{value}</Text></View>)}
            {sold ? <GlassButton textStyle={styles.buttonText} onPress={() => Linking.openURL(waLink(`Olá! Vi que o ${headline} já foi vendido. Vocês têm algum veículo parecido disponível?`))} style={{ marginTop: 20 }}>Consultar similares no WhatsApp</GlassButton> : vehicle.description?.includes('DEMONSTRAÇÃO — NÃO ESTÁ À VENDA') ? <Text style={{ color: '#BDBDBD', marginTop: 20, lineHeight: 22 }}>Anúncio criado apenas para visualizar o funcionamento da página. O veículo não faz parte do estoque disponível.</Text> : <><GlassButton textStyle={styles.buttonText} onPress={() => Linking.openURL(waLink(`Olá! Tenho interesse no ${headline} ${vehicle.year}, anunciado por ${brl(salePrice(vehicle))}. Link: https://lustosao.vercel.app/veiculos/${encodeURIComponent(vehicle.id)}`))} style={{ marginTop: 20 }}>Tenho interesse no WhatsApp</GlassButton><Text style={{ color: '#AAA', fontSize: 11, lineHeight: 17, marginTop: 11, textAlign: 'center' }}>Financiamento sujeito à análise de crédito e às condições da instituição financeira. Consulte a equipe sobre as opções para este veículo.</Text></>}
          </View>
        </View>
        {!!vehicle.options?.length && <View style={{ marginTop: 32, borderTopWidth: 1, borderTopColor: '#333', paddingTop: 25 }}><Text style={{ color: white, fontSize: 24, fontWeight: '800' }}>Opcionais</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>{vehicle.options.map(o => <View key={o} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderColor: '#3A3A3A', borderRadius: 999, paddingHorizontal: 13, paddingVertical: 8 }}><Feather name="check" size={14} color={YELLOW} /><Text style={{ color: '#E5E5E5', fontSize: 13 }}>{o}</Text></View>)}</View></View>}
        {!!vehicle.description && <View style={{ marginTop: 32, borderTopWidth: 1, borderTopColor: '#333', paddingTop: 25 }}><Text style={{ color: white, fontSize: 24, fontWeight: '800' }}>Sobre este veículo</Text><Text style={{ color: '#D2D2D2', lineHeight: 26, marginTop: 12 }}>{vehicle.description}</Text></View>}
        {related.length > 0 && <View style={{ marginTop: 44 }}><Text style={{ color: white, fontSize: 24, fontWeight: '800', marginBottom: 20 }}>Outros veículos da marca</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 15 }}>{related.map(v => <AnimatedPressable key={v.id} onPress={() => openOther(v.id)} style={{ width: compact ? '100%' : '31%', backgroundColor: '#202020', borderRadius: 13, overflow: 'hidden' }}>{v.image_url ? <Image source={{ uri: v.image_url }} style={{ width: '100%', height: 170 }}/> : <View style={{ height: 170, justifyContent: 'center', alignItems: 'center' }}><Feather name="camera-off" size={28} color="#AAA"/></View>}<View style={{ padding: 15 }}><Text style={{ color: white, fontWeight: '800', fontSize: 17 }}>{v.brand} {v.model}</Text><Text style={{ color: YELLOW, fontWeight: '800', marginTop: 8 }}>{brl(salePrice(v))}</Text></View></AnimatedPressable>)}</View></View>}
      </Animated.View>}
    </ScrollView>
    <Modal visible={zoom && !!vehicle} transparent animationType="fade" onRequestClose={() => setZoom(false)}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.96)', justifyContent: 'center', alignItems: 'center', padding: 15 }}>
        {gallery.length > 0 && (sold ? <div style={{ position: 'relative', maxWidth: '100%' }}>
          <img src={gallery[selected]} alt={headline} style={{ display: 'block', maxWidth: '100%', maxHeight: Math.min(height * .78, 820), filter: 'grayscale(100%)' }} />
          <SoldStamp large={!compact} />
        </div> : <Image source={{ uri: gallery[selected] }} resizeMode="contain" style={{ width: '100%', height: Math.min(height * .78, 820) }}/>)}

        <AnimatedPressable onPress={() => setZoom(false)} accessibilityLabel="Fechar foto" style={{ position: 'absolute', top: 22, right: 22, padding: 13, backgroundColor: '#272727', borderRadius: 30 }}><Feather name="x" size={25} color={white}/></AnimatedPressable>
        {gallery.length > 1 && <View style={{ flexDirection: 'row', gap: 40, position: 'absolute', bottom: 25 }}><AnimatedPressable onPress={() => setSelected((selected - 1 + gallery.length) % gallery.length)}><Feather name="chevron-left" size={36} color={white}/></AnimatedPressable><Text style={{ color: white, alignSelf: 'center' }}>{selected + 1}/{gallery.length}</Text><AnimatedPressable onPress={() => setSelected((selected + 1) % gallery.length)}><Feather name="chevron-right" size={36} color={white}/></AnimatedPressable></View>}
      </View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  footerCredit: { width: '100%', fontFamily: 'Satoshi, Arial, sans-serif', color: '#999999', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 24 },

  app: { flex: 1, backgroundColor: BLACK },
  header: { position: 'absolute', left: 0, right: 0, top: 0, zIndex: 20, backgroundColor: 'rgba(10,10,10,0.18)' },
  headerSolid: { backgroundColor: 'rgba(10,10,10,0.92)' },
  headerInner: { height: 88, width: '100%', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandLockup: { flexDirection: 'row', alignItems: 'center' },
  logoFrame: { width: 184, height: 62, alignItems: 'flex-start', justifyContent: 'center' },
  headerLogo: { width: 166, height: 52 },
  headerLogoCompact: { width: 136, height: 44 },
  footerLogoFrame: { width: 174, height: 58 },
  footerLogo: { width: 156, height: 48, tintColor: WHITE },
  navRow: { flexDirection: 'row', alignItems: 'center', gap: 22 },
  navButton: { paddingVertical: 12 },
  navText: { color: 'rgba(255,255,255,0.82)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '500', fontSize: 13 },
  backToServices: { height: 42, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.24)', flexDirection: 'row', alignItems: 'center', gap: 8 },
  backToServicesPressed: { backgroundColor: 'rgba(255,193,7,0.14)', borderColor: 'rgba(255,193,7,0.72)' },
  backToServicesText: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 13 },
  buttonText: { fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400' },
  hero: { width: '100%', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#111111' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.44)' },
  heroContent: { width: '100%', alignSelf: 'center', flex: 1, justifyContent: 'center', paddingBottom: 42 },
  heroEyebrow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  heroEyebrowText: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 11, letterSpacing: 2 },
  heroTitle: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', letterSpacing: 0 },
  yellowText: { color: YELLOW },
  heroLead: { color: 'rgba(255,255,255,0.84)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', lineHeight: 26, marginTop: 16 },
  heroActions: { gap: 13, marginTop: 24 },
  section: { paddingVertical: 84 },
  sectionCompact: { paddingVertical: 36 },
  sectionHeaderCompact: { gap: 14, marginBottom: 20 },
  lightSection: { backgroundColor: WHITE },
  darkSection: { backgroundColor: BLACK },
  container: { width: '100%', maxWidth, alignSelf: 'center' },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 26, marginBottom: 28, flexWrap: 'wrap' },
  kicker: { fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', color: BLACK, fontSize: 10, letterSpacing: 1.8, marginBottom: 9 },
  sectionTitle: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', letterSpacing: 0 },
  whiteTitle: { color: WHITE },
  sectionIntro: { color: '#626262', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 14, lineHeight: 23 },
  darkIntro: { color: 'rgba(255,255,255,0.67)' },
  filtersRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  filterChip: { borderRadius: 999, paddingHorizontal: 15, paddingVertical: 9, backgroundColor: '#EBEBE8' },
  filterActive: { backgroundColor: BLACK },
  filterText: { color: '#565656', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '600', fontSize: 12 },
  filterTextActive: { color: WHITE },
  sampleNote: { color: '#7A7A7A', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 11, marginLeft: 'auto' },
  vehicleGrid: { gap: 18, alignItems: 'stretch', flexWrap: 'wrap' },
  stockDisclaimer: { color: 'rgba(10,10,10,0.72)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 11, marginTop: 16 },
  galleryGrid: { overflow: 'hidden' },
  galleryTrack: { flexDirection: 'row' },
  galleryTile: { borderRadius: 0, overflow: 'hidden', backgroundColor: '#242424', position: 'relative' },
  galleryImage: { width: '100%', height: '100%' },
  galleryShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.28)' },
  galleryCaption: { position: 'absolute', left: 18, bottom: 18 },
  galleryCaptionMain: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 22 },
  galleryCaptionSub: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 9, letterSpacing: 1.8, marginTop: 4 },
  photoNotice: { color: 'rgba(255,255,255,0.4)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 10, marginTop: 14 },
  benefitGrid: { gap: 12, flexWrap: 'wrap' },
  benefitCard: { flex: 1, minHeight: 215, backgroundColor: BLACK, padding: 22, borderRadius: 20 },
  benefitIcon: { height: 44, width: 44, borderRadius: 15, backgroundColor: YELLOW, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  benefitTitle: { fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 15, color: WHITE, marginBottom: 9 },
  benefitBody: { fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 13, lineHeight: 21, color: 'rgba(255,255,255,0.72)' },
  aboutLayout: { flexDirection: 'row', alignItems: 'center', gap: 56 },
  aboutImageWrap: { borderRadius: 0, overflow: 'hidden', backgroundColor: '#252525', position: 'relative' },
  aboutImage: { width: '100%', height: '100%' },
  aboutImageTag: { position: 'absolute', left: 16, bottom: 16, borderRadius: 12, backgroundColor: YELLOW, paddingHorizontal: 14, paddingVertical: 9 },
  aboutImageTagText: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 9, letterSpacing: 1.4 },
  aboutTextCol: { flex: 1, paddingVertical: 20 },
  aboutPoints: { gap: 13, marginTop: 24 },
  aboutPoint: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  aboutPointText: { color: 'rgba(255,255,255,0.86)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '500', fontSize: 13 },
  testimonialSection: { backgroundColor: WHITE, paddingVertical: 84 },
  reviewGrid: { width: '100%', maxWidth: 1080, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16, marginTop: 28 },
  reviewGridCompact: { flexDirection: 'column' },
  customerReviewCard: { flexBasis: '31%', flexGrow: 1, maxWidth: 350, minHeight: 190, padding: 22, borderRadius: 18, backgroundColor: '#22252A' },
  customerReviewCardCompact: { width: '100%', maxWidth: '100%' },
  customerReviewStars: { flexDirection: 'row', gap: 3, marginBottom: 15 },
  customerReviewComment: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '600', fontSize: 17, lineHeight: 25, flexGrow: 1 },
  customerReviewName: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 14, marginTop: 18 },
  customerReviewSource: { color: 'rgba(255,255,255,0.55)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 9, letterSpacing: 1.1, marginTop: 5 },
  testimonialCard: { width: '100%', maxWidth: 730, padding: 30, marginTop: 26, borderRadius: 24, backgroundColor: BLACK, alignItems: 'center' },
  testimonialQuote: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', textAlign: 'center', maxWidth: 610 },
  testimonialNote: { color: 'rgba(255,255,255,0.72)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 11, marginTop: 10, textAlign: 'center' },
  reviewActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 22 },
  stockGrid: { flexWrap: 'wrap', gap: 18, justifyContent: 'center' },
  publicVehicleCard: { minWidth: 260, maxWidth: 360, overflow: 'hidden', backgroundColor: WHITE, borderRadius: 18 },
  publicVehicleImage: { width: '100%', height: 210, backgroundColor: '#E5E5E5' },
  publicVehicleBody: { padding: 17 },
  publicVehicleBrand: { color: '#777', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 10, letterSpacing: 1.2, textTransform: 'uppercase' },
  publicVehicleModel: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900', fontSize: 21, marginTop: 4 },
  publicVehicleMeta: { color: '#555', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 12, marginTop: 9 },
  publicVehiclePrice: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900', fontSize: 23, marginTop: 12 },
  publicVehicleDescription: { color: '#555', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 13, lineHeight: 19, marginTop: 8 },
  stockMore: { ...buttonShape, minHeight: 56, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: YELLOW, alignSelf: 'center' },
  stockMoreText: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 13 },
  stockInquiryCard: { width: '100%', minHeight: 250, padding: 28, borderRadius: 22, backgroundColor: BLACK, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  stockInquiryIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  stockInquiryTitle: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900', fontSize: 23, textAlign: 'center' },
  stockInquiryText: { maxWidth: 520, color: 'rgba(255,255,255,0.74)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 14, lineHeight: 22, textAlign: 'center', marginTop: 8 },
  contactGrid: { gap: 24, alignItems: 'stretch' },
  contactCard: { backgroundColor: BLACK, borderRadius: 22, padding: 24 },
  contactHeading: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '900', fontStyle: 'italic', fontSize: 28 },
  contactSub: { color: 'rgba(255,255,255,0.72)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 12, marginTop: 5, marginBottom: 22 },
  inputLabel: { color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 11, marginBottom: 6, marginTop: 11 },
  input: { minHeight: 46, borderRadius: 12, backgroundColor: '#242424', paddingHorizontal: 13, color: WHITE, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 13 },
  textArea: { minHeight: 88, paddingTop: 12, textAlignVertical: 'top', marginBottom: 18 },
  contactInfo: { backgroundColor: YELLOW, borderRadius: 22, padding: 24, justifyContent: 'flex-start', gap: 12 },
  infoLine: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 5 },
  infoIcon: { width: 42, height: 42, borderRadius: 15, backgroundColor: 'rgba(10,10,10,0.08)', alignItems: 'center', justifyContent: 'center' },
  infoLabel: { fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 9, letterSpacing: 1.5, color: 'rgba(10,10,10,0.58)', marginBottom: 4 },
  infoValue: { fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 14, color: BLACK, marginTop: 2 },
  infoSmall: { fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 11, color: 'rgba(10,10,10,0.62)', marginTop: 4 },
  mapCard: { height: 155, borderRadius: 17, overflow: 'hidden', backgroundColor: '#D9D4C0', alignItems: 'center', justifyContent: 'center', position: 'relative', marginTop: 17 },
  mapPattern: { ...StyleSheet.absoluteFillObject, opacity: 0.75, backgroundColor: '#E4E0D0' },
  mapPin: { height: 48, width: 48, borderRadius: 24, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center' },
  mapPill: { position: 'absolute', bottom: 11, right: 11, flexDirection: 'row', gap: 7, alignItems: 'center', backgroundColor: WHITE, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  mapPillText: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 8, letterSpacing: 0.8 },
  footer: { backgroundColor: BLACK, paddingTop: 60, paddingBottom: 24 },
  footerTop: { gap: 48, justifyContent: 'space-between' },
  footerBrand: { minWidth: 230 },
  footerLogoRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  footerTag: { color: 'rgba(255,255,255,0.56)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 12, marginTop: 16 },
  footerLinks: { gap: 11, maxWidth: 300 },
  footerHeading: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 10, letterSpacing: 1.6, marginBottom: 3 },
  footerLink: { color: 'rgba(255,255,255,0.76)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 12, lineHeight: 19 },
  socials: { flexDirection: 'row', gap: 9, marginTop: 6 },
  socialButton: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  footerBottom: { justifyContent: 'space-between', gap: 10, marginTop: 36 },
  copyright: { color: 'rgba(255,255,255,0.48)', fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '400', fontSize: 10 },
  footerCity: { color: YELLOW, fontFamily: 'Satoshi, Arial, sans-serif', fontWeight: '700', fontSize: 9, letterSpacing: 1.3 },
  floatingWhats: { position: 'absolute', zIndex: 30, width: 56, height: 56, borderRadius: 28, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center', shadowColor: YELLOW, shadowOpacity: 0.45, shadowRadius: 18, shadowOffset: { width: 0, height: 4 }, elevation: 9 },
  lightbox: { flex: 1, backgroundColor: 'rgba(0,0,0,0.94)', alignItems: 'center', justifyContent: 'center' },
  lightboxImage: { borderRadius: 0 },
  lightboxClose: { position: 'absolute', top: 50, right: 24, height: 44, width: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
});


