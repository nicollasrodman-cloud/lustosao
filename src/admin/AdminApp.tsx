import React, { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimate, useMotionValue, useSpring } from 'motion/react';
import {
  CalendarDays, Car, ClipboardCheck, CarFront, CheckCircle2, ChevronRight, Clock, ExternalLink, Images, LayoutDashboard,
  Eye, EyeOff, Lock, LogOut, Moon, PlusCircle, Search, Star, Sun, BadgeCheck, User, X, ImageOff,
} from 'lucide-react';
import { ADMIN_CSS } from './styles';
import { Activity, api, ApiError, clearSession, photosOf, readSession, saveSession, Session, setExpiredHandler, Vehicle, vehicleName, yearLabel } from './api';
import { Button, ease, Feedback, Field, PopMenu, Skeleton, spring, StatusBadge, useStretch, useToast } from './ui';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const VehicleList = lazy(() => import('./pages/VehicleList'));
const VehicleForm = lazy(() => import('./pages/VehicleForm'));
const GalleryPage = lazy(() => import('./pages/GalleryPage'));
const FeaturedPage = lazy(() => import('./pages/FeaturedPage'));
const AgendaPage = lazy(() => import('./pages/AgendaPage'));
const EvaluationsPage = lazy(() => import('./pages/EvaluationsPage'));

// ---- Routing (/admin/...) ---------------------------------------------------
export type Route = { name: 'dashboard' | 'estoque' | 'novo' | 'editar' | 'galeria' | 'destaques' | 'agenda' | 'avaliacoes'; filter?: string; id?: string };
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
  if (p[0] === 'avaliacoes') return { name: 'avaliacoes' };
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
    case 'avaliacoes': return `${BASE}/avaliacoes`;
    default: return BASE;
  }
}

