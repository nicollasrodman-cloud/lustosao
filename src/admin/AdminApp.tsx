import React, { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays, Car, CarFront, CheckCircle2, ChevronRight, ChevronsLeft, ChevronsRight, Clock, ExternalLink, Images, LayoutDashboard,
  Lock, LogOut, Menu, Moon, PlusCircle, Star, Sun, BadgeCheck, User,
} from 'lucide-react';
import { ADMIN_CSS } from './styles';
import { Activity, api, ApiError, clearSession, readSession, saveSession, Session, setExpiredHandler, Vehicle } from './api';
import { Button, ease, Feedback, Field, Skeleton, spring, useToast } from './ui';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const VehicleList = lazy(() => import('./pages/VehicleList'));
const VehicleForm = lazy(() => import('./pages/VehicleForm'));
const GalleryPage = lazy(() => import('./pages/GalleryPage'));
const FeaturedPage = lazy(() => import('./pages/FeaturedPage'));
const AgendaPage = lazy(() => import('./pages/AgendaPage'));

// ---- Routing (/admin/...) ---------------------------------------------------
export type Route = { name: 'dashboard' | 'estoque' | 'novo' | 'editar' | 'galeria' | 'destaques' | 'agenda'; filter?: string; id?: string };
const BASE = '/admin';
function parse(pathname: string): Route {
  const p = pathname.replace(/\/+$/, '').replace(/^\/admin\/?/, '').split('/').filter(Boolean);
  if (p[0] === 'estoque') {
    if (p[1] === 'novo') return { name: 'novo' };
    if (['disponiveis', 'reservados', 'vendidos', 'rascunhos'].includes(p[1])) return { name: 'estoque', filter: p[1] };
    if (p[1]) return { name: 'editar', id: decodeURIComponent(p[1]) };
    return { name: 'estoque' };
  }
  if (p[0] === 'galeria') return { name: 'galeria', id: p[1] ? decodeURIComponent(p[1]) : undefined };
  if (p[0] === 'destaques') return { name: 'destaques' };
  if (p[0] === 'agenda') return { name: 'agenda' };
  return { name: 'dashboard' };
}
export function routePath(r: Route) {
  switch (r.name) {
    case 'estoque': return `${BASE}/estoque${r.filter ? `/${r.filter}` : ''}`;
    case 'novo': return `${BASE}/estoque/novo`;
    case 'editar': return `${BASE}/estoque/${encodeURIComponent(r.id!)}`;
    case 'galeria': return `${BASE}/galeria${r.id ? `/${encodeURIComponent(r.id)}` : ''}`;
    case 'destaques': return `${BASE}/destaques`;
    case 'agenda': return `${BASE}/agenda`;
    default: return BASE;
  }
}

// ---- Shared state -----------------------------------------------------------
type Store = {
  session: Session; vehicles: Vehicle[]; loading: boolean; activity: Activity[];
  reload: () => Promise<void>; reloadActivity: () => void; upsert: (v: Vehicle) => void; setVehicles: (v: Vehicle[]) => void; removeLocal: (id: string) => void;
  go: (r: Route) => void; call: <T = any>(action: string, data?: Record<string, unknown>) => Promise<T>;
  dirty: React.MutableRefObject<boolean>;
};
const StoreCtx = createContext<Store>(null as any);
export const useStore = () => useContext(StoreCtx);

export default function AdminApp() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('lx-theme') as any) || 'dark');
  const [session, setSession] = useState<Session | null>(() => readSession());
  useEffect(() => {
    const style = document.createElement('style');
    style.id = 'lx-admin-css';
    style.textContent = ADMIN_CSS;
    document.head.appendChild(style);
    const meta = document.createElement('meta');
    meta.name = 'robots'; meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    document.title = 'Painel · Lustosão Veículos';
    return () => { style.remove(); meta.remove(); };
  }, []);
  useEffect(() => { localStorage.setItem('lx-theme', theme); }, [theme]);
  return <div className="lx" data-theme={theme}>
    <Feedback>
      {session
        ? <Shell session={session} theme={theme} setTheme={setTheme} onLogout={() => { clearSession(); setSession(null); }} />
        : <Login onLogin={setSession} theme={theme} setTheme={setTheme} />}
    </Feedback>
  </div>;
}

