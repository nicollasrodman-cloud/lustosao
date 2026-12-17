import React, { useEffect, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { Feather, FontAwesome } from '@expo/vector-icons';
import { GlassView } from 'expo-glass-effect';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { AnimatedPressable } from './AnimatedPressable';
import { BackButton } from './BackButton';
import { motion } from '../web/motion';

const YELLOW = '#FFC107';
const WHITE = '#FFFFFF';

export type NavItem = { label: string; id: string };
const GROUP_LINKS = [
  { label: 'Grupo Lustosão', hint: 'Página inicial', path: '/', icon: 'home' as const },
  { label: 'Supermercado', hint: 'Mix Lustosão', path: '/supermercado', icon: 'shopping-cart' as const },
  { label: 'Posto Lustosão', hint: 'Combustível e conveniência', path: '/postos', icon: 'droplet' as const },
  { label: 'Posto 2000', hint: 'Segunda unidade', path: '/postos/2000', icon: 'map-pin' as const },
  { label: 'Transportadora', hint: 'Lustosão Empresas', path: '/transportadora', icon: 'truck' as const },
];

// Desktop "liquid glass": expo-glass-effect renders native glass on iOS; on the web it is a plain
// view, so the same look is rebuilt with backdrop blur, saturation and a light inner edge.
const webGlass = (solid: boolean): ViewStyle => (Platform.OS === 'web' ? ({
  backdropFilter: `blur(${solid ? 24 : 18}px) saturate(${solid ? 180 : 160}%)`,
  WebkitBackdropFilter: `blur(${solid ? 24 : 18}px) saturate(${solid ? 180 : 160}%)`,
  boxShadow: solid ? 'inset 0 1px 0 rgba(255,255,255,.16), inset 0 -1px 0 rgba(255,255,255,.04), 0 18px 40px -16px rgba(0,0,0,.7)' : 'inset 0 1px 0 rgba(255,255,255,.14), 0 10px 30px -14px rgba(0,0,0,.5)',
  transition: 'background-color .35s ease, box-shadow .35s ease, height .35s cubic-bezier(.22,1,.36,1)',
} as ViewStyle) : {});

type Props = {
  compact: boolean; solid: boolean; maxWidth: number; navItems: NavItem[]; activeId?: string;
  onNavigate: (id: string) => void; onVisit: (path: string) => void; onWhatsApp: () => void;
};

export function GlassHeader({ compact, solid, maxWidth, navItems, activeId, onNavigate, onVisit, onWhatsApp }: Props) {
  const reduceMotion = useReducedMotion();
  const { width, height: screenHeight } = useWindowDimensions();
  // Desktop dropdown sits under the "Grupo" trigger, just left of the WhatsApp button.
  const panelRight = Math.max(0, (width - maxWidth) / 2) + 28 + 140;
  const [menu, setMenu] = useState<'none' | 'group' | 'mobile'>('none');
  const open = useSharedValue(0);
  useEffect(() => {
    const target = menu === 'none' ? 0 : 1;
    open.value = reduceMotion ? target : withTiming(target, { duration: target ? 220 : 160, easing: Easing.out(Easing.cubic) });
  }, [menu, open, reduceMotion]);
  useEffect(() => {
    if (Platform.OS !== 'web' || menu === 'none') return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenu('none'); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menu]);

  const panelStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, open.value),
    transform: [{ translateY: (1 - open.value) * -8 }],
  }));
  const close = () => setMenu('none');
  const height = compact ? 58 : 64;
  const gapTop = compact ? 8 : 14;
  // Sliding glass pill under the active section link.
  const [links, setLinks] = useState<Record<string, { x: number; w: number }>>({});
  const pillX = useSharedValue(0); const pillW = useSharedValue(0); const pillO = useSharedValue(0);
  useEffect(() => {
    const l = activeId ? links[activeId] : undefined;
    if (!l) { pillO.value = withTiming(0, { duration: 180 }); return; }
    const first = pillW.value === 0;
    const spring = { damping: 18, stiffness: 190, mass: 0.7 };
    pillX.value = first || reduceMotion ? l.x : withSpring(l.x, spring);
    pillW.value = first || reduceMotion ? l.w : withSpring(l.w, spring);
    pillO.value = withTiming(1, { duration: 200 });
  }, [activeId, links, reduceMotion]);
  const pillStyle = useAnimatedStyle(() => ({ opacity: pillO.value, width: pillW.value, transform: [{ translateX: pillX.value }] }));
  const entries = menu === 'mobile'
    // Phone menu: only this site's own sections, no links to the other group companies.
    ? navItems.map((item) => ({ key: item.id, label: item.label, hint: '', icon: 'chevron-right' as const, run: () => onNavigate(item.id), active: activeId === item.id }))
    : GROUP_LINKS.map((link) => ({ key: link.path, label: link.label, hint: link.hint, icon: link.icon, run: () => onVisit(link.path) }));

  return (
    <View style={[styles.wrap, { paddingTop: gapTop, paddingHorizontal: compact ? 10 : 20 }]} pointerEvents="box-none">
      {menu !== 'none' && <Pressable accessibilityLabel="Fechar menu" onPress={close} style={[StyleSheet.absoluteFill, { height: 4000 }]} />}
      <GlassView glassEffectStyle="regular" colorScheme="dark" tintColor="rgba(10,10,10,0.4)"
        style={[styles.bar, { height, maxWidth: maxWidth - (compact ? 0 : 40), borderRadius: compact ? 20 : 999, backgroundColor: solid ? 'rgba(14,14,14,0.74)' : 'rgba(14,14,14,0.6)' }, webGlass(solid)]}>
        <View style={[styles.inner, { paddingLeft: compact ? 12 : 22, paddingRight: compact ? 6 : 8 }]}>
          <View style={styles.left}>
            <BackButton small plain onPress={() => onVisit('/')} accessibilityLabel="Voltar à página inicial" />
            {!compact && <AnimatedPressable pressDepth={0} onPress={() => onNavigate('inicio')} accessibilityRole="link" accessibilityLabel="Lustosão Veículos, ir ao início">
              <Image source={{ uri: '/images/logo-lustosao-veiculos-branca.png' }} resizeMode="contain" style={{ width: 150, height: 48 }} />
            </AnimatedPressable>}
          </View>
          {/* Phone: logo centered in the bar. */}
          {compact && <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
            <AnimatedPressable pressDepth={0} onPress={() => onNavigate('inicio')} accessibilityRole="link" accessibilityLabel="Lustosão Veículos, ir ao início">
              <Image source={{ uri: '/images/logo-lustosao-veiculos-branca.png' }} resizeMode="contain" style={{ width: 118, height: 40 }} />
            </AnimatedPressable>
          </View>}
          {!compact && <View style={styles.nav} accessibilityRole={'navigation' as any}>
            <Animated.View pointerEvents="none" style={[styles.pill, pillStyle]} />
            {navItems.map((item) => (
              <AnimatedPressable pressDepth={0} key={item.id} onLayout={(e) => { const { x, width: w } = e.nativeEvent.layout; setLinks((old) => (old[item.id]?.x === x && old[item.id]?.w === w ? old : { ...old, [item.id]: { x, w } })); }} onPress={() => onNavigate(item.id)} accessibilityRole="link" accessibilityState={{ selected: activeId === item.id }} aria-current={activeId === item.id ? 'location' : undefined}
                style={styles.navLink} {...motion({ hover: 'fade' })}>
                <Text style={[styles.navText, activeId === item.id && styles.navTextActive]}>{item.label}</Text>
              </AnimatedPressable>
            ))}
            <AnimatedPressable pressDepth={0} onPress={() => setMenu((value) => (value === 'group' ? 'none' : 'group'))} accessibilityRole="button" accessibilityState={{ expanded: menu === 'group' }} accessibilityLabel="Empresas do grupo" style={[styles.navLink, { flexDirection: 'row', alignItems: 'center', gap: 6 }]} {...motion({ navlink: true })}>
              <Text style={styles.navText}>Grupo</Text>
              <Chevron open={open} active={menu === 'group'} />
            </AnimatedPressable>
          </View>}
          <View style={styles.right}>
            {!compact && <AnimatedPressable pressDepth={0} onPress={onWhatsApp} accessibilityRole="button" accessibilityLabel="Falar com um vendedor no WhatsApp" style={styles.cta} {...motion({ hover: 'fade' })}>
              <FontAwesome name="whatsapp" size={17} color="#0A0A0A" /><Text style={styles.ctaText}>Falar com vendedor</Text>
            </AnimatedPressable>}
            {compact && <AnimatedPressable pressDepth={0} onPress={() => setMenu((value) => (value === 'mobile' ? 'none' : 'mobile'))} accessibilityRole="button" accessibilityState={{ expanded: menu === 'mobile' }} accessibilityLabel={menu === 'mobile' ? 'Fechar menu' : 'Abrir menu'} style={styles.menuButton} {...motion({ hover: 'fade' })}>
              <Feather name={menu === 'mobile' ? 'x' : 'menu'} size={22} color={WHITE} />
            </AnimatedPressable>}
          </View>
        </View>
      </GlassView>
      <Animated.View pointerEvents={menu === 'none' ? 'none' : 'auto'} style={[styles.panel, compact ? [styles.panelMobile, { maxHeight: screenHeight - height - 24, overflow: Platform.OS === 'web' ? ('auto' as any) : 'hidden' }] : [styles.panelDesktop, { right: panelRight }], { top: height + gapTop + 8, transformOrigin: 'top right' } as any, webGlass(true), panelStyle]}>
        {entries.map((entry, index) => (
          <MenuRow key={entry.key} index={index} open={open} label={entry.label} hint={entry.hint} icon={entry.icon} active={'active' in entry && !!entry.active} onPress={() => { close(); entry.run(); }} divider={false} />
        ))}
      </Animated.View>
    </View>
  );
}