// ---- Shared state -----------------------------------------------------------
type Store = {
  session: Session; vehicles: Vehicle[]; loading: boolean; activity: Activity[];
  reload: () => Promise<void>; reloadActivity: () => void; upsert: (v: Vehicle) => void; setVehicles: (v: Vehicle[]) => void; removeLocal: (id: string) => void;
  go: (r: Route) => void; call: <T = any>(action: string, data?: Record<string, unknown>) => Promise<T>;
  dirty: React.MutableRefObject<boolean>;
  /** Text of the stock search, shared by the top bar and the stock page. */
  query: string; setQuery: (q: string) => void;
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
function Login({ onLogin }: { onLogin: (s: Session) => void; theme: string; setTheme: (t: any) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [scope, animate] = useAnimate();
  const shake = () => { if (scope.current) animate(scope.current, { x: [0, -8, 8, -5, 5, 0] }, { duration: 0.35 }); };
  const [hint, setHint] = useState(false);
  const [error, setError] = useState(sessionStorage.getItem('lx-expired') ? 'Sua sessão expirou. Entre novamente.' : '');
  useEffect(() => { sessionStorage.removeItem('lx-expired'); }, []);
  // Doherty threshold: get the slow parts out of the way before the click, so entering feels instant.
  useEffect(() => {
    const warm = () => { import('./pages/Dashboard'); import('./pages/VehicleList'); };
    const idle = (window as any).requestIdleCallback ? (window as any).requestIdleCallback(warm) : setTimeout(warm, 600);
    // Wakes the server function up (cold start) while the person is still typing.
    api('ping').catch(() => {});
    return () => { (window as any).cancelIdleCallback?.(idle); clearTimeout(idle); };
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) { setError('Informe usuário e senha.'); shake(); return; }
    setBusy(true); setError('');
    try {
      const r = await api<{ token: string; username: string }>('login', { username: username.trim(), password });
      setDone(true);
      setTimeout(() => onLogin(saveSession(r.token, r.username)), 260);
    } catch (err) { setError((err as Error).message); shake(); setBusy(false); }
  }
  return <div className="lx-login">
    <div className="lx-login-beam" aria-hidden />
    <motion.form ref={scope} onSubmit={submit} className="lx-login-card" noValidate
      initial={{ opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.45, ease }}>
      <img className="lx-login-logo" src="/images/logo-lustosao-veiculos-branca.png" alt="Lustosão Veículos" />
      <h1 className="lx-login-title">Entrar no painel</h1>
      <p className="lx-login-sub">Informe seus dados para acessar a gestão da loja.</p>
      <label className="lx-login-field">
        <span className="lx-sr">Usuário</span>
        <input className="lx-login-input" placeholder="Usuário" autoFocus autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} />
      </label>
      <label className="lx-login-field">
        <span className="lx-sr">Senha</span>
        <input className="lx-login-input" placeholder="Senha" type={show ? 'text' : 'password'} autoComplete="current-password" inputMode="numeric" value={password} onChange={(e) => setPassword(e.target.value)} style={{ paddingRight: 52 }} />
        <button type="button" className="lx-login-eye" onClick={() => setShow((v) => !v)} aria-label={show ? 'Esconder senha' : 'Mostrar senha'} aria-pressed={show}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
      </label>
      <div className="lx-login-row">
        <button type="button" className="lx-login-link" onClick={() => setHint((v) => !v)} aria-expanded={hint}>Esqueceu a senha?</button>
      </div>
      <AnimatePresence initial={false}>
        {hint && <motion.p key="h" className="lx-login-note" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>Peça para o administrador da loja redefinir sua senha.</motion.p>}
        {error && <motion.p key="e" className="lx-login-error" role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>{error}</motion.p>}
      </AnimatePresence>
      <motion.button type="submit" className="lx-login-btn" disabled={busy} whileTap={{ scale: 0.97 }} aria-busy={busy}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={done ? 'ok' : busy ? 'busy' : 'idle'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.14 }} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {done ? <><CheckCircle2 size={18} /> Entrando...</> : busy ? <><span className="lx-login-spin" /> Verificando...</> : 'Entrar'}
          </motion.span>
        </AnimatePresence>
      </motion.button>
      <div className="lx-login-or"><span>ou</span></div>
      <a className="lx-login-alt" href="/veiculos"><ExternalLink size={16} /> Ver o site da loja</a>
      <p className="lx-login-foot">Acesso restrito à equipe da Lustosão Veículos.</p>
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
  const [query, setQuery] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  // Reading progress of the current page; stays empty on pages that do not scroll.
  const scrollProgress = useMotionValue(0);
  const scrollBar = useSpring(scrollProgress, { stiffness: 260, damping: 40, restDelta: 0.001 });
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const update = () => { const max = el.scrollHeight - el.clientHeight; scrollProgress.set(max > 8 ? Math.min(1, el.scrollTop / max) : 0); };
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => { el.removeEventListener('scroll', update); ro.disconnect(); };
  }, [scrollProgress]);
  const dirty = React.useRef(false);

  const expire = useCallback(() => { sessionStorage.setItem('lx-expired', '1'); onLogout(); }, [onLogout]);
  useEffect(() => { setExpiredHandler(expire); }, [expire]);
  useEffect(() => { // Logs out by itself when the token reaches its expiry time.
    const t = setTimeout(expire, Math.max(0, session.expiresAt - Date.now()));
    return () => clearTimeout(t);
  }, [session, expire]);

  const call = useCallback(<T,>(action: string, data: Record<string, unknown> = {}) => api<T>(action, data, session.token), [session.token]);
  // "Avalie seu carro" requests: checked every 20s, with a heads-up when a new one arrives.
  const [newEvals, setNewEvals] = useState(0);
  const lastEvals = useRef<number | null>(null);
  const checkEvals = useCallback(async () => {
    try {
      const r = await call<{ count: number }>('evaluations_count');
      if (lastEvals.current !== null && r.count > lastEvals.current) toast('success', 'Nova avaliação de carro recebida!');
      lastEvals.current = r.count; setNewEvals(r.count);
    } catch { /* offline or expired: the next check tries again */ }
  }, [call, toast]);
  useEffect(() => { checkEvals(); const t = setInterval(checkEvals, 20000); return () => clearInterval(t); }, [checkEvals]);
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
    session, vehicles, loading, activity, reload, reloadActivity, go, call, dirty, setVehicles, query, setQuery,
    upsert: (v) => setVehicles((list) => (list.some((x) => x.id === v.id) ? list.map((x) => (x.id === v.id ? v : x)) : [v, ...list])),
    removeLocal: (id) => setVehicles((list) => list.filter((x) => x.id !== id)),
  }), [session, vehicles, loading, activity, reload, reloadActivity, go, call, query]);

  const toggleCollapsed = () => setCollapsed((c) => { localStorage.setItem('lx-collapsed', c ? '0' : '1'); return !c; });

  async function logout() {
    if (dirty.current && !window.confirm('Há alterações não salvas. Deseja sair mesmo assim?')) return;
    try { await api('logout', {}, session.token); }
    catch (error) { if (!(error instanceof ApiError && error.status === 401)) { window.alert('Não foi possível encerrar a sessão no servidor. Tente novamente.'); return; } }
    dirty.current = false;
    onLogout();
    history.replaceState(null, '', BASE);
  }

  const counts = useMemo(() => ({
    all: vehicles.length, disponivel: vehicles.filter((v) => v.status === 'disponivel').length,
    reservado: vehicles.filter((v) => v.status === 'reservado').length, vendido: vehicles.filter((v) => v.status === 'vendido').length,
    featured: vehicles.filter((v) => v.featured).length, evals: newEvals,
  }), [vehicles, newEvals]);
  const key = `${route.name}-${route.filter ?? ''}-${route.id ?? ''}`;
  const name = session.username ? session.username[0].toUpperCase() + session.username.slice(1) : '';
  const title = { dashboard: 'Dashboard', estoque: 'Estoque de veículos', novo: 'Cadastrar veículo', editar: 'Editar veículo', galeria: 'Galeria de fotos', destaques: 'Veículos em destaque', agenda: 'Agenda semanal', avaliacoes: 'Avaliações' }[route.name];

  return <StoreCtx.Provider value={store}>
    <SideBar route={route} go={go} counts={counts} collapsed={collapsed} onLogout={logout} />
    <div className="lx-scrim" onClick={() => setMenuOpen(false)} />
    <main className="lx-main">
      <header className="lx-top">
        <MenuToggle collapsed={collapsed} onClick={() => (window.innerWidth <= 860 ? setMenuOpen(true) : toggleCollapsed())} />
        <nav className="lx-crumbs" aria-label="Você está em"><span className="lx-hide-m">Painel</span><ChevronRight size={14} className="lx-hide-m" /><b>{title}</b></nav>
        <div className="lx-top-actions">
          <TopSearch route={route} />
          <Button variant="ghost" iconOnly onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={theme} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.18 }} style={{ display: 'grid' }}>
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </motion.span>
            </AnimatePresence>
          </Button>
          <Button variant="primary" magnetic className="lx-hide-m" icon={<PlusCircle size={16} />} onClick={() => go({ name: 'novo' })}>Cadastrar veículo</Button>
          <PopMenu label={`Conta de ${name}`} className="lx-avatar-btn" trigger={<span className="lx-avatar">{name[0] ?? '?'}</span>}
            header={<><div style={{ fontWeight: 800 }}>{name}</div><div className="lx-faint" style={{ fontSize: 12 }}>Administrador · sessão até {new Date(session.expiresAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div></>}
            items={[
              { label: 'Cadastrar veículo', icon: <PlusCircle size={16} />, onSelect: () => go({ name: 'novo' }) },
              { label: theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro', icon: theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />, onSelect: () => setTheme(theme === 'dark' ? 'light' : 'dark') },
              { label: 'Visualizar website', icon: <ExternalLink size={16} />, onSelect: () => window.open('/veiculos', '_blank', 'noopener') },
              { label: 'Sair da conta', icon: <LogOut size={16} />, danger: true, onSelect: logout },
            ]} />
        </div>
      </header>
      <motion.div className="lx-scrollbar" style={{ scaleX: scrollBar }} aria-hidden />
      <div className="lx-scroll" ref={scrollRef}>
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
              {route.name === 'avaliacoes' && <EvaluationsPage onSeen={checkEvals} />}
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
function SideBar({ route, go, counts, collapsed, onLogout }: { route: Route; go: (r: Route) => void; counts: Record<string, number>; collapsed: boolean; onLogout: () => void }) {
  const stock: NavDef[] = [
    { id: 'todos', label: 'Todos os veículos', icon: <Car size={16} />, route: { name: 'estoque' }, count: counts.all, match: (r) => r.name === 'estoque' && !r.filter },
    { id: 'novo', label: 'Cadastrar veículo', icon: <PlusCircle size={16} />, route: { name: 'novo' }, match: (r) => r.name === 'novo' },
    { id: 'disp', label: 'Disponíveis', icon: <CheckCircle2 size={16} />, route: { name: 'estoque', filter: 'disponiveis' }, count: counts.disponivel, match: (r) => r.filter === 'disponiveis' },
    { id: 'res', label: 'Reservados', icon: <Clock size={16} />, route: { name: 'estoque', filter: 'reservados' }, count: counts.reservado, match: (r) => r.filter === 'reservados' },
    { id: 'vend', label: 'Vendidos', icon: <BadgeCheck size={16} />, route: { name: 'estoque', filter: 'vendidos' }, count: counts.vendido, match: (r) => r.filter === 'vendidos' },
  ];
  const stockActive = ['estoque', 'novo', 'editar'].includes(route.name);
  const navRef = useRef<HTMLElement>(null);
  const indicator = useStretch(navRef, '[aria-current=page]', [route.name, route.filter, route.id, collapsed], 'y');
  const Item = ({ d, sub }: { d: NavDef; sub?: boolean }) => {
    const active = d.match(route);
    return <motion.button whileTap={{ scale: 0.97 }} transition={spring} className="lx-item" aria-current={active ? 'page' : undefined} onClick={() => go(d.route)} title={collapsed ? d.label : undefined}>
      {d.icon}<span className="lx-hide-c">{d.label}</span>
      {d.count !== undefined && <span className="lx-count lx-hide-c">{d.count}</span>}
    </motion.button>;
  };
  return <aside className="lx-side" aria-label="Menu do painel">
    <div className="lx-brand">
      <div className="lx-logo lx-logo-mini">L</div>
      <span className="lx-brand-img lx-hide-c"><img src="/images/logo-lustosao-veiculos-branca.png" alt="Lustosão Veículos" /></span>
    </div>
    <nav className="lx-nav" ref={navRef}>
      <motion.span className="lx-item-bg" style={indicator} aria-hidden />
      <div className="lx-nav-label">Menu</div>
      <Item d={{ id: 'dash', label: 'Dashboard', icon: <LayoutDashboard size={18} />, route: { name: 'dashboard' }, match: (r) => r.name === 'dashboard' }} />
      <Item d={{ id: 'stock', label: 'Estoque de veículos', icon: <CarFront size={18} />, route: { name: 'estoque' }, match: (r) => stockActive && collapsed }} />
      <div className="lx-sub">{stock.map((d) => <Item key={d.id} d={d} sub />)}</div>
      <Item d={{ id: 'gal', label: 'Galeria de fotos', icon: <Images size={18} />, route: { name: 'galeria' }, match: (r) => r.name === 'galeria' }} />
      <Item d={{ id: 'feat', label: 'Veículos em destaque', icon: <Star size={18} />, route: { name: 'destaques' }, count: counts.featured, match: (r) => r.name === 'destaques' }} />
      <Item d={{ id: 'ag', label: 'Agenda semanal', icon: <CalendarDays size={18} />, route: { name: 'agenda' }, match: (r) => r.name === 'agenda' }} />
      <Item d={{ id: 'ev', label: 'Avaliações', icon: <ClipboardCheck size={18} />, route: { name: 'avaliacoes' }, count: counts.evals || undefined, match: (r) => r.name === 'avaliacoes' }} />
    </nav>
    <div className="lx-side-foot">
      <motion.a whileTap={{ scale: 0.97 }} className="lx-item" href="/veiculos" target="_blank" rel="noopener" title={collapsed ? 'Visualizar website' : undefined}><ExternalLink size={18} /><span className="lx-hide-c">Visualizar website</span></motion.a>
      <motion.button whileTap={{ scale: 0.97 }} className="lx-item" onClick={onLogout} title={collapsed ? 'Sair da conta' : undefined}><LogOut size={18} /><span className="lx-hide-c">Sair da conta</span></motion.button>
    </div>
  </aside>;
}

// ---- Search in the top bar --------------------------------------------------
/** Search icon that opens smoothly into a field; shows matches and filters the stock page live. */
function TopSearch({ route }: { route: Route }) {
  const { vehicles, query, setQuery, go } = useStore();
  const [open, setOpen] = useState(false);
  const [wide, setWide] = useState(() => window.innerWidth > 860);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const onStock = route.name === 'estoque';
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName) || (e.target as HTMLElement)?.isContentEditable;
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); setOpen(true); }
    };
    const onResize = () => setWide(window.innerWidth > 860);
    window.addEventListener('keydown', onKey); window.addEventListener('resize', onResize);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('resize', onResize); };
  }, []);
  useEffect(() => {
    if (!open) return;
    setTimeout(() => input.current?.focus(), 60);
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node) && !query) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open, query]);
  const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const matches = useMemo(() => {
    const term = norm(query.trim());
    if (!term) return [];
    return vehicles.filter((v) => norm([v.brand, v.model, v.version, v.year, v.plate, v.color].join(' ')).includes(term)).slice(0, 6);
  }, [vehicles, query]);
  const close = () => { setOpen(false); setQuery(''); };
  return <div ref={box} className="lx-search-wrap" data-open={open}><motion.div className="lx-search" data-open={open} role="search"
    initial={false} animate={{ width: open ? (wide ? 320 : 'auto') : 40 }} transition={{ type: 'spring', stiffness: 420, damping: 36 }}>
    <button type="button" onClick={() => (open ? input.current?.focus() : setOpen(true))} aria-label="Buscar veículo" title="Buscar (/)"><Search size={18} /></button>
    <AnimatePresence initial={false}>
      {open && <motion.input key="q" ref={input} type="search" placeholder="Buscar marca, modelo, placa…" value={query} aria-label="Buscar veículo"
        initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={{ delay: 0.08, duration: 0.2 }}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') { close(); (e.target as HTMLElement).blur(); }
          if (e.key === 'Enter' && query.trim()) { go({ name: 'estoque' }); setOpen(false); }
        }} />}
    </AnimatePresence>
    {open && (query ? <button type="button" onClick={close} aria-label="Limpar busca"><X size={16} /></button> : wide && <kbd>Esc</kbd>)}
    </motion.div>
    <AnimatePresence>
      {open && query.trim() && !onStock && <motion.div className="lx-search-results" role="listbox" aria-label="Resultados"
        initial={{ opacity: 0, scaleY: 0.8, y: -6 }} animate={{ opacity: 1, scaleY: 1, y: 0 }} exit={{ opacity: 0, scaleY: 0.9, transition: { duration: 0.12 } }} transition={{ type: 'spring', stiffness: 500, damping: 34 }}>
        {matches.length === 0 ? <div className="lx-muted" style={{ padding: 12 }}>Nenhum veículo encontrado.</div>
          : matches.map((v, i) => { const src = photosOf(v)[0]; return <motion.button key={v.id} type="button" role="option" className="lx-menu-item" style={{ minHeight: 52 }}
            initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
            onClick={() => { go({ name: 'editar', id: v.id }); close(); }}>
            {src ? <img className="lx-thumb" src={src} alt="" /> : <span className="lx-thumb"><ImageOff size={14} /></span>}
            <span className="lx-grow" style={{ minWidth: 0 }}><span className="lx-title" style={{ display: 'block' }}>{vehicleName(v)}</span><span className="lx-faint" style={{ fontSize: 12 }}>{yearLabel(v)}{v.plate ? ` · ${v.plate}` : ''}</span></span>
            <StatusBadge status={v.status} />
          </motion.button>; })}
        {matches.length > 0 && <button type="button" className="lx-menu-item" style={{ color: 'var(--accent)' }} onClick={() => { go({ name: 'estoque' }); setOpen(false); }}>Ver todos no estoque <ChevronRight size={14} /></button>}
      </motion.div>}
    </AnimatePresence>
  </div>;
}

/** Small three-line button: collapses or expands the side menu (opens it as a drawer on phones). */
function MenuToggle({ collapsed, onClick }: { collapsed: boolean; onClick: () => void }) {
  return <Button variant="ghost" iconOnly className="lx-burger" data-collapsed={collapsed} onClick={onClick}
    aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'} title={collapsed ? 'Expandir menu' : 'Recolher menu'}>
    <span className="lx-burger-lines" aria-hidden><i /><i /><i /></span>
  </Button>;
}