// ---- Login ------------------------------------------------------------------
function Login({ onLogin, theme, setTheme }: { onLogin: (s: Session) => void; theme: string; setTheme: (t: any) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(sessionStorage.getItem('lx-expired') ? 'Sua sessão expirou. Entre novamente.' : '');
  useEffect(() => { sessionStorage.removeItem('lx-expired'); }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) { setError('Informe usuário e senha.'); return; }
    setBusy(true); setError('');
    try {
      const r = await api<{ token: string; username: string }>('login', { username: username.trim(), password });
      onLogin(saveSession(r.token, r.username));
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  return <div className="lx-login">
    <motion.form onSubmit={submit} className="lx-card lx-login-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }} noValidate>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32 }}>
        <div className="lx-brand" style={{ padding: 0 }}><div className="lx-logo">L</div><div className="lx-brand-text">Lustosão<small>Veículos · Gestão</small></div></div>
        <Button type="button" variant="ghost" iconOnly onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Alternar tema">{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</Button>
      </div>
      <h1 className="lx-h1" style={{ fontSize: 24 }}>Entrar no painel</h1>
      <p className="lx-lead" style={{ marginBottom: 24 }}>Acesso restrito à equipe da loja.</p>
      <div style={{ display: 'grid', gap: 16 }}>
        <Field label="Usuário"><div className="lx-input-icon"><User size={16} /><input className="lx-input" autoComplete="username" autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} /></div></Field>
        <Field label="Senha"><div className="lx-input-icon"><Lock size={16} /><input className="lx-input" type="password" autoComplete="current-password" inputMode="text" value={password} onChange={(e) => setPassword(e.target.value)} /></div></Field>
        {error && <div className="lx-error-text" role="alert" style={{ fontSize: 13 }}>{error}</div>}
        <Button variant="primary" size="lg" type="submit" loading={busy}>Entrar</Button>
      </div>
    </motion.form>
  </div>;
}

// ---- Shell ------------------------------------------------------------------
function Shell({ session, theme, setTheme, onLogout }: { session: Session; theme: string; setTheme: (t: any) => void; onLogout: () => void }) {
  const toast = useToast();
  const [route, setRoute] = useState<Route>(() => parse(location.pathname));
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('lx-collapsed') === '1');
  const [menuOpen, setMenuOpen] = useState(false);
  const dirty = React.useRef(false);

  const expire = useCallback(() => { sessionStorage.setItem('lx-expired', '1'); onLogout(); }, [onLogout]);
  useEffect(() => { setExpiredHandler(expire); }, [expire]);
  useEffect(() => { // Logs out by itself when the token reaches its expiry time.
    const t = setTimeout(expire, Math.max(0, session.expiresAt - Date.now()));
    return () => clearTimeout(t);
  }, [session, expire]);

  const call = useCallback(<T,>(action: string, data: Record<string, unknown> = {}) => api<T>(action, data, session.token), [session.token]);
  const reload = useCallback(async () => {
    try { const r = await call<{ vehicles: Vehicle[] }>('admin_list'); setVehicles(r.vehicles); }
    catch (e) { if ((e as ApiError).status !== 401) toast('error', (e as Error).message); }
    finally { setLoading(false); }
  }, [call, toast]);
  const reloadActivity = useCallback(() => { call<{ activity: Activity[] }>('activity_list').then((r) => setActivity(r.activity)).catch(() => {}); }, [call]);
  useEffect(() => {
    void reload(); reloadActivity();
    // Keeps numbers fresh when several people use the panel at the same time.
    const refresh = () => { if (document.visibilityState === 'visible') { void reload(); reloadActivity(); } };
    const t = setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', refresh); };
  }, [reload, reloadActivity]);

  const go = useCallback((r: Route) => {
    if (dirty.current && !window.confirm('Há alterações não salvas. Deseja sair sem salvar?')) return;
    dirty.current = false;
    const path = routePath(r);
    if (path !== location.pathname) history.pushState(null, '', path);
    setRoute(r); setMenuOpen(false);
    document.querySelector('.lx-scroll')?.scrollTo({ top: 0 });
  }, []);
  useEffect(() => {
    const onPop = () => { dirty.current = false; setRoute(parse(location.pathname)); };
    const onUnload = (e: BeforeUnloadEvent) => { if (dirty.current) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('popstate', onPop);
    window.addEventListener('beforeunload', onUnload);
    return () => { window.removeEventListener('popstate', onPop); window.removeEventListener('beforeunload', onUnload); };
  }, []);

  const store: Store = useMemo(() => ({
    session, vehicles, loading, activity, reload, reloadActivity, go, call, dirty, setVehicles,
    upsert: (v) => setVehicles((list) => (list.some((x) => x.id === v.id) ? list.map((x) => (x.id === v.id ? v : x)) : [v, ...list])),
    removeLocal: (id) => setVehicles((list) => list.filter((x) => x.id !== id)),
  }), [session, vehicles, loading, activity, reload, reloadActivity, go, call]);

  async function logout() {
    if (dirty.current && !window.confirm('Há alterações não salvas. Deseja sair mesmo assim?')) return;
    dirty.current = false;
    onLogout();
    history.replaceState(null, '', BASE);
  }

  const counts = useMemo(() => ({
    all: vehicles.length, disponivel: vehicles.filter((v) => v.status === 'disponivel').length,
    reservado: vehicles.filter((v) => v.status === 'reservado').length, vendido: vehicles.filter((v) => v.status === 'vendido').length,
    featured: vehicles.filter((v) => v.featured).length,
  }), [vehicles]);
  const key = `${route.name}-${route.filter ?? ''}-${route.id ?? ''}`;
  const name = session.username ? session.username[0].toUpperCase() + session.username.slice(1) : '';
  const title = { dashboard: 'Dashboard', estoque: 'Estoque de veículos', novo: 'Cadastrar veículo', editar: 'Editar veículo', galeria: 'Galeria de fotos', destaques: 'Veículos em destaque', agenda: 'Agenda semanal' }[route.name];

  return <StoreCtx.Provider value={store}>
    <SideBar route={route} go={go} counts={counts} collapsed={collapsed} onLogout={logout}
      onToggle={() => setCollapsed((c) => { localStorage.setItem('lx-collapsed', c ? '0' : '1'); return !c; })} />
    <div className="lx-scrim" onClick={() => setMenuOpen(false)} />
    <main className="lx-main">
      <header className="lx-top">
        <Button className="lx-only-m" variant="ghost" iconOnly onClick={() => setMenuOpen(true)} aria-label="Abrir menu"><Menu size={20} /></Button>
        <nav className="lx-crumbs" aria-label="Você está em"><span className="lx-hide-m">Painel</span><ChevronRight size={14} className="lx-hide-m" /><b>{title}</b></nav>
        <div className="lx-top-actions">
          <Button variant="ghost" iconOnly onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={theme} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.18 }} style={{ display: 'grid' }}>
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </motion.span>
            </AnimatePresence>
          </Button>
          <Button variant="primary" className="lx-hide-m" icon={<PlusCircle size={16} />} onClick={() => go({ name: 'novo' })}>Cadastrar veículo</Button>
          <div className="lx-avatar" title={name} aria-label={`Conectado como ${name}`}>{name[0] ?? '?'}</div>
        </div>
      </header>
      <div className="lx-scroll">
        <AnimatePresence mode="wait">
          <motion.div key={key} className="lx-page" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22, ease }}>
            <Suspense fallback={<PageSkeleton />}>
              {route.name === 'dashboard' && <Dashboard name={name} />}
              {route.name === 'estoque' && <VehicleList filter={route.filter} />}
              {route.name === 'novo' && <VehicleForm />}
              {route.name === 'editar' && <VehicleForm id={route.id} />}
              {route.name === 'galeria' && <GalleryPage id={route.id} />}
              {route.name === 'destaques' && <FeaturedPage />}
              {route.name === 'agenda' && <AgendaPage />}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </div>
    </main>
    <MenuState open={menuOpen} collapsed={collapsed} />
  </StoreCtx.Provider>;
}

