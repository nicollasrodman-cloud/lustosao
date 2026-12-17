import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, BadgeCheck, CalendarDays, Car, CheckCircle2, Clock, History, ImageOff, PlusCircle, Star } from 'lucide-react';
import { useStore } from '../AdminApp';
import { Appointment, CATEGORY, money, photosOf, timeAgo, vehicleName, yearLabel } from '../api';
import { Button, CountUp, Empty, Skeleton, SkeletonRows, StatusBadge, ease } from '../ui';
import { weekRange } from './AgendaPage';

export default function Dashboard({ name }: { name: string }) {
  const { vehicles, loading, activity, go, call } = useStore();
  const [week, setWeek] = useState<Appointment[] | null>(null);
  const [upcoming, setUpcoming] = useState<Appointment[] | null>(null);
  useEffect(() => {
    const { from, to } = weekRange(new Date());
    call<{ appointments: Appointment[] }>('appointments_list', { from: from.toISOString(), to: to.toISOString() }).then((r) => setWeek(r.appointments)).catch(() => setWeek([]));
    const now = new Date();
    call<{ appointments: Appointment[] }>('appointments_list', { from: now.toISOString(), to: new Date(now.getTime() + 30 * 864e5).toISOString() })
      .then((r) => setUpcoming(r.appointments.filter((a) => a.status === 'agendado' && Date.parse(a.ends_at) > Date.now()).slice(0, 6))).catch(() => setUpcoming([]));
  }, [call]);

  const kpis = useMemo(() => [
    { label: 'Veículos cadastrados', value: vehicles.length, icon: <Car size={20} />, onClick: () => go({ name: 'estoque' }), accent: true },
    { label: 'Disponíveis', value: vehicles.filter((v) => v.status === 'disponivel').length, icon: <CheckCircle2 size={20} />, onClick: () => go({ name: 'estoque', filter: 'disponiveis' }) },
    { label: 'Reservados', value: vehicles.filter((v) => v.status === 'reservado').length, icon: <Clock size={20} />, onClick: () => go({ name: 'estoque', filter: 'reservados' }) },
    { label: 'Vendidos', value: vehicles.filter((v) => v.status === 'vendido').length, icon: <BadgeCheck size={20} />, onClick: () => go({ name: 'estoque', filter: 'vendidos' }) },
    { label: 'Em destaque', value: vehicles.filter((v) => v.featured && v.featured_enabled).length, icon: <Star size={20} />, onClick: () => go({ name: 'destaques' }) },
    { label: 'Agendamentos da semana', value: week ? week.filter((a) => a.status !== 'cancelado').length : null, icon: <CalendarDays size={20} />, onClick: () => go({ name: 'agenda' }) },
  ], [vehicles, week, go]);
  const recent = vehicles.slice(0, 5);
  const hour = new Date().getHours();

  return <>
    <div className="lx-head">
      <div>
        <h1 className="lx-h1">{hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'}{name ? `, ${name}` : ''}</h1>
        <p className="lx-lead">Resumo do estoque e da agenda da loja, atualizado automaticamente.</p>
      </div>
      <Button variant="primary" size="lg" magnetic icon={<PlusCircle size={18} />} onClick={() => go({ name: 'novo' })}>Cadastrar veículo</Button>
    </div>

    <div className="lx-grid lx-kpis">
      {kpis.map((k, i) => <motion.button key={k.label} className={`lx-card lx-kpi ${k.accent ? 'is-accent' : ''}`} onClick={k.onClick}
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: i * 0.04, ease }} whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
        <div className="lx-kpi-icon">{k.icon}</div>
        <div>
          {loading || k.value === null ? <Skeleton w={56} h={32} /> : <div className="lx-kpi-value"><CountUp value={Number(k.value)} /></div>}
          <div className="lx-kpi-label" style={{ marginTop: 8 }}>{k.label}</div>
        </div>
      </motion.button>)}
    </div>

    <div className="lx-grid lx-two" style={{ marginTop: 24 }}>
      <section className="lx-card">
        <div className="lx-card-head"><h2 className="lx-h2">Cadastrados recentemente</h2><Button size="sm" variant="ghost" onClick={() => go({ name: 'estoque' })}>Ver estoque <ArrowRight size={14} /></Button></div>
        {loading ? <SkeletonRows rows={4} /> : recent.length === 0
          ? <Empty icon={<Car size={24} />} title="Nenhum veículo cadastrado" text="Cadastre o primeiro veículo para ele aparecer aqui e no site." action={<Button variant="primary" icon={<PlusCircle size={16} />} onClick={() => go({ name: 'novo' })}>Cadastrar veículo</Button>} />
          : <div className="lx-list">{recent.map((v) => <button key={v.id} className="lx-row lx-row-btn" onClick={() => go({ name: 'editar', id: v.id })}>
            {photosOf(v)[0] ? <img className="lx-thumb" src={photosOf(v)[0]} alt="" loading="lazy" /> : <div className="lx-thumb"><ImageOff size={16} /></div>}
            <div className="lx-grow"><div className="lx-title">{vehicleName(v)}</div><div className="lx-sub-text">{yearLabel(v)} · {money(v.promo_price || v.price)} · {timeAgo(v.created_at)}</div></div>
            <StatusBadge status={v.status} />
          </button>)}</div>}
      </section>

      <section className="lx-card">
        <div className="lx-card-head"><h2 className="lx-h2">Próximos compromissos</h2><Button size="sm" variant="ghost" onClick={() => go({ name: 'agenda' })}>Agenda <ArrowRight size={14} /></Button></div>
        {upcoming === null ? <SkeletonRows rows={3} /> : upcoming.length === 0
          ? <Empty icon={<CalendarDays size={24} />} title="Nenhum compromisso" text="Os próximos test-drives, visitas e entregas aparecem aqui." action={<Button onClick={() => go({ name: 'agenda' })}>Abrir agenda</Button>} />
          : <div className="lx-list">{upcoming.map((a) => {
            const d = new Date(a.starts_at);
            return <button key={a.id} className="lx-row lx-row-btn" onClick={() => go({ name: 'agenda' })}>
              <div style={{ width: 48, textAlign: 'center', flexShrink: 0 }}>
                <div className="lx-faint" style={{ textTransform: 'uppercase', fontWeight: 700 }}>{d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</div>
                <div style={{ fontSize: 20, fontWeight: 800, lineHeight: 1.1 }}>{d.getDate()}</div>
              </div>
              <span className="lx-dot" style={{ background: CATEGORY[a.category].color }} />
              <div className="lx-grow"><div className="lx-title">{a.title}</div><div className="lx-sub-text">{d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · {CATEGORY[a.category].label}{a.client_name ? ` · ${a.client_name}` : ''}</div></div>
            </button>;
          })}</div>}
      </section>
    </div>

    <section className="lx-card" style={{ marginTop: 24 }}>
      <div className="lx-card-head"><h2 className="lx-h2">Atividades recentes</h2></div>
      {activity.length === 0
        ? <Empty icon={<History size={24} />} title="Sem atividades ainda" text="Cadastros, edições, mudanças de status e agendamentos ficam registrados aqui." />
        : <div className="lx-list">{activity.slice(0, 8).map((a) => <div key={a.id} className="lx-row" style={{ minHeight: 56 }}>
          <div className="lx-avatar" style={{ width: 32, height: 32, fontSize: 13 }}>{(a.username || '?')[0].toUpperCase()}</div>
          <div className="lx-grow"><div style={{ fontWeight: 600 }}>{a.summary}</div><div className="lx-faint">{a.username ? a.username[0].toUpperCase() + a.username.slice(1) : 'Sistema'} · {timeAgo(a.created_at)}</div></div>
        </div>)}</div>}
    </section>
  </>;
}
