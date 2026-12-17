import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { animate, AnimatePresence, motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import type { AnimationPlaybackControls, MotionValue } from 'motion/react';
import { AlertCircle, Check, CheckCircle2, Hand, Loader2, X } from 'lucide-react';
import type { VehicleStatus } from './api';
import { STATUS_LABEL } from './api';

export const spring = { type: 'spring', stiffness: 520, damping: 38, mass: 0.8 } as const;
export const ease = [0.2, 0.8, 0.2, 1] as const;

const finePointer = () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'danger' | 'ghost' | 'default'; size?: 'sm' | 'lg'; icon?: React.ReactNode; loading?: boolean; iconOnly?: boolean;
  /** Follows the mouse a little while hovered (main actions only). */
  magnetic?: boolean;
  /** Turns the button into a progress bar: 0–1 for real progress (uploads). */
  progress?: number | null;
  progressLabel?: string;
  /** While loading, the button fills like a progress bar instead of showing a spinner. */
  bar?: boolean;
};
/** Button with hover, press, magnetic, loading, progress-bar and disabled states. */
export function Button({ variant = 'default', size, icon, loading, iconOnly, magnetic, progress, progressLabel, bar, className = '', children, disabled, style, ...rest }: BtnProps) {
  const x = useSpring(0, { stiffness: 300, damping: 18, mass: 0.4 });
  const y = useSpring(0, { stiffness: 300, damping: 18, mass: 0.4 });
  const fill = useMotionValue(0);
  const [finishing, setFinishing] = useState(false);
  const real = progress !== null && progress !== undefined;
  const waiting = !!bar && !!loading;
  const barMode = real || waiting || finishing;
  const was = useRef(false);
  useEffect(() => {
    if (real) { animate(fill, Math.max(0.04, progress!), { duration: 0.25 }); was.current = true; return; }
    if (waiting) {
      // No byte count for a plain save: fills fast at first, then slows down until the answer arrives.
      fill.set(0); was.current = true;
      const c = animate(fill, 0.9, { duration: 2.4, ease: [0.1, 0.7, 0.3, 1] });
      return () => c.stop();
    }
    if (was.current) {
      was.current = false; setFinishing(true);
      const c = animate(fill, 1, { duration: 0.22, ease: 'easeOut' });
      const t = setTimeout(() => { setFinishing(false); fill.set(0); }, 700);
      return () => { c.stop(); clearTimeout(t); };
    }
  }, [real, waiting, progress, fill]);
  const cls = ['lx-btn', variant !== 'default' && `lx-btn-${variant}`, size && `lx-btn-${size}`, iconOnly && 'lx-icon-btn', barMode && 'lx-btn-bar', className].filter(Boolean).join(' ');
  const onMove = magnetic ? (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse' || !finePointer()) return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set(Math.max(-10, Math.min(10, (e.clientX - (r.left + r.width / 2)) * 0.3)));
    y.set(Math.max(-6, Math.min(6, (e.clientY - (r.top + r.height / 2)) * 0.35)));
  } : undefined;
  const label = real ? (progressLabel ?? `${Math.round(progress! * 100)}%`) : finishing ? null : children;
  return (
    <motion.button whileTap={disabled || loading || barMode ? undefined : { scale: 0.96 }} transition={spring} className={cls}
      disabled={disabled || loading || real} aria-busy={loading || real || undefined}
      onPointerMove={onMove} onPointerLeave={magnetic ? () => { x.set(0); y.set(0); } : undefined}
      style={magnetic ? { ...style, x, y } : style} {...(rest as any)}>
      {barMode && <motion.span className="lx-btn-fill" style={{ scaleX: fill }} aria-hidden />}
      <span className="lx-btn-in">
        {finishing ? <><Check size={16} />Pronto</> : <>{loading && !bar ? <Loader2 size={16} className="lx-spin" /> : icon}{label}</>}
      </span>
    </motion.button>
  );
}

