import { Platform } from 'react-native';

/**
 * Web-only micro-interactions for the Lustosão site, driven by data attributes so any
 * React Native view can opt in with `dataSet` (see `motion()` below):
 *
 *   data-reveal="up|scale|left|right"  scroll reveal (IntersectionObserver), stagger with data-delay
 *   data-magnetic                      button follows the pointer, springs back elastically
 *   data-ripple="light|dark"           ripple that starts where the pointer touched
 *   data-tilt                          3D tilt card with a moving glare
 *   data-spotlight                     soft yellow light that follows the cursor
 *   data-hover="lift"                  hover lift feedback
 *
 * Everything animates only transform/opacity (compositor-friendly, 60fps), runs pointer
 * work in requestAnimationFrame, and switches off with prefers-reduced-motion.
 */

const STYLE_ID = 'lustosao-motion-css';
const ELASTIC = 'cubic-bezier(.34,1.56,.64,1)';
const OUT = 'cubic-bezier(.22,1,.36,1)';

const CSS = `
html.lm-ready [data-reveal]{opacity:0;translate:0 32px;transition:opacity .7s ${OUT} var(--lm-d,0ms),translate .8s ${OUT} var(--lm-d,0ms),scale .8s ${OUT} var(--lm-d,0ms)}
html.lm-ready [data-reveal="scale"]{translate:0 0;scale:.92}
html.lm-ready [data-reveal="left"]{translate:-40px 0}
html.lm-ready [data-reveal="right"]{translate:40px 0}
html.lm-ready [data-reveal].lm-in{opacity:1;translate:0 0;scale:1}

[data-magnetic]{transition:translate .5s ${ELASTIC};will-change:translate}
[data-magnetic].lm-pull{transition:translate .12s linear}

[data-ripple]{overflow:hidden;isolation:isolate}
.lm-ripple{position:absolute;border-radius:50%;pointer-events:none;z-index:-1;transform:translate(-50%,-50%) scale(0);animation:lm-ripple .6s ${OUT} forwards}
[data-ripple="dark"] .lm-ripple{background:rgba(0,0,0,.18)}
[data-ripple="light"] .lm-ripple{background:rgba(255,255,255,.28)}
@keyframes lm-ripple{to{transform:translate(-50%,-50%) scale(1);opacity:0}}

[data-tilt]{transform-style:preserve-3d;transition:transform .6s ${ELASTIC},box-shadow .4s ${OUT};will-change:transform}
[data-tilt].lm-tilting{transition:transform .1s linear,box-shadow .4s ${OUT};box-shadow:0 30px 60px -20px rgba(0,0,0,.45)}
[data-tilt]::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity .4s;background:radial-gradient(circle at var(--lm-gx,50%) var(--lm-gy,50%),rgba(255,255,255,.35),transparent 55%);mix-blend-mode:soft-light}
[data-tilt].lm-tilting::after{opacity:1}

html.lm-ready [data-reveal][data-tilt]{transition:opacity .7s ${OUT} var(--lm-d,0ms),translate .8s ${OUT} var(--lm-d,0ms),scale .8s ${OUT} var(--lm-d,0ms),transform .6s ${ELASTIC},box-shadow .4s ${OUT}}
html.lm-ready [data-reveal][data-tilt].lm-tilting{transition:opacity .7s ${OUT},translate .8s ${OUT},scale .8s ${OUT},transform .1s linear,box-shadow .4s ${OUT}}

[data-spotlight]{position:relative}
[data-spotlight]::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:1;opacity:var(--lm-so,0);transition:opacity .5s;background:radial-gradient(520px circle at var(--lm-sx,50%) var(--lm-sy,50%),rgba(255,193,7,.16),transparent 60%)}

[data-hover="lift"]{transition:translate .45s ${ELASTIC},box-shadow .35s ${OUT},border-color .25s}
[data-hover="lift"]:hover{translate:0 -6px;box-shadow:0 22px 40px -18px rgba(0,0,0,.5);border-color:rgba(255,193,7,.7)!important}

[data-shimmer]{position:relative;overflow:hidden}
[data-shimmer]::after{content:"";position:absolute;inset:0;transform:translateX(-100%);background:linear-gradient(90deg,transparent,rgba(255,255,255,.14),transparent);animation:lm-shimmer 1.3s ease-in-out infinite}
@keyframes lm-shimmer{to{transform:translateX(100%)}}

[data-hover="fade"]{transition:opacity .18s ease,filter .18s ease}
[data-hover="fade"]:hover{filter:brightness(1.08)}
[data-hover="fade"]:active{opacity:.8}
[data-hover="tint"]{transition:background-color .2s ease}
[data-hover="tint"]:hover{background-color:rgba(255,193,7,.12)}

[data-navlink]{position:relative}
[data-navlink]::after{content:"";position:absolute;left:12px;right:12px;bottom:6px;height:2px;background:#FFC107;transform:scaleX(0);transform-origin:right;transition:transform .35s ${OUT}}
[data-navlink]:hover::after,[data-navlink="active"]::after{transform:scaleX(1);transform-origin:left}

.lm-cursor-dot,.lm-cursor-ring{position:fixed;left:0;top:0;pointer-events:none;z-index:2147483646;border-radius:50%;will-change:transform}
.lm-cursor-dot{width:8px;height:8px;margin:-4px 0 0 -4px;background:#FFC107}
.lm-cursor-ring{width:38px;height:38px;margin:-19px 0 0 -19px;border:1.5px solid rgba(255,193,7,.85);transition:width .3s ${ELASTIC},height .3s ${ELASTIC},margin .3s ${ELASTIC},background-color .3s,border-color .3s,opacity .3s}
html.lm-cursor-hover .lm-cursor-ring{width:64px;height:64px;margin:-32px 0 0 -32px;background:rgba(255,193,7,.12);border-color:#FFC107}
html.lm-cursor-down .lm-cursor-ring{width:30px;height:30px;margin:-15px 0 0 -15px}
html.lm-cursor-text .lm-cursor-ring,html.lm-cursor-hidden .lm-cursor-ring,html.lm-cursor-hidden .lm-cursor-dot{opacity:0}
html.lm-cursor, html.lm-cursor *{cursor:none!important}
html.lm-cursor input, html.lm-cursor textarea{cursor:text!important}

@media (prefers-reduced-motion: reduce){
  html.lm-ready [data-reveal]{opacity:1!important;translate:none!important;scale:none!important;transition:none!important}
  [data-magnetic],[data-tilt],[data-hover="lift"]{transition:none!important;translate:none!important}
  .lm-ripple{display:none}
}
`;