function Chevron({ open, active }: { open: SharedValue<number>; active: boolean }) {
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${(active ? open.value : 0) * 180}deg` }] }));
  return <Animated.View style={style}><Feather name="chevron-down" size={16} color={YELLOW} /></Animated.View>;
}

function MenuRow({ index, open, label, hint, icon, onPress, divider, active }: {
  active: boolean; index: number; open: SharedValue<number>; label: string; hint: string; icon: React.ComponentProps<typeof Feather>['name']; onPress: () => void; divider: boolean;
}) {
  // Stagger: each row starts a little after the previous one.
  const style = useAnimatedStyle(() => {
    const local = interpolate(open.value, [index * 0.06, Math.min(1, index * 0.06 + 0.55)], [0, 1], 'clamp');
    return { opacity: local, transform: [{ translateX: (1 - local) * 14 }] };
  });
  return (
    <Animated.View style={[style, divider ? { borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.12)', paddingBottom: 6, marginBottom: 6 } : null]}>
      <AnimatedPressable pressDepth={0} onPress={onPress} accessibilityRole="link" accessibilityState={{ selected: active }} style={[styles.row, active && { backgroundColor: 'rgba(255,193,7,0.14)' }]} {...motion({ hover: 'tint' })}>
        <View style={styles.rowIcon}><Feather name={icon} size={16} color={YELLOW} /></View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowLabel, active && { color: YELLOW }]}>{label}</Text>
          {!!hint && <Text style={styles.rowHint}>{hint}</Text>}
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
}

const font = 'Satoshi, Arial, sans-serif';
const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, top: 0, zIndex: 40 },
  bar: { width: '100%', alignSelf: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', justifyContent: 'center', overflow: 'hidden' },
  inner: { width: '100%', height: '100%', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  left: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 2, position: 'relative' },
  pill: { position: 'absolute', left: 0, top: 6, bottom: 6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', ...(Platform.OS === 'web' ? { boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22), 0 4px 14px -6px rgba(0,0,0,.6)', backdropFilter: 'blur(8px)' } : {}) } as any,
  navLink: { minHeight: 44, paddingHorizontal: 15, justifyContent: 'center' },
  navText: { color: 'rgba(255,255,255,0.88)', fontFamily: font, fontWeight: '600', fontSize: 14 },
  navTextActive: { color: WHITE },
  right: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cta: { minHeight: 46, ...(Platform.OS === 'web' ? { boxShadow: 'inset 0 1px 0 rgba(255,255,255,.5), 0 8px 22px -8px rgba(255,193,7,.6)' } : {}), paddingHorizontal: 18, borderRadius: 999, backgroundColor: YELLOW, flexDirection: 'row', alignItems: 'center', gap: 8 },
  ctaText: { color: '#0A0A0A', fontFamily: font, fontWeight: '800', fontSize: 14 },
  menuButton: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  panel: { position: 'absolute', padding: 8, borderRadius: 18, backgroundColor: 'rgba(16,16,16,0.97)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  panelDesktop: { width: 300 },
  panelMobile: { left: 12, right: 12 },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12 },
  rowIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: 'rgba(255,193,7,0.1)', alignItems: 'center', justifyContent: 'center' },
  rowLabel: { color: WHITE, fontFamily: font, fontWeight: '700', fontSize: 14 },
  rowHint: { color: 'rgba(255,255,255,0.55)', fontFamily: font, fontSize: 12, marginTop: 1 },
});
