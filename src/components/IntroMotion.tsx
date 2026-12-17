import React, { useEffect, useState } from 'react';
import { Platform } from 'react-native';

// Opening graphic motion for the vehicles site: yellow speed bars sweep across, the logo
// sharpens in, a line draws under it, then the curtain lifts. Once per visit, and never
// for people who asked the system to reduce motion. Plain DOM so CSS animations apply.
const KEY = 'lx-intro-seen';
const CSS = `
.lxi{position:fixed;inset:0;z-index:2147483000;background:#0A0A0A;overflow:hidden;display:flex;align-items:center;justify-content:center;pointer-events:none;animation:lxLift .7s cubic-bezier(.7,0,.2,1) 1.6s forwards}
.lxi-bar{position:absolute;left:-10%;width:120%;background:#FFC107;transform:translateX(-120%) skewX(-24deg);animation:lxBar 1.1s cubic-bezier(.7,0,.2,1) forwards}
.lxi-logo{display:flex;flex-direction:column;align-items:center;gap:14px;opacity:0;animation:lxLogo .7s cubic-bezier(.2,.8,.2,1) .55s forwards}
.lxi-logo img{width:240px;height:80px;object-fit:contain}
.lxi-line{width:200px;height:2px;background:#FFC107;transform-origin:left center;transform:scaleX(0);animation:lxLine .6s cubic-bezier(.2,.8,.2,1) .9s forwards}
@keyframes lxBar{0%{transform:translateX(-120%) skewX(-24deg)}55%{transform:translateX(0) skewX(-24deg)}100%{transform:translateX(130%) skewX(-24deg)}}
@keyframes lxLogo{0%{opacity:0;transform:scale(.86);filter:blur(10px)}100%{opacity:1;transform:none;filter:blur(0)}}
@keyframes lxLine{to{transform:scaleX(1)}}
@keyframes lxLift{to{clip-path:inset(0 0 100% 0)}}
`;

export function IntroMotion() {
  const [show, setShow] = useState(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
    try { return !sessionStorage.getItem(KEY) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
  });
  useEffect(() => {
    if (!show) return;
    (window as any).__lxIntro = true;
    try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode */ }
    const t = setTimeout(() => setShow(false), 2400);
    return () => clearTimeout(t);
  }, [show]);
  if (!show) return null;
  const bars: [string, number, number, number][] = [['34%', 10, 0, 1], ['46%', 22, 0.08, 0.9], ['62%', 6, 0.16, 0.7]];
  return React.createElement('div', { className: 'lxi', 'aria-hidden': true },
    React.createElement('style', null, CSS),
    ...bars.map(([top, h, delay, opacity], i) => React.createElement('div', { key: i, className: 'lxi-bar', style: { top, height: h, opacity, animationDelay: `${delay}s` } })),
    React.createElement('div', { className: 'lxi-logo' },
      React.createElement('img', { src: '/images/logo-lustosao-veiculos-branca.png', alt: '' }),
      React.createElement('div', { className: 'lxi-line' })));
}