const INTERACTIVE = '[data-magnetic],[data-tilt],[role="button"],[role="link"],a,button';

/** Spread into a React Native view to opt into a web interaction: `<View {...motion({ reveal: 'up' })} />`. */
export function motion(data: Record<string, string | number | boolean | undefined>): Record<string, unknown> {
  if (Platform.OS !== 'web') return {};
  const dataSet: Record<string, string> = {};
  Object.entries(data).forEach(([key, value]) => { if (value !== undefined && value !== false) dataSet[key] = value === true ? '' : String(value); });
  return { dataSet };
}

let installed = 0;
let teardown: (() => void) | null = null;

/** Installs the shared listeners once; returns a release function (ref-counted). */
export function installMotion(options: { cursor?: boolean } = {}): () => void {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined') return () => {};
  installed += 1;
  if (installed === 1) teardown = setup(options.cursor !== false);
  return () => {
    installed -= 1;
    if (installed === 0 && teardown) { teardown(); teardown = null; }
  };
}

function setup(withCursor: boolean) {
  const doc = document;
  const root = doc.documentElement;
  if (!doc.getElementById(STYLE_ID)) {
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    doc.head.appendChild(style);
  }
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  root.classList.add('lm-ready');
  const cleanups: Array<() => void> = [];
  const on = <K extends keyof DocumentEventMap>(type: K, fn: (e: DocumentEventMap[K]) => void, opts: AddEventListenerOptions = { passive: true }) => {
    doc.addEventListener(type, fn as EventListener, opts);
    cleanups.push(() => doc.removeEventListener(type, fn as EventListener, opts));
  };

  // --- Scroll reveal with stagger -------------------------------------------------------
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target as HTMLElement;
      const delay = el.dataset.delay;
      if (delay) el.style.setProperty('--lm-d', `${delay}ms`);
      el.classList.add('lm-in');
      observer.unobserve(el);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  const watch = (scope: ParentNode) => scope.querySelectorAll<HTMLElement>('[data-reveal]:not(.lm-in)').forEach((el) => observer.observe(el));
  watch(doc);
  const mutations = new MutationObserver((records) => {
    records.forEach((record) => record.addedNodes.forEach((node) => {
      if (!(node instanceof HTMLElement)) return;
      if (node.matches('[data-reveal]')) observer.observe(node);
      watch(node);
    }));
  });
  mutations.observe(doc.body, { childList: true, subtree: true });
  cleanups.push(() => { observer.disconnect(); mutations.disconnect(); });

  // --- Ripple from the touch origin -----------------------------------------------------
  on('pointerdown', (event) => {
    if (reduce) return;
    const host = (event.target as Element | null)?.closest?.('[data-ripple]') as HTMLElement | null;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    const size = Math.hypot(rect.width, rect.height) * 2;
    const ripple = doc.createElement('span');
    ripple.className = 'lm-ripple';
    ripple.style.cssText = `left:${event.clientX - rect.left}px;top:${event.clientY - rect.top}px;width:${size}px;height:${size}px`;
    host.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
  });

  if (reduce || !finePointer) return () => { cleanups.forEach((fn) => fn()); root.classList.remove('lm-ready'); };

  // --- Pointer-driven effects, batched in one rAF per frame ------------------------------
  let pointerX = -100; let pointerY = -100; let target: Element | null = null; let queued = false;
  let magnet: HTMLElement | null = null; let tilt: HTMLElement | null = null; let spot: HTMLElement | null = null;

  const release = () => {
    if (magnet) { magnet.classList.remove('lm-pull'); magnet.style.translate = ''; magnet = null; }
    if (tilt) { tilt.classList.remove('lm-tilting'); tilt.style.transform = ''; tilt = null; }
  };
  const apply = () => {
    queued = false;
    const el = target as HTMLElement | null;
    const nextMagnet = el?.closest?.('[data-magnetic]') as HTMLElement | null ?? null;
    const nextTilt = el?.closest?.('[data-tilt]') as HTMLElement | null ?? null;
    const nextSpot = el?.closest?.('[data-spotlight]') as HTMLElement | null ?? null;
    if (magnet && magnet !== nextMagnet) { magnet.classList.remove('lm-pull'); magnet.style.translate = ''; }
    if (tilt && tilt !== nextTilt) { tilt.classList.remove('lm-tilting'); tilt.style.transform = ''; }
    if (spot && spot !== nextSpot) spot.style.setProperty('--lm-so', '0');
    magnet = nextMagnet; tilt = nextTilt; spot = nextSpot;
    if (magnet) {
      const r = magnet.getBoundingClientRect();
      const dx = pointerX - (r.left + r.width / 2); const dy = pointerY - (r.top + r.height / 2);
      const pull = 0.32; const max = 16;
      magnet.classList.add('lm-pull');
      magnet.style.translate = `${Math.max(-max, Math.min(max, dx * pull))}px ${Math.max(-max, Math.min(max, dy * pull))}px`;
    }
    if (tilt) {
      const r = tilt.getBoundingClientRect();
      const px = (pointerX - r.left) / r.width; const py = (pointerY - r.top) / r.height;
      tilt.classList.add('lm-tilting');
      tilt.style.transform = `perspective(900px) rotateX(${(0.5 - py) * 9}deg) rotateY(${(px - 0.5) * 11}deg) translateZ(0)`;
      tilt.style.setProperty('--lm-gx', `${px * 100}%`); tilt.style.setProperty('--lm-gy', `${py * 100}%`);
    }
    if (spot) {
      const r = spot.getBoundingClientRect();
      spot.style.setProperty('--lm-sx', `${pointerX - r.left}px`); spot.style.setProperty('--lm-sy', `${pointerY - r.top}px`); spot.style.setProperty('--lm-so', '1');
    }
  };
  on('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    pointerX = event.clientX; pointerY = event.clientY; target = event.target as Element;
    if (!queued) { queued = true; requestAnimationFrame(apply); }
  });
  on('pointerleave', () => { target = null; release(); });
  on('scroll', () => { if (target && !queued) { queued = true; requestAnimationFrame(apply); } }, { passive: true, capture: true });

  // --- Custom cursor: instant dot + elastic ring that only animates while moving ---------
  if (withCursor) {
    const dot = doc.createElement('div'); dot.className = 'lm-cursor-dot'; dot.setAttribute('aria-hidden', 'true');
    const ring = doc.createElement('div'); ring.className = 'lm-cursor-ring'; ring.setAttribute('aria-hidden', 'true');
    doc.body.append(dot, ring);
    root.classList.add('lm-cursor', 'lm-cursor-hidden');
    let ringX = -100; let ringY = -100; let frame = 0;
    const follow = () => {
      ringX += (pointerX - ringX) * 0.2; ringY += (pointerY - ringY) * 0.2;
      ring.style.transform = `translate3d(${ringX}px,${ringY}px,0)`;
      frame = Math.abs(pointerX - ringX) + Math.abs(pointerY - ringY) > 0.3 ? requestAnimationFrame(follow) : 0;
    };
    on('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return;
      root.classList.remove('lm-cursor-hidden');
      dot.style.transform = `translate3d(${event.clientX}px,${event.clientY}px,0)`;
      const el = event.target as Element;
      root.classList.toggle('lm-cursor-hover', !!el.closest?.(INTERACTIVE));
      root.classList.toggle('lm-cursor-text', !!el.closest?.('input,textarea'));
      if (!frame) frame = requestAnimationFrame(follow);
    });
    on('pointerdown', () => root.classList.add('lm-cursor-down'));
    on('pointerup', () => root.classList.remove('lm-cursor-down'));
    const hide = () => root.classList.add('lm-cursor-hidden');
    doc.documentElement.addEventListener('mouseleave', hide);
    cleanups.push(() => {
      doc.documentElement.removeEventListener('mouseleave', hide);
      cancelAnimationFrame(frame); dot.remove(); ring.remove();
      root.classList.remove('lm-cursor', 'lm-cursor-hidden', 'lm-cursor-hover', 'lm-cursor-text', 'lm-cursor-down');
    });
  }

  return () => { release(); cleanups.forEach((fn) => fn()); root.classList.remove('lm-ready'); };
}

/** Eased programmatic scroll (smooth scrolling) for a React Native ScrollView. */
export function smoothScrollTo(
  scroller: { scrollTo: (options: { y: number; animated?: boolean }) => void } | null | undefined,
  from: number,
  to: number,
  reduceMotion: boolean,
) {
  if (!scroller) return;
  if (reduceMotion || Platform.OS !== 'web') { scroller.scrollTo({ y: to, animated: !reduceMotion }); return; }
  const distance = to - from;
  const duration = Math.max(420, Math.min(1100, Math.abs(distance) * 0.45));
  const start = performance.now();
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    scroller.scrollTo({ y: from + distance * ease(t), animated: false });
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
