-- Brute-force protection for the admin panel login (used by the lustosao-admin function).
create table if not exists public.lustosao_login_attempts (
  key text primary key,
  failures integer not null default 0,
  window_start timestamptz not null default now(),
  locked_until timestamptz
);

-- Only the edge function (service role) may touch this table.
alter table public.lustosao_login_attempts enable row level security;
revoke all on public.lustosao_login_attempts from anon, authenticated;
