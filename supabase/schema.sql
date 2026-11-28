-- Zawelo booking schema. Safe to re-run; all statements are idempotent.
create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  kind text not null check (kind in ('room', 'trip')),
  slug text not null,
  locale text not null default 'ar',
  guest_name text not null,
  guest_email text not null,
  guest_phone text not null,
  country_code text not null default '',
  check_in date,
  check_out date,
  trip_date date,
  adults integer not null default 2,
  children integer not null default 0,
  nights integer not null default 0,
  unit_price numeric(10, 2) not null default 0,
  total_amount numeric(10, 2) not null default 0,
  currency text not null default 'USD',
  special_requests text not null default '',
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'cancelled', 'rejected')),
  admin_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.booking_trips (
  id uuid primary key default gen_random_uuid(),
  reference text not null references public.bookings(reference) on delete cascade,
  slug text not null,
  trip_date date,
  persons integer not null default 1,
  unit_price numeric(10, 2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.booking_events (
  id uuid primary key default gen_random_uuid(),
  reference text not null references public.bookings(reference) on delete cascade,
  status text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists bookings_status_created_idx
  on public.bookings (status, created_at desc);
create index if not exists bookings_dates_idx
  on public.bookings (slug, check_in, check_out)
  where status in ('pending', 'confirmed');

-- Prevent double-booking the same room for overlapping [check_in, check_out)
-- ranges. Pending holds inventory until the hotel confirms or rejects.
alter table public.bookings
  drop constraint if exists bookings_no_room_overlap;
alter table public.bookings
  add constraint bookings_no_room_overlap
  exclude using gist (
    slug with =,
    daterange(check_in, check_out, '[)') with &&
  )
  where (kind = 'room' and status in ('pending', 'confirmed'));create index if not exists bookings_email_idx
  on public.bookings (lower(guest_email));
create index if not exists booking_trips_reference_idx
  on public.booking_trips (reference);
create index if not exists booking_events_reference_idx
  on public.booking_events (reference, created_at desc);

create or replace function public.zawelo_set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists zawelo_bookings_updated_at on public.bookings;
create trigger zawelo_bookings_updated_at
  before update on public.bookings
  for each row execute function public.zawelo_set_updated_at();

-- All access goes through Next.js route handlers using the service role key.
-- No anon policies are granted on purpose: a visitor can only see their own
-- booking after proving both the reference and the email address.
alter table public.bookings enable row level security;
alter table public.booking_trips enable row level security;
alter table public.booking_events enable row level security;
