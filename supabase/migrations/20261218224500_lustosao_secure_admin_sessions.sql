create table public.lustosao_admin_sessions (
 token_hash text primary key, username text not null references public.lustosao_admin_users(username) on delete cascade,
 expires_at timestamptz not null, created_at timestamptz not null default now()
);
alter table public.lustosao_admin_sessions enable row level security;
revoke all on public.lustosao_admin_sessions from anon, authenticated, public;
grant select,insert,delete on public.lustosao_admin_sessions to service_role;
create index lustosao_admin_sessions_expiry on public.lustosao_admin_sessions(expires_at);
create or replace function public.lustosao_claim_login_attempt(p_key text)
returns boolean language plpgsql set search_path = '' as $$
declare allowed boolean;
begin
 insert into public.lustosao_login_attempts as a (key, failures, window_start, locked_until)
 values (p_key,1,now(),null)
 on conflict (key) do update set
 failures = case when a.window_start <= now()-interval '15 minutes' then 1 else a.failures+1 end,
 window_start = case when a.window_start <= now()-interval '15 minutes' then now() else a.window_start end,
 locked_until = case when a.window_start <= now()-interval '15 minutes' then null when a.failures>=5 then a.window_start+interval '15 minutes' else a.locked_until end
 returning failures <= 5 into allowed;
 return allowed;
end $$;
revoke all on function public.lustosao_claim_login_attempt(text) from public, anon, authenticated;
grant execute on function public.lustosao_claim_login_attempt(text) to service_role;