/** Press and hold to confirm: the button fills up and only fires once it is full. */
export function HoldButton({ label, onConfirm, duration = 1100, icon }: { label: string; onConfirm: () => void; duration?: number; icon?: React.ReactNode }) {
  const p = useMotionValue(0);
  const ctl = useRef<AnimationPlaybackControls | null>(null);
  const [state, setState] = useState<'idle' | 'holding' | 'done'>('idle');
  const start = () => {
    if (state === 'done') return;
    setState('holding');
    ctl.current?.stop();
    ctl.current = animate(p, 1, { duration: (duration / 1000) * (1 - p.get()), ease: 'linear', onComplete: () => { setState('done'); navigator.vibrate?.(18); onConfirm(); } });
  };
  const cancel = () => {
    if (state === 'done' || p.get() >= 1) return;
    setState('idle');
    ctl.current?.stop();
    ctl.current = animate(p, 0, { duration: 0.3, ease: 'easeOut' });
  };
  useEffect(() => () => ctl.current?.stop(), []);
  const isKey = (e: React.KeyboardEvent) => e.key === ' ' || e.key === 'Enter';
  const clipPath = useTransform(p, (v) => `inset(0 ${100 - v * 100}% 0 0)`);
  const content = <>{state === 'done' ? <Check size={16} /> : icon ?? <Hand size={16} />}{state === 'done' ? 'Confirmado' : state === 'holding' ? 'Continue segurando…' : label}</>;
  return <motion.button type="button" className="lx-btn lx-hold" data-state={state} aria-label={`${label}. Mantenha pressionado para confirmar.`}
    animate={{ scale: state === 'holding' ? 0.97 : 1 }} transition={spring}
    onPointerDown={(e) => { if (e.button !== 0) return; e.preventDefault(); (e.currentTarget as HTMLElement).focus(); start(); }}
    onPointerUp={cancel} onPointerLeave={cancel} onPointerCancel={cancel} onContextMenu={(e) => e.preventDefault()}
    onKeyDown={(e) => { if (isKey(e)) { e.preventDefault(); if (!e.repeat) start(); } }} onKeyUp={(e) => { if (isKey(e)) cancel(); }}>
    <span className="lx-btn-in">{content}</span>
    {/* Same label in white, revealed only where the red fill has reached. */}
    <motion.span className="lx-hold-fill" style={{ clipPath }} aria-hidden><span className="lx-btn-in">{content}</span></motion.span>
  </motion.button>;
}

/**
 * Highlight that slides to the active item and stretches on the way:
 * the edge in front moves fast, the edge behind follows a little later.
 */
export function useStretch(ref: React.RefObject<HTMLElement | null>, selector: string, deps: unknown[], axis: 'x' | 'y') {
  const a = useMotionValue(0), b = useMotionValue(0), c = useMotionValue(0), d = useMotionValue(0), opacity = useMotionValue(0);
  const size = useTransform(() => b.get() - a.get());
  const cross = useTransform(() => d.get() - c.get());
  const ready = useRef(false);
  const measure = useCallback((snap: boolean) => {
    const el = ref.current?.querySelector<HTMLElement>(selector);
    if (!el || !el.offsetParent) { opacity.set(0); ready.current = false; return; }
    const s = axis === 'y' ? el.offsetTop : el.offsetLeft, len = axis === 'y' ? el.offsetHeight : el.offsetWidth;
    const cs = axis === 'y' ? el.offsetLeft : el.offsetTop, cl = axis === 'y' ? el.offsetWidth : el.offsetHeight;
    if (snap || !ready.current || reducedMotion()) { a.jump(s); b.jump(s + len); c.jump(cs); d.jump(cs + cl); opacity.set(1); ready.current = true; return; }
    const forward = s > a.get();
    const lead = { type: 'spring', stiffness: 640, damping: 44 } as const, lag = { type: 'spring', stiffness: 210, damping: 25 } as const;
    animate(a, s, forward ? lag : lead); animate(b, s + len, forward ? lead : lag);
    animate(c, cs, lead); animate(d, cs + cl, lead); opacity.set(1);
  }, [ref, selector, axis, a, b, c, d, opacity]);
  useLayoutEffect(() => { measure(false); }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measure(true));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, measure]);
  const style = axis === 'y' ? { top: a, height: size, left: c, width: cross, opacity } : { left: a, width: size, top: c, height: cross, opacity };
  return style as Record<string, MotionValue<number>>;
}

/** Counts up to the value when it first appears. */
export function CountUp({ value }: { value: number }) {
  const mv = useMotionValue(0);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (reducedMotion()) { setShown(value); return; }
    const c = animate(mv, value, { duration: 0.8, ease: [0.2, 0.8, 0.2, 1], onUpdate: (v) => setShown(Math.round(v)) });
    return () => c.stop();
  }, [value, mv]);
  return <>{shown}</>;
}

