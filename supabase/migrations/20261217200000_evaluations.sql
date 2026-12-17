-- "Avalie seu carro": answers and photos sent by visitors, read only by the admin panel (via the edge function).
create table if not exists public.lustosao_evaluations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  status text not null default 'nova' check (status in ('nova', 'em_analise', 'respondida')),
  name text not null,
  phone text not null,
  car text not null,
  answers jsonb not null default '[]'::jsonb,
  photo_paths text[] not null default '{}',
  ip_hash text
);
create index if not exists lustosao_evaluations_created_idx on public.lustosao_evaluations (created_at desc);
alter table public.lustosao_evaluations enable row level security;
revoke all on public.lustosao_evaluations from anon, authenticated;

-- Private bucket: customer photos are never public, the panel gets short-lived signed links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lustosao-avaliacoes', 'lustosao-avaliacoes', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
