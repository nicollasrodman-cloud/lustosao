-- Vehicles chosen in the admin panel's "Destaques" menu, shown first on the site.
alter table public.lustosao_vehicles
  add column if not exists featured boolean not null default false,
  add column if not exists featured_order integer;

create index if not exists lustosao_vehicles_featured_idx
  on public.lustosao_vehicles (featured, featured_order);
