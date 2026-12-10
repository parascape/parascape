
-- ==========================================
-- PARASCAPE AUTOMATIC RATE LIMIT CLEANUP
-- ==========================================
-- Automatically removes expired rate-limit
-- counters without affecting customer data.
-- ==========================================

-- Enable PostgreSQL scheduling.
create extension if not exists pg_cron
with schema pg_catalog;

-- Configure scheduling permissions.
grant usage on schema cron to postgres;

grant all privileges on all tables in schema cron
to postgres;

-- ==========================================
-- SCHEDULE DAILY CLEANUP
-- ==========================================

-- Runs daily at 11:00 AM UTC.
-- 3:00 AM PST / 4:00 AM PDT.

select cron.schedule(
  'parascape-rate-limit-cleanup',
  '0 11 * * *',
  $$
    delete from public.contact_rate_limits
    where window_start < now() - interval '24 hours';
  $$
);
