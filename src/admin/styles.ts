// Admin panel stylesheet. Spacing follows an 8px grid; colors come from CSS variables so the
// light and dark themes share every rule.
export const ADMIN_CSS = `
.lx{--bg:#0A0A0B;--surface:#121214;--card:#17171A;--card-2:#1D1D21;--border:#26262B;--border-2:#33333A;--text:#F4F4F5;--muted:#A1A1AA;--faint:#71717A;
  --accent:#FFC107;--accent-ink:#141414;--accent-soft:rgba(255,193,7,.12);--danger:#F05252;--danger-soft:rgba(240,82,82,.12);--ok:#22A06B;--ok-soft:rgba(34,160,107,.14);
  --info:#3B82F6;--info-soft:rgba(59,130,246,.14);--warn:#F59E0B;--warn-soft:rgba(245,158,11,.14);--shadow:0 16px 40px -16px rgba(0,0,0,.6);
  --r-sm:8px;--r:12px;--r-lg:16px;--side:264px;
  position:fixed;inset:0;display:flex;background:var(--bg);color:var(--text);font-family:Satoshi,Inter,system-ui,-apple-system,Arial,sans-serif;font-size:14px;line-height:1.5;
  -webkit-font-smoothing:antialiased;color-scheme:dark;overflow:hidden}
.lx[data-theme=light]{--bg:#F5F5F6;--surface:#FFFFFF;--card:#FFFFFF;--card-2:#F7F7F8;--border:#E6E6E9;--border-2:#D6D6DB;--text:#18181B;--muted:#5F5F69;--faint:#8A8A94;
  --accent-soft:rgba(255,193,7,.18);--shadow:0 16px 40px -20px rgba(0,0,0,.25);color-scheme:light}
.lx *,.lx *::before,.lx *::after{box-sizing:border-box}
:where(.lx) :where(button,input,select,textarea){font:inherit;color:inherit}
:where(.lx) :where(a){color:inherit;text-decoration:none}
.lx :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.lx ::selection{background:var(--accent);color:var(--accent-ink)}

/* Sidebar */
.lx-side{width:var(--side);flex-shrink:0;background:var(--surface);border-right:1px solid var(--border);display:flex;flex-direction:column;padding:16px;gap:8px;transition:width .28s cubic-bezier(.2,.8,.2,1);z-index:40}
.lx[data-collapsed=true] .lx-side{width:80px}
.lx-brand{display:flex;align-items:center;gap:12px;padding:8px;min-height:48px}
.lx-logo{width:36px;height:36px;border-radius:10px;background:var(--accent);color:var(--accent-ink);display:grid;place-items:center;font-weight:900;font-size:16px;flex-shrink:0}
.lx-logo-mini{display:none}
.lx[data-collapsed=true] .lx-logo-mini{display:grid}
.lx-brand-img{display:flex;align-items:center;padding:6px 10px;border-radius:12px}
.lx-brand-img img{width:168px;height:auto;display:block}
.lx[data-theme=light] .lx-brand-img{background:#141414}
.lx-login-logo{align-self:center;width:200px;height:auto;margin-bottom:4px;filter:drop-shadow(0 6px 18px rgba(255,160,0,.18))}
.lx-brand-text{font-weight:800;font-size:16px;white-space:nowrap;letter-spacing:-.01em}
.lx-brand-text small{display:block;font-size:11px;font-weight:600;color:var(--faint);letter-spacing:.08em;text-transform:uppercase}
.lx-nav{display:flex;flex-direction:column;gap:2px;flex:1;overflow-y:auto;overflow-x:hidden;margin:8px -4px 0;padding:0 4px}
.lx-nav-label{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--faint);padding:16px 12px 8px;white-space:nowrap}
.lx[data-collapsed=true] .lx-nav-label,.lx[data-collapsed=true] .lx-hide-c{display:none}
.lx-item{position:relative;display:flex;align-items:center;gap:12px;min-height:44px;padding:0 12px;border-radius:10px;border:0;background:none;cursor:pointer;color:var(--muted);font-weight:600;text-align:left;width:100%;white-space:nowrap}
.lx-item:hover{color:var(--text);background:var(--card-2)}
.lx-item[aria-current=page]{color:var(--text)}
.lx-nav{position:relative}
.lx-item-bg{position:absolute;border-radius:10px;background:var(--card-2);border:1px solid var(--border-2);z-index:0;pointer-events:none}
.lx-item-bg::before{content:"";position:absolute;left:-1px;top:22%;bottom:22%;width:3px;border-radius:0 3px 3px 0;background:var(--accent)}
.lx-nav .lx-item{background:none!important}
.lx-nav .lx-item:hover{color:var(--text)}
.lx-nav .lx-item:hover:not([aria-current=page])::after{content:"";position:absolute;inset:0;border-radius:10px;background:var(--card-2);opacity:.5;z-index:-1}
.lx-item>*:not(.lx-item-bg){position:relative;z-index:1}
.lx-item svg{flex-shrink:0}
.lx-item[aria-current=page] svg{color:var(--accent)}
.lx-count{margin-left:auto;min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:var(--card);border:1px solid var(--border);font-size:11px;font-weight:700;display:grid;place-items:center;color:var(--muted)}
.lx-sub{display:flex;flex-direction:column;gap:2px;margin:2px 0 4px 22px;padding-left:12px;border-left:1px solid var(--border)}
.lx-sub .lx-item{min-height:36px;font-size:13px}
.lx-side-foot{display:flex;flex-direction:column;gap:2px;border-top:1px solid var(--border);padding-top:8px}
.lx[data-collapsed=true] .lx-item{justify-content:center;padding:0}
.lx[data-collapsed=true] .lx-sub{display:none}

/* Main */
.lx-main{flex:1;min-width:0;display:flex;flex-direction:column}
.lx-top{height:64px;flex-shrink:0;display:flex;align-items:center;gap:8px;padding:0 24px;border-bottom:1px solid var(--border);background:var(--surface)}
.lx-crumbs{display:flex;align-items:center;gap:8px;color:var(--faint);font-weight:600;min-width:0;white-space:nowrap;overflow:hidden}
.lx-crumbs b{color:var(--text);font-weight:700;overflow:hidden;text-overflow:ellipsis}
.lx-top-actions{margin-left:auto;display:flex;align-items:center;gap:8px}
.lx-avatar{width:36px;height:36px;border-radius:50%;background:var(--accent);color:var(--accent-ink);display:grid;place-items:center;font-weight:800}
.lx-scroll{flex:1;overflow-y:auto;overflow-x:hidden;scroll-behavior:smooth}
.lx-page{padding:32px;max-width:1360px;margin:0 auto;width:100%}
.lx-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:24px}
.lx-h1{font-size:28px;font-weight:800;letter-spacing:-.02em;margin:0;line-height:1.2}
.lx-lead{color:var(--muted);margin:4px 0 0}
.lx-h2{font-size:16px;font-weight:700;margin:0}

/* Cards & grid */
.lx-card{background:var(--card);border:1px solid var(--border);border-radius:var(--r-lg)}
.lx-card-pad{padding:24px}
.lx-card-head{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px 24px;border-bottom:1px solid var(--border);min-height:64px}
.lx-grid{display:grid;gap:16px}
.lx-kpis{grid-template-columns:repeat(6,minmax(0,1fr))}
.lx-kpi{padding:20px;display:flex;flex-direction:column;gap:16px;cursor:pointer;text-align:left;transition:border-color .2s,transform .2s}
.lx-kpi:hover{border-color:var(--border-2)}
.lx-kpi-icon{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;background:var(--card-2);border:1px solid var(--border)}
.lx-kpi-value{font-size:32px;font-weight:800;letter-spacing:-.03em;line-height:1}
.lx-kpi-label{color:var(--muted);font-weight:600;font-size:13px}
.lx-kpi.is-accent{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.lx-kpi.is-accent .lx-kpi-label{color:rgba(20,20,20,.72)}
.lx-kpi.is-accent .lx-kpi-icon{background:rgba(255,255,255,.35);border-color:transparent}
.lx-two{grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)}
.lx-list{display:flex;flex-direction:column}
.lx-row{display:flex;align-items:center;gap:16px;padding:12px 24px;border-bottom:1px solid var(--border);min-height:64px}
.lx-row:last-child{border-bottom:0}
.lx-row-btn{width:100%;background:none;border:0;border-bottom:1px solid var(--border);cursor:pointer;text-align:left}
.lx-row-btn:hover{background:var(--card-2)}
.lx-thumb{width:64px;height:48px;border-radius:8px;object-fit:cover;background:var(--card-2);border:1px solid var(--border);flex-shrink:0;display:grid;place-items:center;color:var(--faint)}
.lx-grow{flex:1;min-width:0}
.lx-title{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lx-sub-text{color:var(--muted);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lx-muted{color:var(--muted)}
.lx-faint{color:var(--faint);font-size:12px}

/* Buttons */
.lx-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:0 16px;border-radius:10px;border:1px solid var(--border-2);background:var(--card);cursor:pointer;font-weight:700;white-space:nowrap;transition:background .15s,border-color .15s,opacity .15s,color .15s}
.lx-btn:hover:not(:disabled){background:var(--card-2);border-color:var(--faint)}
.lx-btn:disabled{opacity:.5;cursor:not-allowed}
.lx-btn-primary{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.lx-btn-primary:hover:not(:disabled){background:#FFCD38;border-color:#FFCD38}
.lx-btn-danger{background:var(--danger);border-color:var(--danger);color:#fff}
.lx-btn-danger:hover:not(:disabled){background:#E03E3E;border-color:#E03E3E}
.lx-btn-ghost{background:none;border-color:transparent}
.lx-btn-ghost:hover:not(:disabled){background:var(--card-2);border-color:transparent}
.lx-btn-sm{min-height:32px;padding:0 12px;font-size:13px;border-radius:8px}
.lx-btn-lg{min-height:48px;padding:0 24px}
.lx-icon-btn{width:40px;min-height:40px;padding:0}
.lx-btn-sm.lx-icon-btn{width:32px}
.lx-spin{animation:lx-spin 1s linear infinite}
@keyframes lx-spin{to{transform:rotate(360deg)}}

/* Badges */
.lx-badge{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:999px;font-size:12px;font-weight:700;white-space:nowrap;background:var(--card-2);color:var(--muted);border:1px solid var(--border)}
.lx-badge i{width:6px;height:6px;border-radius:50%;background:currentColor}
.lx-badge-disponivel{background:var(--ok-soft);color:var(--ok);border-color:transparent}
.lx-badge-reservado{background:var(--warn-soft);color:var(--warn);border-color:transparent}
.lx-badge-vendido{background:var(--info-soft);color:var(--info);border-color:transparent}
.lx-badge-rascunho{background:var(--card-2);color:var(--muted)}
.lx-badge-hidden{background:var(--danger-soft);color:var(--danger);border-color:transparent}
.lx-badge-star{background:var(--accent-soft);color:#C98F00;border-color:transparent}
.lx:not([data-theme=light]) .lx-badge-star{color:var(--accent)}

/* Forms */
.lx-field{display:flex;flex-direction:column;gap:8px;min-width:0}
.lx-label{font-size:13px;font-weight:700;color:var(--text)}
.lx-label em{font-style:normal;color:var(--danger)}
.lx-hint{font-size:12px;color:var(--faint)}
.lx-error-text{font-size:12px;color:var(--danger);font-weight:600}
.lx-input,.lx-select,.lx-textarea{width:100%;min-height:44px;padding:0 14px;border-radius:10px;border:1px solid var(--border-2);background:var(--surface);transition:border-color .15s,box-shadow .15s}
.lx-textarea{padding:12px 14px;min-height:120px;resize:vertical}
.lx-input:focus,.lx-select:focus,.lx-textarea:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.lx-input[aria-invalid=true],.lx-select[aria-invalid=true]{border-color:var(--danger)}
.lx-input-icon{position:relative}
.lx-input-icon svg{position:absolute;left:14px;top:50%;transform:translateY(-50%);color:var(--faint);pointer-events:none}
.lx-input-icon .lx-input{padding-left:42px}
.lx-form-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px 16px}
.lx-mt-24{margin-top:24px}
.lx-span-2{grid-column:span 2}.lx-span-4{grid-column:1/-1}
.lx-chips{display:flex;flex-wrap:wrap;gap:8px}
.lx-chip{display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 12px;border-radius:999px;border:1px solid var(--border-2);background:var(--surface);cursor:pointer;font-weight:600;font-size:13px}
.lx-chip[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.lx-seg{position:relative;display:inline-flex;padding:4px;gap:4px;border-radius:12px;background:var(--card-2);border:1px solid var(--border)}
.lx-seg button{min-height:32px;padding:0 12px;border-radius:8px;border:0;background:none;cursor:pointer;font-weight:700;color:var(--muted);position:relative}
.lx-seg button[aria-pressed=true]{color:var(--text)}
.lx-seg-bg{position:absolute;border-radius:8px;pointer-events:none;background:var(--card);border:1px solid var(--border-2);z-index:0}
.lx-seg button span{position:relative;z-index:1}
.lx-seg button{z-index:1}
.lx-switch{position:relative;width:44px;height:24px;border-radius:999px;background:var(--border-2);border:0;cursor:pointer;flex-shrink:0;transition:background .2s}
.lx-switch[aria-checked=true]{background:var(--ok)}
.lx-switch::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:999px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .32s cubic-bezier(.3,1.4,.5,1),width .22s cubic-bezier(.2,.8,.2,1)}
.lx-switch[aria-checked=true]::after{transform:translateX(20px)}
.lx-switch:active::after{width:25px}
.lx-switch[aria-checked=true]:active::after{transform:translateX(13px)}
.lx-switch:focus-visible{outline:2px solid var(--accent);outline-offset:2px}

/* Table */
.lx-table{width:100%;border-collapse:collapse}
.lx-table th{text-align:left;font-size:12px;font-weight:700;color:var(--faint);text-transform:uppercase;letter-spacing:.06em;padding:12px 16px;border-bottom:1px solid var(--border);white-space:nowrap}
.lx-table td{padding:12px 16px;border-bottom:1px solid var(--border);vertical-align:middle}
.lx-table tr:last-child td{border-bottom:0}
.lx-table tbody tr{transition:background .15s}
.lx-table tbody tr:hover{background:var(--card-2)}
.lx-price-old{text-decoration:line-through;color:var(--faint);font-size:12px;display:block}

/* Skeleton, empty, toast, modal */
.lx-skel{background:linear-gradient(90deg,var(--card-2) 0%,var(--border) 50%,var(--card-2) 100%);background-size:200% 100%;animation:lx-shimmer 1.4s ease-in-out infinite;border-radius:8px}
@keyframes lx-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}
.lx-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:8px;padding:48px 24px}
.lx-empty-icon{width:56px;height:56px;border-radius:16px;display:grid;place-items:center;background:var(--card-2);border:1px solid var(--border);color:var(--accent);margin-bottom:8px}
.lx-toasts{position:fixed;right:24px;bottom:24px;display:flex;flex-direction:column;gap:8px;z-index:100;pointer-events:none}
.lx-toast{pointer-events:auto;display:flex;align-items:flex-start;gap:12px;min-width:280px;max-width:400px;padding:14px 16px;border-radius:12px;background:var(--card);border:1px solid var(--border-2);box-shadow:var(--shadow);font-weight:600}
.lx-toast[data-kind=success] svg{color:var(--ok)}.lx-toast[data-kind=error] svg{color:var(--danger)}
.lx-overlay{position:fixed;inset:0;background:rgba(0,0,0,.55);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);z-index:80;display:flex;align-items:center;justify-content:center;padding:24px}
.lx-modal{width:100%;max-width:520px;max-height:calc(100dvh - 48px);overflow:auto;background:var(--card);border:1px solid var(--border-2);border-radius:20px;box-shadow:var(--shadow)}
.lx-modal-lg{max-width:760px}
.lx-modal-head{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:20px 24px;border-bottom:1px solid var(--border)}
.lx-modal-body{padding:24px}
.lx-modal-foot{display:flex;justify-content:flex-end;gap:8px;padding:16px 24px;border-top:1px solid var(--border);flex-wrap:wrap}

/* Photos */
.lx-drop{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:32px 16px;border:1.5px dashed var(--border-2);border-radius:var(--r-lg);text-align:center;cursor:pointer;transition:border-color .2s,background .2s}
.lx-drop:hover,.lx-drop[data-over=true]{border-color:var(--accent);background:var(--accent-soft)}
.lx-photos{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:16px;margin-top:16px}
.lx-photo{position:relative;border-radius:12px;overflow:hidden;border:1px solid var(--border);background:var(--card-2);aspect-ratio:4/3;cursor:grab;user-select:none}
.lx-photo img{width:100%;height:100%;object-fit:contain;display:block;background:#0d0d0d;pointer-events:none}
.lx-photo[data-dragging=true]{opacity:.4}
.lx-photo[data-over=true]{outline:2px solid var(--accent);outline-offset:2px}
.lx-photo-tag{position:absolute;top:8px;left:8px}
.lx-photo-bar{position:absolute;inset:auto 0 0 0;display:flex;gap:4px;justify-content:flex-end;padding:8px;background:linear-gradient(transparent,rgba(0,0,0,.7))}
.lx-photo-bar .lx-btn{background:rgba(20,20,20,.8);border-color:rgba(255,255,255,.15);color:#fff}
.lx-photo-bar .lx-btn:hover:not(:disabled){background:#000}
.lx-progress{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:rgba(0,0,0,.6);color:#fff;font-weight:700}
.lx-progress-track{width:70%;height:6px;border-radius:999px;background:rgba(255,255,255,.2);overflow:hidden}
.lx-progress-fill{height:100%;background:var(--accent);transition:width .2s}

/* Agenda */
.lx-cal{display:grid;grid-template-columns:64px repeat(7,minmax(0,1fr));position:relative}
.lx-cal-head{position:sticky;top:0;z-index:5;background:var(--card);border-bottom:1px solid var(--border)}
.lx-cal-day{padding:12px 8px;border-left:1px solid var(--border);display:flex;flex-direction:column;align-items:center;gap:4px}
.lx-cal-day b{display:block;font-size:22px;font-weight:800;letter-spacing:-.02em}
.lx-cal-day span{font-size:12px;font-weight:700;color:var(--faint);text-transform:uppercase;letter-spacing:.06em}
.lx-cal-day b{width:40px;height:40px;display:grid;place-items:center}
.lx-cal-day[data-today=true] b{background:var(--accent);color:var(--accent-ink);border-radius:50%;font-size:18px}
.lx-cal-hours{position:relative}
.lx-cal-hour{height:56px;font-size:11px;color:var(--faint);text-align:right;padding-right:8px;transform:translateY(-7px)}
.lx-cal-col{position:relative;border-left:1px solid var(--border);background-image:linear-gradient(var(--border) 1px,transparent 1px);background-size:100% 56px;cursor:copy}
.lx-cal-col[data-today=true]{background-color:rgba(255,193,7,.05)}
.lx-event{position:absolute;left:4px;right:4px;border-radius:8px;padding:6px 8px;overflow:hidden;cursor:pointer;border:0;text-align:left;color:#fff;font-size:12px;line-height:1.3;box-shadow:0 1px 0 rgba(0,0,0,.2)}
.lx-event b{display:block;font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lx-event[data-status=cancelado]{opacity:.55;text-decoration:line-through}
.lx-event[data-status=concluido]{opacity:.7}
.lx-now{position:absolute;left:0;right:0;height:2px;background:var(--danger);z-index:3;pointer-events:none}
.lx-now::before{content:"";position:absolute;left:-5px;top:-4px;width:10px;height:10px;border-radius:50%;background:var(--danger)}
.lx-dot{width:10px;height:10px;border-radius:50%;flex-shrink:0;display:inline-block}
.lx-daystrip{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.lx-daystrip button{display:flex;flex-direction:column;align-items:center;gap:2px;min-height:56px;border-radius:12px;border:1px solid var(--border);background:var(--card);cursor:pointer;font-weight:700;position:relative}
.lx-daystrip button span{font-size:11px;color:var(--faint);text-transform:uppercase}
.lx-daystrip button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.lx-daystrip button[aria-pressed=true] span{color:rgba(20,20,20,.7)}
.lx-daystrip button i{position:absolute;bottom:6px;width:4px;height:4px;border-radius:50%;background:currentColor}

/* Ad preview */
.lx-ad{border-radius:16px;overflow:hidden;background:#fff;color:#111;border:1px solid #E5E5E5;max-width:360px}
.lx-ad-img{aspect-ratio:4/3;background:#EEE;display:grid;place-items:center;color:#888;position:relative}
.lx-ad-img img{width:100%;height:100%;object-fit:cover}
.lx-ad-body{padding:16px}
.lx-ad-brand{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#777}
.lx-ad-model{font-size:20px;font-weight:900;margin-top:2px}
.lx-ad-price{font-size:22px;font-weight:900;margin-top:8px}
.lx-ad-cta{margin-top:12px;background:#FFC107;border-radius:10px;padding:12px;text-align:center;font-weight:800}

/* Login */
/* Login: dark glass card under a soft light beam. Big, stacked targets (Fitts) and instant feedback (Doherty). */
.lx-login{flex:1;display:grid;place-items:center;padding:24px;overflow:auto;position:relative;background:#05050A;color:#fff;isolation:isolate}
.lx-login-beam{position:absolute;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(60% 45% at 50% 22%,rgba(255,193,7,.07),transparent 70%),linear-gradient(118deg,transparent 52%,rgba(255,255,255,.13) 62%,rgba(255,255,255,.04) 70%,transparent 80%);filter:blur(18px)}
.lx-login-card{width:100%;max-width:372px;padding:34px 34px 28px;border-radius:34px;background:linear-gradient(160deg,rgba(255,255,255,.10),rgba(255,255,255,.03) 45%,rgba(255,255,255,.05));border:1px solid rgba(255,255,255,.12);box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 40px 80px -30px rgba(0,0,0,.9);backdrop-filter:blur(22px) saturate(140%);-webkit-backdrop-filter:blur(22px) saturate(140%);display:flex;flex-direction:column}
.lx-login-mark{align-self:center;width:44px;height:44px;border-radius:14px;background:#FFC107;color:#111;display:grid;place-items:center;font-weight:900;font-size:20px;box-shadow:0 8px 24px -8px rgba(255,193,7,.6)}
.lx-login-title{margin:16px 0 6px;text-align:center;font-size:22px;font-weight:800;letter-spacing:-.3px;color:#fff}
.lx-login-sub{margin:0 0 26px;text-align:center;font-size:13.5px;color:rgba(255,255,255,.72)}
.lx-login-field{position:relative;display:block;margin-bottom:14px;cursor:text}
.lx-login-input{width:100%;height:52px;border-radius:14px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:15px;padding:0 16px;outline:none;transition:border-color .15s,background .15s,box-shadow .15s}
.lx-login-input::placeholder{color:rgba(255,255,255,.45)}
.lx-login-input:hover{background:rgba(255,255,255,.1)}
.lx-login-input:focus,.lx-login-input:focus-visible{outline:none !important;border-color:rgba(255,193,7,.7);background:rgba(255,255,255,.11);box-shadow:0 0 0 4px rgba(255,193,7,.14)}
.lx-login-eye{position:absolute;right:4px;top:4px;width:44px;height:44px;border:0;border-radius:11px;background:transparent;color:rgba(255,255,255,.6);display:grid;place-items:center;cursor:pointer}
.lx-login-eye:hover{color:#fff;background:rgba(255,255,255,.06)}
.lx-login-row{display:flex;justify-content:flex-end;margin:-4px 0 14px}
.lx-login-link{border:0;background:none;color:rgba(255,255,255,.62);font:inherit;font-size:13px;padding:8px 2px;cursor:pointer}
.lx-login-link:hover{color:#fff}
.lx-login-note,.lx-login-error{margin:0 0 14px;font-size:13px;overflow:hidden}
.lx-login-note{color:rgba(255,255,255,.75)}
.lx-login-error{color:#FF8A80}
.lx-login-btn{height:52px;width:100%;border:0;border-radius:14px;background:#FFFCF8;color:#111;font:inherit;font-size:15px;font-weight:700;cursor:pointer;display:grid;place-items:center;transition:background .15s,box-shadow .15s}
.lx-login-btn:hover{background:#fff;box-shadow:0 10px 30px -12px rgba(255,255,255,.45)}
.lx-login-btn:focus-visible{outline:3px solid rgba(255,193,7,.7);outline-offset:3px}
.lx-login-btn[disabled]{cursor:progress}
.lx-login-spin{width:16px;height:16px;border-radius:50%;border:2px solid rgba(0,0,0,.2);border-top-color:#111;animation:lxSpin .6s linear infinite}
@keyframes lxSpin{to{transform:rotate(360deg)}}
.lx-login-or{display:flex;align-items:center;gap:12px;margin:20px 0;color:rgba(255,255,255,.5);font-size:12px;text-transform:uppercase;letter-spacing:.08em}
.lx-login-or:before,.lx-login-or:after{content:"";flex:1;height:1px;background:rgba(255,255,255,.14)}
.lx-login-alt{height:52px;border-radius:14px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.06);color:rgba(255,255,255,.85);display:flex;align-items:center;justify-content:center;gap:10px;font-size:14px;font-weight:600;text-decoration:none;transition:background .15s}
.lx-login-alt:hover{background:rgba(255,255,255,.12);color:#fff}
.lx-login-foot{margin:20px 0 0;text-align:center;font-size:12.5px;color:rgba(255,255,255,.5)}
.lx-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (max-width:480px){.lx-login{padding:16px;place-items:end center}.lx-login-card{padding:28px 22px 22px;border-radius:28px;margin-bottom:max(16px,env(safe-area-inset-bottom))}}

/* Mobile */
.lx-mobile-bar{display:none}
.lx-scrim{display:none}
.lx-btn{position:relative;overflow:hidden;isolation:isolate}
.lx-btn-in{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-width:0}
.lx-btn-fill{position:absolute;inset:0;transform-origin:left center;z-index:0;pointer-events:none;background:var(--border-2)}
.lx-btn-bar{cursor:progress}
.lx-btn-bar:disabled{opacity:1}
.lx-btn-bar.lx-btn-primary,.lx-btn-bar.lx-btn-primary:hover:not(:disabled){background:color-mix(in srgb,var(--accent) 28%,var(--card-2));border-color:color-mix(in srgb,var(--accent) 50%,transparent);color:var(--text)}
.lx-btn-bar.lx-btn-primary .lx-btn-fill{background:var(--accent)}
.lx-btn-bar.lx-btn-primary .lx-btn-in{color:var(--accent-ink);mix-blend-mode:normal}
.lx[data-theme=dark] .lx-btn-bar.lx-btn-primary .lx-btn-in{color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.45)}
.lx-hold{border-color:var(--danger);color:var(--danger);background:var(--danger-soft);user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none}
.lx-hold:hover:not(:disabled){background:var(--danger-soft)!important;border-color:var(--danger)!important}
.lx-hold-fill{position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;background:var(--danger);color:#fff;pointer-events:none}
.lx-menu{position:fixed;z-index:120;min-width:220px;max-width:min(320px,calc(100vw - 16px));padding:6px;border-radius:14px;background:var(--card);border:1px solid var(--border-2);box-shadow:var(--shadow)}
.lx-menu-head{padding:8px 10px 10px;border-bottom:1px solid var(--border);margin-bottom:6px}
.lx-menu-item{display:flex;align-items:center;gap:10px;width:100%;min-height:40px;padding:0 10px;border:0;border-radius:9px;background:none;color:var(--text);font-weight:600;text-align:left;cursor:pointer}
.lx-menu-item:hover,.lx-menu-item:focus-visible{background:var(--card-2);outline:none}
.lx-menu-item svg{flex-shrink:0;color:var(--muted)}
.lx-menu-item[aria-current=true] svg:last-child{color:var(--accent)}
.lx-menu-item[data-danger]{color:var(--danger)}.lx-menu-item[data-danger] svg{color:var(--danger)}
.lx-menu-item kbd{font:inherit;font-size:11px;color:var(--faint);border:1px solid var(--border-2);border-radius:6px;padding:1px 6px}
.lx-status-btn{display:inline-flex;align-items:center;gap:4px;border:0;background:none;padding:0;cursor:pointer;border-radius:999px}
.lx-status-btn:disabled{opacity:.6}
.lx-status-btn svg{color:var(--muted)}
.lx-avatar-btn{border:0;padding:0;background:none;cursor:pointer;border-radius:50%}
.lx-avatar-btn:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.lx-search-wrap{position:relative;flex-shrink:0}
.lx-search{position:relative;height:40px;display:flex;align-items:center;border-radius:10px;border:1px solid transparent;overflow:hidden;flex-shrink:0}
.lx-search[data-open=true]{border-color:var(--border-2);background:var(--card)}
.lx-search>button{width:40px;height:38px;display:grid;place-items:center;border:0;background:none;cursor:pointer;color:var(--muted);flex-shrink:0;border-radius:10px}
.lx-search>button:hover{color:var(--text)}
.lx-search input{flex:1;min-width:0;height:38px;border:0!important;background:none;outline:none!important;box-shadow:none!important;padding:0 4px 0 0}
.lx-search[data-open=true]:focus-within{border-color:var(--accent)}
.lx-search kbd{font:inherit;font-size:11px;color:var(--faint);border:1px solid var(--border-2);border-radius:6px;padding:1px 6px;margin-right:10px;white-space:nowrap}
.lx-search-results{position:absolute;top:calc(100% + 6px);right:0;width:360px;max-width:calc(100vw - 24px);z-index:60;padding:6px;border-radius:14px;background:var(--card);border:1px solid var(--border-2);box-shadow:var(--shadow);transform-origin:top center}
.lx-search-results .lx-thumb{width:48px;height:36px}
.lx-scrollbar{position:absolute;left:0;right:0;top:64px;height:2px;background:var(--accent);transform-origin:left center;z-index:30;pointer-events:none}
.lx-main{position:relative}
.lx-meter{display:flex;align-items:center;gap:12px;margin-right:auto;min-width:0}
.lx-meter-track{width:120px;height:6px;border-radius:999px;background:var(--card-2);overflow:hidden;flex-shrink:0}
.lx-meter-fill{height:100%;border-radius:999px;background:var(--accent);transform-origin:left center}
.lx-meter span{font-size:13px;font-weight:700;color:var(--muted);white-space:nowrap}
/* Liquid glass on every button (same look as expo-glass-effect on the site header). */
.lx{--g-bg:rgba(255,255,255,.06);--g-bg-h:rgba(255,255,255,.11);--g-edge:rgba(255,255,255,.16);--g-hi:rgba(255,255,255,.22);--g-lo:rgba(0,0,0,.28);--g-drop:0 8px 20px -10px rgba(0,0,0,.6)}
.lx[data-theme=light]{--g-bg:rgba(255,255,255,.55);--g-bg-h:rgba(255,255,255,.8);--g-edge:rgba(255,255,255,.9);--g-hi:rgba(255,255,255,.95);--g-lo:rgba(0,0,0,.08);--g-drop:0 8px 20px -12px rgba(0,0,0,.25)}
.lx-btn,.lx-chip,.lx-seg,.lx-search[data-open=true],.lx-search>button,.lx-daystrip button{-webkit-backdrop-filter:blur(14px) saturate(170%);backdrop-filter:blur(14px) saturate(170%)}
.lx-btn:not(.lx-btn-bar):not(.lx-hold),.lx-chip{background:var(--g-bg);border-color:var(--g-edge);box-shadow:inset 0 1px 0 var(--g-hi),inset 0 -1px 0 var(--g-lo),var(--g-drop);transition:background .2s,box-shadow .2s,border-color .2s,transform .2s}
.lx-btn:not(.lx-btn-bar):not(.lx-hold):hover:not(:disabled),.lx-chip:hover{background:var(--g-bg-h);border-color:var(--g-edge);box-shadow:inset 0 1px 0 var(--g-hi),inset 0 -1px 0 var(--g-lo),0 10px 24px -10px rgba(0,0,0,.55)}
.lx-btn::before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:0;background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,0) 52%);opacity:.9}
.lx[data-theme=light] .lx-btn::before{background:linear-gradient(180deg,rgba(255,255,255,.7),rgba(255,255,255,0) 55%)}
.lx-btn-primary:not(.lx-btn-bar){background:rgba(255,193,7,.94)!important;border-color:rgba(255,226,140,.7)!important;color:var(--accent-ink)}
.lx-btn-primary:not(.lx-btn-bar):hover:not(:disabled){background:rgba(255,208,64,.98)!important}
.lx-btn-danger:not(.lx-btn-bar){background:rgba(240,82,82,.8)!important;border-color:rgba(255,160,160,.55)!important;color:#fff}
.lx-btn-danger:not(.lx-btn-bar):hover:not(:disabled){background:rgba(240,82,82,.92)!important}
.lx-btn-ghost:not(.lx-btn-bar){background:rgba(255,255,255,.03);border-color:rgba(255,255,255,.07);box-shadow:inset 0 1px 0 rgba(255,255,255,.08)}
.lx[data-theme=light] .lx-btn-ghost:not(.lx-btn-bar){background:rgba(255,255,255,.35);border-color:rgba(255,255,255,.7);box-shadow:inset 0 1px 0 #fff,0 4px 12px -8px rgba(0,0,0,.2)}
.lx-hold{box-shadow:inset 0 1px 0 var(--g-hi),var(--g-drop)}
.lx-chip[aria-pressed=true]{background:rgba(255,193,7,.22);border-color:rgba(255,193,7,.55);color:var(--text)}
.lx-daystrip button:not([aria-pressed=true]){background:var(--g-bg);border-color:var(--g-edge);box-shadow:inset 0 1px 0 var(--g-hi),inset 0 -1px 0 var(--g-lo)}
.lx-daystrip button[aria-pressed=true]{box-shadow:inset 0 1px 0 rgba(255,255,255,.5)}
.lx-seg{background:var(--g-bg);border-color:var(--g-edge);box-shadow:inset 0 1px 0 var(--g-hi),inset 0 -1px 0 var(--g-lo)}
.lx-seg-bg{background:var(--g-bg-h);border-color:var(--g-edge);box-shadow:inset 0 1px 0 var(--g-hi),0 4px 12px -6px rgba(0,0,0,.5)}
.lx-search>button{background:var(--g-bg);box-shadow:inset 0 1px 0 var(--g-hi),inset 0 0 0 1px var(--g-edge)}
.lx-search[data-open=true]>button{background:none;box-shadow:none}
.lx-search[data-open=true]{background:var(--g-bg-h)}
.lx-photo-bar .lx-btn:not(.lx-btn-bar){background:rgba(20,20,20,.45)!important;border-color:rgba(255,255,255,.22)!important;color:#fff}
.lx-photo-bar .lx-btn::before{background:linear-gradient(180deg,rgba(255,255,255,.18),rgba(255,255,255,0) 55%)!important}
.lx-burger-lines{display:grid;gap:4px;width:18px}
.lx-burger-lines i{display:block;height:2px;border-radius:2px;background:currentColor;transition:width .28s cubic-bezier(.2,.8,.2,1),transform .28s cubic-bezier(.2,.8,.2,1);transform-origin:left center}
.lx-burger-lines i:nth-child(2){width:70%}
.lx-burger[data-collapsed=true] .lx-burger-lines i:nth-child(2){width:100%}
.lx-burger:hover .lx-burger-lines i:nth-child(2){width:100%}
@keyframes lxIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.lx-list>*,.lx-table tbody>tr,.lx-stagger>*{animation:lxIn .42s cubic-bezier(.2,.8,.2,1) backwards}
.lx-list>:nth-child(2),.lx-table tbody>tr:nth-child(2),.lx-stagger>:nth-child(2){animation-delay:40ms}
.lx-list>:nth-child(3),.lx-table tbody>tr:nth-child(3),.lx-stagger>:nth-child(3){animation-delay:80ms}
.lx-list>:nth-child(4),.lx-table tbody>tr:nth-child(4),.lx-stagger>:nth-child(4){animation-delay:120ms}
.lx-list>:nth-child(5),.lx-table tbody>tr:nth-child(5),.lx-stagger>:nth-child(5){animation-delay:160ms}
.lx-list>:nth-child(6),.lx-table tbody>tr:nth-child(6),.lx-stagger>:nth-child(6){animation-delay:200ms}
.lx-list>:nth-child(7),.lx-table tbody>tr:nth-child(7),.lx-stagger>:nth-child(7){animation-delay:240ms}
.lx-list>:nth-child(8),.lx-table tbody>tr:nth-child(8),.lx-stagger>:nth-child(8){animation-delay:280ms}
.lx-list>:nth-child(9),.lx-table tbody>tr:nth-child(9),.lx-stagger>:nth-child(9){animation-delay:320ms}
.lx-list>:nth-child(10),.lx-table tbody>tr:nth-child(10),.lx-stagger>:nth-child(10){animation-delay:360ms}
.lx-list>:nth-child(11),.lx-table tbody>tr:nth-child(11),.lx-stagger>:nth-child(11){animation-delay:400ms}
.lx-list>:nth-child(12),.lx-table tbody>tr:nth-child(12),.lx-stagger>:nth-child(12){animation-delay:440ms}
.lx-list>:nth-child(n+13),.lx-table tbody>tr:nth-child(n+13){animation-delay:480ms}
@media (max-width:1280px){.lx-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:1024px){.lx-two{grid-template-columns:minmax(0,1fr)}.lx-form-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:860px){
  .lx-side{position:fixed;left:0;top:0;bottom:0;width:280px!important;transform:translateX(-100%);transition:transform .28s cubic-bezier(.2,.8,.2,1);box-shadow:var(--shadow)}
  .lx[data-menu=open] .lx-side{transform:none}
  .lx[data-menu=open] .lx-scrim{display:block;position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:39}
  .lx[data-collapsed=true] .lx-nav-label,.lx[data-collapsed=true] .lx-hide-c{display:revert}
  .lx[data-collapsed=true] .lx-item{justify-content:flex-start;padding:0 12px}
  .lx[data-collapsed=true] .lx-sub{display:flex}
  .lx-collapse-btn{display:none!important}
  .lx-top{padding:0 16px}
  .lx-search-wrap[data-open=true]{position:absolute;left:12px;right:12px;top:12px;z-index:50}
  .lx-search[data-open=true]{width:100%!important}
  .lx-search-results{width:100%}
  .lx-search kbd{display:none}
  .lx-meter-track{width:72px}

  .lx-page{padding:20px 16px 96px}
  .lx-h1{font-size:24px}
  .lx-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
  .lx-kpi{padding:16px;gap:12px}.lx-kpi-value{font-size:26px}.lx-kpi-icon{width:36px;height:36px}
  .lx-form-grid{grid-template-columns:minmax(0,1fr)}
  .lx-span-2,.lx-span-4{grid-column:auto}
  .lx-row{padding:12px 16px}
  .lx-card-head{padding:12px 16px}
  .lx-card-pad{padding:16px}
  .lx-photos{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .lx-toasts{left:16px;right:16px;bottom:16px}
  .lx-toast{min-width:0;max-width:none}
  .lx-overlay{align-items:flex-end;padding:0}
  .lx-modal{max-width:none;border-radius:20px 20px 0 0;max-height:92dvh}
  .lx-hide-m{display:none!important}
}
@media (min-width:861px){.lx-only-m{display:none!important}}
@media (prefers-reduced-motion:reduce){.lx *{animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
`;
