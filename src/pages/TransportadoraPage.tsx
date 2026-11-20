import React, { useEffect, useRef, useState } from 'react';
import { Image, Linking, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Feather } from '@expo/vector-icons';

const BLACK = '#0A0A0A';
const YELLOW = '#FFC107';
const WHITE = '#FFFFFF';
const WHATSAPP = 'https://wa.me/5594991320060?text=Ol%C3%A1!%20Gostaria%20de%20conhecer%20as%20solu%C3%A7%C3%B5es%20da%20Lustos%C3%A3o%20Empresas.';

function visit(path: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign(path);
  else Linking.openURL(path);
}

function Truck3DViewer({ compact }: { compact: boolean }) {
  const hostRef = useRef<any>(null);
  const [message, setMessage] = useState('Carregando o modelo 3D…');

  useEffect(() => {
    if (Platform.OS !== 'web' || !hostRef.current) return;
    let disposed = false;
    let animationFrame = 0;
    let renderer: any;
    let scene: any;
    let resizeObserver: ResizeObserver | undefined;
    let pointerDown = false;
    let lastX = 0;
    let rotationVelocity = 0;

    const start = async () => {
      try {
        const loadModule = new Function('url', 'return import(url)') as (url: string) => Promise<any>;
        const THREE = await loadModule('https://esm.sh/three@0.180.0');
        if (disposed || !hostRef.current) return;

        const host = hostRef.current as HTMLElement;
        scene = new THREE.Scene();
        scene.background = new THREE.Color('#ffffff');
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(host.clientWidth, host.clientHeight);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        renderer.domElement.style.display = 'block';
        renderer.domElement.style.touchAction = 'none';
        renderer.domElement.style.cursor = 'grab';
        host.appendChild(renderer.domElement);

        const camera = new THREE.PerspectiveCamera(34, host.clientWidth / host.clientHeight, 0.1, 100);
        camera.position.set(13.5, 8, 15.5);
        camera.lookAt(0, 1.45, 0);
        scene.add(new THREE.HemisphereLight(0xffffff, 0xb3b3b3, 2.1));
        const keyLight = new THREE.DirectionalLight(0xffffff, 3.1);
        keyLight.position.set(7, 13, 8);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(2048, 2048);
        keyLight.shadow.camera.left = -13;
        keyLight.shadow.camera.right = 13;
        keyLight.shadow.camera.top = 13;
        keyLight.shadow.camera.bottom = -13;
        scene.add(keyLight);
        const fillLight = new THREE.DirectionalLight(0xffffff, 1.25);
        fillLight.position.set(-8, 6, -8);
        scene.add(fillLight);

        const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92 }));
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.08;
        ground.receiveShadow = true;
        scene.add(ground);

        const platform = new THREE.Group();
        const base = new THREE.Mesh(new THREE.CylinderGeometry(8.7, 8.7, 0.34, 96), new THREE.MeshStandardMaterial({ color: '#e7e7e7', metalness: 0.22, roughness: 0.42 }));
        base.position.y = 0.17;
        base.receiveShadow = true;
        platform.add(base);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(8.46, 8.46, 0.11, 96), new THREE.MeshStandardMaterial({ color: '#fafafa', metalness: 0.12, roughness: 0.38 }));
        top.position.y = 0.39;
        top.receiveShadow = true;
        platform.add(top);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(8.48, 0.035, 10, 96), new THREE.MeshStandardMaterial({ color: '#c7c7c7', metalness: 0.35, roughness: 0.35 }));
        rim.rotation.x = Math.PI / 2;
        rim.position.y = 0.45;
        platform.add(rim);
        scene.add(platform);

        const vehicle = new THREE.Group();
        vehicle.position.y = 0.46;
        scene.add(vehicle);
        const material = (color: string, metalness = 0, roughness = 0.58) => new THREE.MeshStandardMaterial({ color, metalness, roughness });
        const white = material('#f3f3f0', 0.06, 0.32);
        const whiteDark = material('#dededb', 0.08, 0.42);
        const glass = new THREE.MeshPhysicalMaterial({ color: '#1c2e3c', roughness: 0.18, metalness: 0.18, clearcoat: 0.8 });
        const rubber = material('#18191b', 0.02, 0.88);
        const chrome = material('#e2e5e5', 0.42, 0.24);
        const darkMetal = material('#34383b', 0.45, 0.46);
        const orange = material('#ed8a1b', 0.04, 0.44);
        const red = material('#b32432', 0.06, 0.4);
        const box = (parent: any, size: number[], pos: number[], mat: any) => {
          const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
          mesh.position.set(...pos);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          parent.add(mesh);
          return mesh;
        };

        // Chassis, tank support and stainless tanker.
        box(vehicle, [12.7, 0.36, 1.55], [-1.0, 1.14, 0], darkMetal);
        box(vehicle, [8.4, 0.25, 2.02], [-3.2, 1.52, 0], darkMetal);
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.34, 1.34, 8.55, 48, 1, false), chrome);
        tank.rotation.z = Math.PI / 2;
        tank.position.set(-3.12, 2.78, 0);
        tank.castShadow = true;
        tank.receiveShadow = true;
        vehicle.add(tank);
        const capMaterial = material('#eef0f0', 0.36, 0.28);
        [-7.4, 1.16].forEach((x) => {
          const cap = new THREE.Mesh(new THREE.SphereGeometry(1.34, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), capMaterial);
          cap.rotation.z = x < 0 ? Math.PI / 2 : -Math.PI / 2;
          cap.position.set(x, 2.78, 0);
          cap.scale.set(1, 1, 1);
          cap.castShadow = true;
          vehicle.add(cap);
        });
        [-6.4, -4.9, -3.25, -1.6, 0.05].forEach((x) => {
          const hoop = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.035, 10, 48), chrome);
          hoop.rotation.y = Math.PI / 2;
          hoop.position.set(x, 2.78, 0);
          vehicle.add(hoop);
        });
        box(vehicle, [0.18, 0.85, 0.18], [-5.9, 1.8, 0.88], chrome);
        box(vehicle, [0.18, 0.85, 0.18], [-1.05, 1.8, -0.88], chrome);
        // A clean decal sits directly on the tank side.
        if (typeof document !== 'undefined') {
          const decal = document.createElement('canvas');
          decal.width = 1024;
          decal.height = 220;
          const ctx = decal.getContext('2d');
          if (ctx) {
            ctx.fillStyle = 'rgba(255,255,255,0.92)';
            ctx.fillRect(0, 0, decal.width, decal.height);
            ctx.fillStyle = '#ed8a1b';
            ctx.fillRect(50, 44, 20, 132);
            ctx.fillRect(82, 74, 20, 102);
            ctx.fillRect(114, 104, 20, 72);
            ctx.fillStyle = '#24272a';
            ctx.font = 'italic 700 112px Arial';
            ctx.fillText('LUSTOSÃO', 175, 148);
            const decalTexture = new THREE.CanvasTexture(decal);
            decalTexture.colorSpace = THREE.SRGBColorSpace;
            const decalMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 0.72), new THREE.MeshBasicMaterial({ map: decalTexture, transparent: true, side: THREE.DoubleSide }));
            decalMesh.position.set(-3.1, 2.8, 1.31);
            vehicle.add(decalMesh);
          }
        }
        // Tractor cab, windshield, doors and front details.
        box(vehicle, [2.65, 3.05, 2.54], [3.55, 2.13, 0], white);
        box(vehicle, [2.48, 0.44, 2.62], [3.47, 3.88, 0], whiteDark);
        box(vehicle, [1.2, 1.32, 2.46], [4.32, 1.57, 0], white);
        box(vehicle, [0.06, 1.18, 2.08], [4.89, 2.75, 0], glass);
        [-1, 1].forEach((side) => {
          const windowMesh = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.03, 0.055), glass);
          windowMesh.position.set(3.45, 2.82, side * 1.285);
          windowMesh.castShadow = true;
          vehicle.add(windowMesh);
          box(vehicle, [0.07, 0.06, 0.15], [3.72, 2.1, side * 1.3], darkMetal);
          const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), darkMetal);
          mirrorArm.position.set(4.23, 2.78, side * 1.47);
          vehicle.add(mirrorArm);
          box(vehicle, [0.26, 0.48, 0.12], [4.27, 2.62, side * 1.5], darkMetal);
          box(vehicle, [0.48, 0.35, 0.12], [3.54, 1.15, side * 1.29], darkMetal);
        });
        box(vehicle, [0.14, 1.18, 1.52], [4.98, 1.62, 0], darkMetal);
        for (let i = 0; i < 5; i += 1) box(vehicle, [0.04, 0.055, 1.24], [5.07, 2.05 + i * 0.18, 0], chrome);
        [-0.93, 0.93].forEach((z) => {
          box(vehicle, [0.12, 0.43, 0.36], [5.05, 1.27, z], material('#f4efdf', 0.1, 0.2));
          box(vehicle, [0.12, 0.12, 0.26], [5.06, 1.56, z], red);
        });
        box(vehicle, [1.4, 0.16, 2.5], [4.23, 0.75, 0], whiteDark);
        // Wheels: two tractor axles and three trailer axles, on both sides.
        const addWheel = (x: number, z: number, outer = 0.7) => {
          const tire = new THREE.Mesh(new THREE.CylinderGeometry(outer, outer, 0.42, 32), rubber);
          tire.rotation.x = Math.PI / 2;
          tire.position.set(x, 0.79, z);
          tire.castShadow = true;
          tire.receiveShadow = true;
          vehicle.add(tire);
          const rim = new THREE.Mesh(new THREE.CylinderGeometry(outer * 0.56, outer * 0.56, 0.44, 32), chrome);
          rim.rotation.x = Math.PI / 2;
          rim.position.set(x, 0.79, z);
          vehicle.add(rim);
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(outer * 0.19, outer * 0.19, 0.46, 24), darkMetal);
          hub.rotation.x = Math.PI / 2;
          hub.position.set(x, 0.79, z);
          vehicle.add(hub);
        };
        [-6.05, -5.0, -3.95, 1.28, 3.56].forEach((x) => [-1.15, 1.15].forEach((z) => addWheel(x, z, x > 0 && x < 2 ? 0.62 : 0.72)));
        [-5.6, -4.55, -2.95, -1.35, 0.25].forEach((x) => {
          box(vehicle, [0.18, 0.12, 0.08], [x, 1.75, 1.36], red);
          box(vehicle, [0.18, 0.12, 0.08], [x, 1.75, -1.36], red);
        });

        const handlePointerDown = (event: PointerEvent) => {
          pointerDown = true;
          lastX = event.clientX;
          renderer.domElement.style.cursor = 'grabbing';
          renderer.domElement.setPointerCapture?.(event.pointerId);
        };
        const handlePointerMove = (event: PointerEvent) => {
          if (!pointerDown) return;
          const delta = event.clientX - lastX;
          vehicle.rotation.y += delta * 0.009;
          rotationVelocity = delta * 0.0025;
          lastX = event.clientX;
        };
        const handlePointerUp = () => {
          pointerDown = false;
          if (renderer) renderer.domElement.style.cursor = 'grab';
        };
        renderer.domElement.addEventListener('pointerdown', handlePointerDown);
        renderer.domElement.addEventListener('pointermove', handlePointerMove);
        renderer.domElement.addEventListener('pointerup', handlePointerUp);
        renderer.domElement.addEventListener('pointercancel', handlePointerUp);

        const resize = () => {
          if (!renderer || !host.clientWidth || !host.clientHeight) return;
          camera.aspect = host.clientWidth / host.clientHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(host.clientWidth, host.clientHeight);
        };
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(host);
        setMessage('');
        const draw = () => {
          if (disposed) return;
          if (!pointerDown && Math.abs(rotationVelocity) > 0.0002) {
            vehicle.rotation.y += rotationVelocity;
            rotationVelocity *= 0.92;
          }
          animationFrame = window.requestAnimationFrame(draw);
          renderer.render(scene, camera);
        };
        draw();

        return () => {
          renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
          renderer.domElement.removeEventListener('pointermove', handlePointerMove);
          renderer.domElement.removeEventListener('pointerup', handlePointerUp);
          renderer.domElement.removeEventListener('pointercancel', handlePointerUp);
        };
      } catch (error) {
        if (!disposed) setMessage('A visualização 3D não carregou. Recarregue a página para tentar novamente.');
      }
    };

    let removeListeners: (() => void) | undefined;
    void start().then((cleanup) => { removeListeners = cleanup; });
    return () => {
      disposed = true;
      window.cancelAnimationFrame(animationFrame);
      resizeObserver?.disconnect();
      removeListeners?.();
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
      if (scene) scene.traverse((object: any) => {
        object.geometry?.dispose?.();
        if (Array.isArray(object.material)) object.material.forEach((item: any) => item.dispose?.());
        else object.material?.dispose?.();
      });
    };
  }, []);

  return (
    <View style={[styles.viewer, compact && styles.viewerCompact]}>
      <View ref={hostRef} style={styles.canvasHost} />
      {message ? <View style={styles.loading} pointerEvents="none"><Text style={styles.loadingText}>{message}</Text></View> : null}
      <View style={styles.dragHint} pointerEvents="none"><Feather name="move" size={15} color="#5E5E5E" /><Text style={styles.dragHintText}>Arraste para girar 360°</Text></View>
    </View>
  );
}

