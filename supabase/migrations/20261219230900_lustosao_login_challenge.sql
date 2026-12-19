alter function public.lustosao_vehicles_guard() set search_path = '';
create table public.lustosao_login_challenges (
 nonce text primary key, expires_at timestamptz not null, username text not null
);
alter table public.lustosao_login_challenges enable row level security;
revoke all on public.lustosao_login_challenges from anon,authenticated,public;
grant select,insert,delete on public.lustosao_login_challenges to service_role;
create index lustosao_login_challenges_expiry on public.lustosao_login_challenges(expires_at);