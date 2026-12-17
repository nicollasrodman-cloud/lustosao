import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import type { VehicleStatus } from './api';
import { STATUS_LABEL } from './api';

export const spring = { type: 'spring', stiffness: 520, damping: 38, mass: 0.8 } as const;
export const ease = [0.2, 0.8, 0.2, 1] as const;

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'danger' | 'ghost' | 'default'; size?: 'sm' | 'lg'; icon?: React.ReactNode; loading?: boolean; iconOnly?: boolean;
};
/** Button with hover, press (scale), loading and disabled states. */
export function Button({ variant = 'default', size, icon, loading, iconOnly, className = '', children, disabled, ...rest }: BtnProps) {
  const cls = ['lx-btn', variant !== 'default' && `lx-btn-${variant}`, size && `lx-btn-${size}`, iconOnly && 'lx-icon-btn', className].filter(Boolean).join(' ');
  return (
    <motion.button whileTap={disabled || loading ? undefined : { scale: 0.96 }} transition={spring} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...(rest as any)}>
      {loading ? <Loader2 size={16} className="lx-spin" /> : icon}
      {children}
    </motion.button>
  );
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

export function Segmented<T extends string>({ value, options, onChange, id }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; id: string }) {
  return <div className="lx-seg" role="group">
    {options.map((o) => <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
      {value === o.value && <motion.div layoutId={`seg-${id}`} className="lx-seg-bg" transition={spring} />}
      <span>{o.label}</span>
    </button>)}
  </div>;
}

// ---- Modal ------------------------------------------------------------------
export function Modal({ open, onClose, title, children, footer, large }: { open: boolean; onClose: () => void; title: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; large?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    setTimeout(() => ref.current?.querySelector<HTMLElement>('input,select,textarea,button:not([data-close])')?.focus(), 60);
    return () => { window.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [open, onClose]);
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
      footer={<><Button onClick={() => close(false)}>Cancelar</Button><Button variant={confirm?.danger ? 'danger' : 'primary'} onClick={() => close(true)}>{confirm?.confirm}</Button></>}>
      <p className="lx-muted" style={{ margin: 0 }}>{confirm?.text}</p>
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