export function TransportadoraPage() {
  const { width } = useWindowDimensions();
  const compact = width < 760;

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
        <View style={styles.viewerSection}>
          <View style={[styles.viewerHead, { paddingHorizontal: compact ? 20 : 44 }]}>
            <View><Text style={styles.viewerEyebrow}>NOSSA FROTA</Text><Text style={styles.viewerTitle}>Volvo FH 540 · Tanque</Text></View>
            <View style={styles.angleLabel}><Text style={styles.angleLabelText}>Modelo 3D interativo</Text></View>
          </View>
          <Truck3DViewer compact={compact} />
          <Text style={[styles.viewerNote, { paddingHorizontal: compact ? 20 : 44 }]}>Gire o caminhão arrastando com o dedo ou mouse.</Text>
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
  viewerSection: { width: '100%', paddingBottom: 70, backgroundColor: '#fff' },
  viewerHead: { maxWidth: 1208, width: '100%', alignSelf: 'center', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginTop: 34, marginBottom: 12 },
  viewerEyebrow: { color: '#9A7100', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 10, fontWeight: '800', letterSpacing: 1.7 },
  viewerTitle: { color: BLACK, fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 22, fontWeight: '700', marginTop: 5 },
  angleLabel: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99, borderWidth: 1, borderColor: '#dedede' },
  angleLabelText: { color: '#555', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 12, fontWeight: '600' },
  viewer: { maxWidth: 1208, width: '100%', height: 500, alignSelf: 'center', overflow: 'hidden', borderRadius: 20, backgroundColor: '#fff', position: 'relative' },
  viewerCompact: { height: 330, borderRadius: 0 },
  canvasHost: { ...StyleSheet.absoluteFillObject, backgroundColor: '#fff' },
  loading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  loadingText: { color: '#555', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 14, fontWeight: '600' },
  dragHint: { position: 'absolute', bottom: 14, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.92)', borderWidth: 1, borderColor: '#e4e4e4', borderRadius: 99, paddingHorizontal: 14, paddingVertical: 9 },
  dragHintText: { color: '#333', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 12, fontWeight: '600' },
  viewerNote: { maxWidth: 1208, alignSelf: 'center', width: '100%', color: '#777', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 12, lineHeight: 18, marginTop: 10 },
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
