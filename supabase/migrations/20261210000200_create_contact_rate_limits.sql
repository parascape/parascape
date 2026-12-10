
-- ==========================================
-- PARASCAPE CONTACT FORM RATE LIMITING
-- ==========================================
-- Persistent rate-limit counters.
-- Protects the database and email service
-- against excessive contact submissions.
-- ==========================================

begin;

create table public.contact_rate_limits (
  rate_key text primary key,
  window_start timestamptz not null,
  request_count integer not null default 0
);

-- ==========================================
-- DATABASE SECURITY
-- ==========================================

alter table public.contact_rate_limits
enable row level security;

revoke all on table public.contact_rate_limits
from public, anon, authenticated;

grant select, insert, update, delete
on table public.contact_rate_limits
to service_role;

-- ==========================================
-- ATOMIC RATE-LIMIT FUNCTION
-- ==========================================

create or replace function public.check_contact_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_count integer;
  v_now timestamptz := clock_timestamp();
begin
  if p_limit < 1 or p_window_seconds < 1 then
    raise exception 'Invalid rate limit configuration';
  end if;

  insert into public.contact_rate_limits as rl (
    rate_key,
    window_start,
    request_count
  )
  values (
    p_key,
    v_now,
    1
  )
  on conflict (rate_key)
  do update set
    request_count = case
      when rl.window_start <=
        v_now - make_interval(secs => p_window_seconds)
      then 1
      else rl.request_count + 1
    end,
    window_start = case
      when rl.window_start <=
        v_now - make_interval(secs => p_window_seconds)
      then v_now
      else rl.window_start
    end
  returning request_count into v_count;

  return v_count <= p_limit;
end;
$$;

-- ==========================================
-- FUNCTION PERMISSIONS
-- ==========================================

revoke all on function public.check_contact_rate_limit(
  text, integer, integer
)
from public, anon, authenticated;

grant execute on function public.check_contact_rate_limit(
  text, integer, integer
)
to service_role;

commit;
