import React, { Suspense, lazy, useEffect } from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';
import { BusinessHome } from './src/pages/BusinessHome';
import { PageEntrance } from './src/components/PageEntrance';
import { SitePolicies } from './src/components/SitePolicies';

// Keep internal pages and delivery photos out of the homepage's initial download.
const VehiclesPage = lazy(() => import('./src/pages/VehiclesPage').then(module => ({ default: module.VehiclesPage })));
const VehicleDetailPage = lazy(() => import('./src/pages/VehiclesPage').then(module => ({ default: module.VehicleDetailPage })));
const SupermarketPage = lazy(() => import('./src/pages/SupermarketPage').then(module => ({ default: module.SupermarketPage })));
const TransportadoraPage = lazy(() => import('./src/pages/TransportadoraPage').then(module => ({ default: module.TransportadoraPage })));
const StationsPage = lazy(() => import('./src/pages/StationsPage').then(module => ({ default: module.StationsPage })));
const AdminPage = lazy(() => import('./src/pages/AdminPage').then(module => ({ default: module.AdminPage })));

function RouteLoading() {
  return <View accessibilityRole="progressbar" accessibilityLabel="Abrindo página" style={{ flex: 1, backgroundColor: '#0A0A0A', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
    <ActivityIndicator color="#FFC107" />
    <Text style={{ color: '#FFFFFF', fontFamily: 'Satoshi, Arial, sans-serif', fontSize: 14 }}>Abrindo página…</Text>
  </View>;
}

export default function App() {
  useEffect(() => {
    const documentObject = (globalThis as any).document;
    if (Platform.OS !== 'web' || !documentObject || documentObject.getElementById('lustosao-satoshi-font')) return;
    const fontLink = documentObject.createElement('link');
    fontLink.id = 'lustosao-satoshi-font';
    fontLink.rel = 'stylesheet';
    fontLink.crossOrigin = 'anonymous';
    fontLink.onload = () => { void documentObject.fonts?.load('400 16px Satoshi'); };
    fontLink.href = 'https://api.fontshare.com/v2/css?f[]=satoshi@400,500,600,700,800,900&display=swap';
    documentObject.head.appendChild(fontLink);
  }, []);
  const path = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.pathname.replace(/\/$/, '') : '';
  let page: React.ReactNode;
  if (path === '/admin' || path.startsWith('/admin/')) page = <AdminPage />;
  else if (path === '/veiculos') page = <PageEntrance><VehiclesPage /></PageEntrance>;
  else if (path.startsWith('/veiculos/')) page = <VehicleDetailPage id={decodeURIComponent(path.slice('/veiculos/'.length))} />;
  else if (path === '/supermercado') page = <PageEntrance><SupermarketPage /></PageEntrance>;
  else if (path === '/postos' || path === '/postos/2000') page = <PageEntrance><StationsPage second={path === '/postos/2000'} /></PageEntrance>;
  else if (path === '/transportadora') page = <PageEntrance><TransportadoraPage /></PageEntrance>;
  else page = <BusinessHome />;
  return <><Suspense fallback={<RouteLoading />}>{page}</Suspense>{!path.startsWith('/admin') && <SitePolicies />}</>;
}