/** Mirrors sidebar state onto the root element so the CSS can react to it. */
function MenuState({ open, collapsed }: { open: boolean; collapsed: boolean }) {
  useEffect(() => {
    const root = document.querySelector('.lx');
    root?.setAttribute('data-menu', open ? 'open' : 'closed');
    root?.setAttribute('data-collapsed', String(collapsed));
  }, [open, collapsed]);
  return null;
}

function PageSkeleton() {
  return <div aria-busy="true"><Skeleton w={240} h={32} /><Skeleton w={320} h={16} style={{ marginTop: 12 }} />
    <div className="lx-grid lx-kpis" style={{ marginTop: 32 }}>{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} h={128} r={16} />)}</div></div>;
}

// ---- Sidebar ----------------------------------------------------------------
type NavDef = { id: string; label: string; icon: React.ReactNode; route: Route; count?: number; match: (r: Route) => boolean };
function SideBar({ route, go, counts, collapsed, onToggle, onLogout }: { route: Route; go: (r: Route) => void; counts: Record<string, number>; collapsed: boolean; onToggle: () => void; onLogout: () => void }) {
  const stock: NavDef[] = [
    { id: 'todos', label: 'Todos os veículos', icon: <Car size={16} />, route: { name: 'estoque' }, count: counts.all, match: (r) => r.name === 'estoque' && !r.filter },
    { id: 'novo', label: 'Cadastrar veículo', icon: <PlusCircle size={16} />, route: { name: 'novo' }, match: (r) => r.name === 'novo' },
    { id: 'disp', label: 'Disponíveis', icon: <CheckCircle2 size={16} />, route: { name: 'estoque', filter: 'disponiveis' }, count: counts.disponivel, match: (r) => r.filter === 'disponiveis' },
    { id: 'res', label: 'Reservados', icon: <Clock size={16} />, route: { name: 'estoque', filter: 'reservados' }, count: counts.reservado, match: (r) => r.filter === 'reservados' },
    { id: 'vend', label: 'Vendidos', icon: <BadgeCheck size={16} />, route: { name: 'estoque', filter: 'vendidos' }, count: counts.vendido, match: (r) => r.filter === 'vendidos' },
  ];
  const stockActive = ['estoque', 'novo', 'editar'].includes(route.name);
  const Item = ({ d, sub }: { d: NavDef; sub?: boolean }) => {
    const active = d.match(route);
    return <motion.button whileTap={{ scale: 0.97 }} transition={spring} className="lx-item" aria-current={active ? 'page' : undefined} onClick={() => go(d.route)} title={collapsed ? d.label : undefined}>
      {active && <motion.span layoutId={sub ? 'nav-sub' : 'nav-main'} className="lx-item-bg" transition={spring} />}
      {d.icon}<span className="lx-hide-c">{d.label}</span>
      {d.count !== undefined && <span className="lx-count lx-hide-c">{d.count}</span>}
    </motion.button>;
  };
  return <aside className="lx-side" aria-label="Menu do painel">
    <div className="lx-brand">
      <div className="lx-logo">L</div>
      <div className="lx-brand-text lx-hide-c">Lustosão<small>Veículos · Gestão</small></div>
    </div>
    <nav className="lx-nav">
      <div className="lx-nav-label">Menu</div>
      <Item d={{ id: 'dash', label: 'Dashboard', icon: <LayoutDashboard size={18} />, route: { name: 'dashboard' }, match: (r) => r.name === 'dashboard' }} />
      <Item d={{ id: 'stock', label: 'Estoque de veículos', icon: <CarFront size={18} />, route: { name: 'estoque' }, match: (r) => stockActive && collapsed }} />
      <div className="lx-sub">{stock.map((d) => <Item key={d.id} d={d} sub />)}</div>
      <Item d={{ id: 'gal', label: 'Galeria de fotos', icon: <Images size={18} />, route: { name: 'galeria' }, match: (r) => r.name === 'galeria' }} />
      <Item d={{ id: 'feat', label: 'Veículos em destaque', icon: <Star size={18} />, route: { name: 'destaques' }, count: counts.featured, match: (r) => r.name === 'destaques' }} />
      <Item d={{ id: 'ag', label: 'Agenda semanal', icon: <CalendarDays size={18} />, route: { name: 'agenda' }, match: (r) => r.name === 'agenda' }} />
    </nav>
    <div className="lx-side-foot">
      <motion.a whileTap={{ scale: 0.97 }} className="lx-item" href="/veiculos" target="_blank" rel="noopener" title={collapsed ? 'Visualizar website' : undefined}><ExternalLink size={18} /><span className="lx-hide-c">Visualizar website</span></motion.a>
      <motion.button whileTap={{ scale: 0.97 }} className="lx-item" onClick={onLogout} title={collapsed ? 'Sair da conta' : undefined}><LogOut size={18} /><span className="lx-hide-c">Sair da conta</span></motion.button>
      <motion.button whileTap={{ scale: 0.97 }} className="lx-item lx-collapse-btn" onClick={onToggle} aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}>
        {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}<span className="lx-hide-c">Recolher menu</span>
      </motion.button>
    </div>
  </aside>;
}
