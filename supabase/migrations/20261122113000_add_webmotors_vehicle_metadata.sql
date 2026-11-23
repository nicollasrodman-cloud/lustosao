alter table public.lustosao_vehicles
  add column if not exists webmotors_data jsonb not null default '{}'::jsonb;
