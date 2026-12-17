-- Painel administrativo v2: ficha completa do veículo, status, agenda semanal e atividades.
-- Tudo é acessado só pela função lustosao-admin (service role). Visitantes não leem estas tabelas.

-- 1) Ficha completa do veículo
alter table public.lustosao_vehicles
  add column if not exists version text not null default '',
  add column if not exists manufacture_year integer,
  add column if not exists model_year integer,
  add column if not exists color text not null default '',
  add column if not exists fuel text not null default '',
  add column if not exists transmission text not null default '',
  add column if not exists plate text not null default '',
  add column if not exists promo_price numeric,
  add column if not exists options text[] not null default array[]::text[],
  add column if not exists status text not null default 'disponivel',
  add column if not exists featured_enabled boolean not null default true,
  add column if not exists sold_at timestamptz;

do $$ begin
  alter table public.lustosao_vehicles add constraint lustosao_vehicles_status_check
    check (status in ('disponivel', 'reservado', 'vendido', 'rascunho'));
exception when duplicate_object then null; end $$;

-- Placa única (quando informada) evita cadastro duplicado por engano.
create unique index if not exists lustosao_vehicles_plate_uniq
  on public.lustosao_vehicles (upper(plate)) where plate <> '';
create index if not exists lustosao_vehicles_status_idx on public.lustosao_vehicles (status, active);

-- Veículo vendido, em rascunho ou oculto sai dos destaques automaticamente.
create or replace function public.lustosao_vehicles_guard() returns trigger
language plpgsql as $$
begin
  if new.status in ('vendido', 'rascunho') or new.active = false then
    new.featured := false;
    new.featured_order := null;
  end if;
  if new.status = 'vendido' and (tg_op = 'INSERT' or old.status is distinct from 'vendido') then
    new.sold_at := now();
  elsif new.status <> 'vendido' then
    new.sold_at := null;
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists lustosao_vehicles_guard on public.lustosao_vehicles;
create trigger lustosao_vehicles_guard before insert or update on public.lustosao_vehicles
  for each row execute function public.lustosao_vehicles_guard();

-- 2) Agenda semanal (somente administração)
create table if not exists public.lustosao_appointments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  client_name text not null default '',
  phone text not null default '',
  vehicle_id uuid references public.lustosao_vehicles(id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  category text not null default 'outros',
  notes text not null default '',
  status text not null default 'agendado',
  created_by text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lustosao_appointments_time_check check (ends_at > starts_at),
  constraint lustosao_appointments_category_check check (category in ('test_drive', 'visita', 'entrega', 'reuniao', 'fotos', 'interno', 'outros')),
  constraint lustosao_appointments_status_check check (status in ('agendado', 'concluido', 'cancelado'))
);
create index if not exists lustosao_appointments_starts_idx on public.lustosao_appointments (starts_at);

-- 3) Atividades recentes do painel
create table if not exists public.lustosao_activity (
  id bigint generated always as identity primary key,
  username text not null default '',
  action text not null,
  entity text not null,
  entity_id text,
  summary text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists lustosao_activity_created_idx on public.lustosao_activity (created_at desc);

-- 4) Segurança: RLS ligado e nenhum acesso direto para visitantes ou usuários do Supabase Auth.
alter table public.lustosao_vehicles enable row level security;
alter table public.lustosao_appointments enable row level security;
alter table public.lustosao_activity enable row level security;
alter table public.lustosao_admin_users enable row level security;
revoke all on public.lustosao_vehicles, public.lustosao_appointments, public.lustosao_activity, public.lustosao_admin_users from anon, authenticated;

-- 5) Fotos: aceita fotos já otimizadas pelo painel (até 6 MB).
update storage.buckets set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'], file_size_limit = 6291456
  where id = 'lustosao-veiculos';