export type MenuItem = { label: string; icon?: React.ReactNode; onSelect: () => void; active?: boolean; danger?: boolean; hint?: string };
/** Menu that grows out of the button that opened it. */
export function PopMenu({ trigger, items, label, className = 'lx-btn lx-btn-sm', header, disabled }: { trigger: React.ReactNode; items: MenuItem[]; label: string; className?: string; header?: React.ReactNode; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left?: number; right?: number; origin: string }>({ origin: 'top right' });
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const place = () => {
    const r = btn.current!.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    const up = vh - r.bottom < 260 && r.top > vh - r.bottom;
    const toRight = r.left + r.width / 2 < vw / 2;
    setPos({
      ...(up ? { bottom: vh - r.top + 6 } : { top: r.bottom + 6 }),
      ...(toRight ? { left: Math.max(8, r.left) } : { right: Math.max(8, vw - r.right) }),
      origin: `${up ? 'bottom' : 'top'} ${toRight ? 'left' : 'right'}`,
    });
  };
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (!menu.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const list = Array.from(menu.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? []);
        const i = list.indexOf(document.activeElement as HTMLElement);
        list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus();
      }
    };
    const onScroll = (e: Event) => { if (!menu.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    setTimeout(() => menu.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus(), 30);
    return () => { document.removeEventListener('pointerdown', close); window.removeEventListener('keydown', onKey); window.removeEventListener('scroll', onScroll, true); window.removeEventListener('resize', onScroll); };
  }, [open]);
  const root = typeof document !== 'undefined' ? document.querySelector('.lx') : null;
  return <>
    <motion.button ref={btn} type="button" className={className} aria-haspopup="menu" aria-expanded={open} aria-label={label} disabled={disabled}
      whileTap={{ scale: 0.95 }} transition={spring} onClick={() => { if (!open) place(); setOpen((o) => !o); }}>{trigger}</motion.button>
    {root && createPortal(<AnimatePresence>
      {open && <motion.div ref={menu} role="menu" aria-label={label} className="lx-menu" style={{ ...pos, transformOrigin: pos.origin }}
        initial={{ opacity: 0, scale: 0.5, filter: 'blur(4px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, scale: 0.6, filter: 'blur(2px)', transition: { duration: 0.14 } }}
        transition={{ type: 'spring', stiffness: 520, damping: 32, mass: 0.7 }}>
        {header && <div className="lx-menu-head">{header}</div>}
        {items.map((it, i) => <motion.button key={it.label} type="button" role="menuitem" className="lx-menu-item" data-danger={it.danger || undefined} aria-current={it.active || undefined}
          initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 + i * 0.03, duration: 0.18 }}
          onClick={() => { setOpen(false); it.onSelect(); }}>
          {it.icon}<span className="lx-grow">{it.label}</span>{it.active && <Check size={14} />}{it.hint && <kbd>{it.hint}</kbd>}
        </motion.button>)}
      </motion.div>}
    </AnimatePresence>, root)}
  </>;
}

export function StatusBadge({ status }: { status: VehicleStatus }) {
  return <span className={`lx-badge lx-badge-${status}`}><i />{STATUS_LABEL[status]}</span>;
}

export function Skeleton({ w = '100%', h = 16, r = 8, style }: { w?: number | string; h?: number | string; r?: number; style?: React.CSSProperties }) {
  return <div className="lx-skel" style={{ width: w, height: h, borderRadius: r, ...style }} aria-hidden />;
}
export function SkeletonRows({ rows = 5 }: { rows?: number }) {
  return <div className="lx-list" aria-busy="true" aria-label="Carregando">
    {Array.from({ length: rows }).map((_, i) => <div key={i} className="lx-row"><Skeleton w={64} h={48} /><div className="lx-grow" style={{ display: 'grid', gap: 8 }}><Skeleton w="45%" /><Skeleton w="25%" h={12} /></div><Skeleton w={88} h={24} r={999} /></div>)}
  </div>;
}

