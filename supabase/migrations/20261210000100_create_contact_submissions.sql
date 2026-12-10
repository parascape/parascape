
-- ==========================================
-- PARASCAPE CONTACT SUBMISSIONS
-- ==========================================
-- Creates the customer inquiry database.
-- All public submissions are processed
-- through the submit-contact Edge Function.
-- ==========================================

begin;

create table public.contact_submissions (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),

  -- Customer information
  name text not null,
  email text not null,
  business_name text not null,
  phone text,
  message text not null,

  -- Lead management
  status text not null default 'new',
  notes text,
  source text not null default 'website',

  -- Email confirmation tracking
  confirmation_sent boolean not null default false
);

-- ==========================================
-- DATABASE SECURITY
-- ==========================================

alter table public.contact_submissions
enable row level security;

-- Prevent direct public access.
revoke all on table public.contact_submissions
from public, anon, authenticated;

-- Allow the backend to manage submissions.
grant select, insert, update
on table public.contact_submissions
to service_role;

commit;