export function Empty({ icon, title, text, action }: { icon: React.ReactNode; title: string; text?: string; action?: React.ReactNode }) {
  return <div className="lx-empty">
    <div className="lx-empty-icon">{icon}</div>
    <div className="lx-h2">{title}</div>
    {text && <p className="lx-muted" style={{ margin: 0, maxWidth: 360 }}>{text}</p>}
    {action && <div style={{ marginTop: 8 }}>{action}</div>}
  </div>;
}

export function Field({ label, required, hint, error, children, className = '' }: { label: string; required?: boolean; hint?: string; error?: string; children: React.ReactNode; className?: string }) {
  return <label className={`lx-field ${className}`}>
    <span className="lx-label">{label}{required && <em> *</em>}</span>
    {children}
    {error ? <span className="lx-error-text" role="alert">{error}</span> : hint ? <span className="lx-hint">{hint}</span> : null}
  </label>;
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className="lx-switch" onClick={() => onChange(!checked)} />;
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; id?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const ind = useStretch(ref, '[aria-pressed=true]', [value, options.length], 'x');
  return <div className="lx-seg" role="group" ref={ref}>
    <motion.div className="lx-seg-bg" style={ind} aria-hidden />
    {options.map((o) => <motion.button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} whileTap={{ scale: 0.94 }} transition={spring}>
      <span>{o.label}</span>
    </motion.button>)}
  </div>;
}

// ---- Modal ------------------------------------------------------------------
export function Modal({ open, onClose, title, children, footer, large }: { open: boolean; onClose: () => void; title: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; large?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  // Kept in a ref so typing in the form (which re-renders the parent) never moves the cursor back to the first field.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
    window.addEventListener('keydown', onKey);
    const t = setTimeout(() => { if (!ref.current?.contains(document.activeElement)) ref.current?.querySelector<HTMLElement>('input,select,textarea,button:not([data-close])')?.focus(); }, 60);
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [open]);
  return <AnimatePresence>
    {open && <motion.div className="lx-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <motion.div ref={ref} role="dialog" aria-modal="true" className={`lx-modal ${large ? 'lx-modal-lg' : ''}`}
        initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.98 }} transition={{ duration: 0.24, ease }}>
        <div className="lx-modal-head"><div className="lx-h2">{title}</div><Button variant="ghost" iconOnly size="sm" data-close onClick={onClose} aria-label="Fechar"><X size={18} /></Button></div>
        <div className="lx-modal-body">{children}</div>
        {footer && <div className="lx-modal-foot">{footer}</div>}
      </motion.div>
    </motion.div>}
  </AnimatePresence>;
}

type ConfirmOpts = { title: string; text: string; confirm: string; danger?: boolean };
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(ConfirmCtx);

// ---- Toasts -----------------------------------------------------------------
type Toast = { id: number; kind: 'success' | 'error'; text: string };
const ToastCtx = createContext<(kind: Toast['kind'], text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function Feedback({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirm, setConfirm] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const toast = useCallback((kind: Toast['kind'], text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 6000 : 3500);
  }, []);
  const ask = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setConfirm({ ...o, resolve })), []);
  const close = (v: boolean) => { confirm?.resolve(v); setConfirm(null); };
  return <ToastCtx.Provider value={toast}><ConfirmCtx.Provider value={ask}>
    {children}
    <Modal open={!!confirm} onClose={() => close(false)} title={confirm?.title}
      footer={<><Button onClick={() => close(false)}>Cancelar</Button>{confirm?.danger
        ? <HoldButton key={confirm.title} label={`Segure para ${confirm.confirm.toLowerCase()}`} onConfirm={() => setTimeout(() => close(true), 250)} />
        : <Button variant="primary" onClick={() => close(true)}>{confirm?.confirm}</Button>}</>}>
      <p className="lx-muted" style={{ margin: 0 }}>{confirm?.text}</p>
      {confirm?.danger && <p className="lx-hint" style={{ margin: '12px 0 0' }}>Para evitar exclusões por engano, mantenha o botão pressionado até ele encher.</p>}
    </Modal>
    <div className="lx-toasts" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => <motion.div key={t.id} layout className="lx-toast" data-kind={t.kind} role={t.kind === 'error' ? 'alert' : 'status'}
          initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.22, ease }}>
          {t.kind === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}<span>{t.text}</span>
        </motion.div>)}
      </AnimatePresence>
    </div>
  </ConfirmCtx.Provider></ToastCtx.Provider>;
}
