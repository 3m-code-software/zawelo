-- Zawelo schema. Safe to re-run; all statements are idempotent.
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
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'deposit_pending', 'deposit_paid', 'paid', 'refunded', 'failed')),
  payment_method text not null default '',
  deposit_amount numeric(10, 2) not null default 0,
  paid_amount numeric(10, 2) not null default 0,
  payment_currency text not null default 'USD',
  payment_reference text not null default '',
  receipt_url text not null default '',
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

-- ---------------------------------------------------------------------------
-- Admin auth, profiles, invites, and audit logs (Phase 1).
-- Admin users authenticate through Supabase Auth; app access uses service role.
-- ---------------------------------------------------------------------------

create table if not exists public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  phone text not null default '',
  avatar_url text not null default '',
  telegram_chat_id text not null default '',
  telegram_username text not null default '',
  role text not null default 'admin' check (role in ('owner', 'admin', 'operator', 'viewer')),
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_email text not null default '',
  action text not null,
  entity_type text not null default '',
  entity_id text not null default '',
  ip text not null default '',
  user_agent text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_team_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null default '',
  full_name text not null default '',
  phone text not null default '',
  role text not null default 'viewer' check (role in ('owner', 'admin', 'operator', 'viewer')),
  token_hash text not null unique,
  invited_by uuid references auth.users(id) on delete set null,
  invited_by_email text not null default '',
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references auth.users(id) on delete set null,
  telegram_chat_id text not null default '',
  telegram_username text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists admin_profiles_role_idx on public.admin_profiles (role, is_active);
create index if not exists admin_audit_logs_created_idx on public.admin_audit_logs (created_at desc);
create index if not exists admin_audit_logs_actor_idx on public.admin_audit_logs (actor_user_id, created_at desc);
create index if not exists admin_team_invites_token_idx on public.admin_team_invites (token_hash);
create index if not exists admin_team_invites_accepted_idx on public.admin_team_invites (accepted_at, expires_at desc);

drop trigger if exists zawelo_admin_profiles_updated_at on public.admin_profiles;
create trigger zawelo_admin_profiles_updated_at
  before update on public.admin_profiles
  for each row execute function public.zawelo_set_updated_at();

-- All access goes through Next.js route handlers using the service role key.
-- No anon policies are granted on purpose: a visitor can only see their own
-- booking after proving both the reference and the email address.
alter table public.bookings enable row level security;
alter table public.booking_trips enable row level security;
alter table public.booking_events enable row level security;
alter table public.admin_profiles enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.admin_team_invites enable row level security;
-- Add telegram link to admin profiles for DB-backed bot roles
alter table public.admin_profiles add column if not exists telegram_chat_id text not null default '';
alter table public.admin_profiles add column if not exists telegram_username text not null default '';
create index if not exists admin_profiles_telegram_idx on public.admin_profiles (telegram_chat_id);

-- ---------------------------------------------------------------------------
-- Customer auth, profiles, and booking ownership (Phase 2A).
-- Customers authenticate through Supabase Auth. Bookings keep guest fields for
-- backward compatibility and can optionally be linked to a customer account.
-- ---------------------------------------------------------------------------

alter table public.bookings add column if not exists user_id uuid references auth.users(id) on delete set null;
create index if not exists bookings_user_idx on public.bookings (user_id, created_at desc);

create table if not exists public.customer_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  phone text not null default '',
  country text not null default '',
  date_of_birth date,
  avatar_url text not null default '',
  passport_image_url text not null default '',
  details text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists customer_profiles_email_idx on public.customer_profiles (lower(email));

drop trigger if exists zawelo_customer_profiles_updated_at on public.customer_profiles;
create trigger zawelo_customer_profiles_updated_at
  before update on public.customer_profiles
  for each row execute function public.zawelo_set_updated_at();

alter table public.customer_profiles enable row level security;
-- No anon policies by default; access through server routes/service role.
-- Optional storage buckets for profile uploads (idempotent).
insert into storage.buckets (id, name, public)
values ('customer-avatars', 'customer-avatars', true)
on conflict (id) do nothing;
insert into storage.buckets (id, name, public)
values ('customer-passports', 'customer-passports', false)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Catalog (Phase 2B foundation): DB-backed rooms/trips pricing with fallback.
-- ---------------------------------------------------------------------------

create table if not exists public.catalog_rooms (
  slug text primary key,
  active boolean not null default true,
  price numeric(10, 2) not null default 0,
  currency text not null default 'USD',
  sort_order integer not null default 0,
  inventory integer not null default 1,
  blocked_dates jsonb not null default '[]'::jsonb,
  content jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.catalog_trips (
  slug text primary key,
  active boolean not null default true,
  price numeric(10, 2) not null default 0,
  currency text not null default 'USD',
  sort_order integer not null default 0,
  inventory integer not null default 99,
  blocked_dates jsonb not null default '[]'::jsonb,
  content jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists zawelo_catalog_rooms_updated_at on public.catalog_rooms;
create trigger zawelo_catalog_rooms_updated_at
  before update on public.catalog_rooms
  for each row execute function public.zawelo_set_updated_at();

drop trigger if exists zawelo_catalog_trips_updated_at on public.catalog_trips;
create trigger zawelo_catalog_trips_updated_at
  before update on public.catalog_trips
  for each row execute function public.zawelo_set_updated_at();

alter table public.catalog_rooms add column if not exists inventory integer not null default 1;
alter table public.catalog_rooms add column if not exists blocked_dates jsonb not null default '[]'::jsonb;
alter table public.catalog_rooms add column if not exists content jsonb not null default '{}'::jsonb;
alter table public.catalog_trips add column if not exists inventory integer not null default 99;
alter table public.catalog_trips add column if not exists blocked_dates jsonb not null default '[]'::jsonb;
alter table public.catalog_trips add column if not exists content jsonb not null default '{}'::jsonb;

alter table public.catalog_rooms enable row level security;
alter table public.catalog_trips enable row level security;
-- No anon policies; reads/writes through service role server routes.

insert into public.catalog_rooms (slug, price, sort_order)
values
  ('rooms/tutankhamun', 36.0, 10),
  ('rooms/hatshepsut', 35.0, 20),
  ('rooms/khufu', 40.0, 30),
  ('rooms/nefertari', 32.0, 40),
  ('rooms/kandaka', 28.0, 50),
  ('rooms/kashta', 32.0, 60),
  ('rooms/nefertiti', 40.0, 70),
  ('rooms/taharqa', 32.0, 80),
  ('rooms/alara', 32.0, 90),
  ('rooms/family-a', 32.0, 100),
  ('rooms/family-b', 32.0, 110),
  ('rooms/family-suite', 60.0, 120)
on conflict (slug) do update set price = excluded.price, sort_order = excluded.sort_order;

insert into public.catalog_trips (slug, price, sort_order)
values
  ('trips/giza-pyramids', 50.0, 10),
  ('trips/grand-egyptian-museum', 55.0, 20),
  ('trips/sunset-camel-ride', 35.0, 30),
  ('trips/saqqara-memphis-dahshur', 55.0, 40),
  ('trips/nile-dinner-cruise', 80.0, 50),
  ('trips/sound-and-light-show', 30.0, 60),
  ('trips/old-cairo-khan-el-khalili', 50.0, 70),
  ('trips/airport-transfer', 25.0, 80),
  ('trips/port-said-day-trip', 130.0, 90),
  ('trips/alexandria-day-trip', 110.0, 100),
  ('trips/fayoum-full-day-experience', 110.0, 110)
on conflict (slug) do update set price = excluded.price, sort_order = excluded.sort_order;


-- ---------------------------------------------------------------------------
-- Phase 4: payments, receipts, notifications, operations.
-- ---------------------------------------------------------------------------

alter table public.bookings add column if not exists payment_status text not null default 'unpaid';
alter table public.bookings add column if not exists payment_method text not null default '';
alter table public.bookings add column if not exists deposit_amount numeric(10, 2) not null default 0;
alter table public.bookings add column if not exists paid_amount numeric(10, 2) not null default 0;
alter table public.bookings add column if not exists payment_currency text not null default 'USD';
alter table public.bookings add column if not exists payment_reference text not null default '';
alter table public.bookings add column if not exists receipt_url text not null default '';

do $$ begin
  alter table public.bookings add constraint bookings_payment_status_check
    check (payment_status in ('unpaid','deposit_pending','deposit_paid','paid','refunded','failed'));
exception when duplicate_object then null; end $$;

create table if not exists public.booking_payments (
  id uuid primary key default gen_random_uuid(),
  reference text not null references public.bookings(reference) on delete cascade,
  kind text not null default 'deposit' check (kind in ('deposit','full','refund','adjustment')),
  status text not null default 'pending' check (status in ('pending','submitted','approved','rejected','paid','refunded','failed')),
  amount numeric(10, 2) not null default 0,
  currency text not null default 'USD',
  method text not null default '',
  receipt_url text not null default '',
  note text not null default '',
  actor_email text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists booking_payments_ref_idx on public.booking_payments (reference, created_at desc);
drop trigger if exists zawelo_booking_payments_updated_at on public.booking_payments;
create trigger zawelo_booking_payments_updated_at before update on public.booking_payments for each row execute function public.zawelo_set_updated_at();
alter table public.booking_payments enable row level security;

create table if not exists public.booking_notifications (
  id uuid primary key default gen_random_uuid(),
  reference text not null references public.bookings(reference) on delete cascade,
  channel text not null check (channel in ('email','whatsapp','telegram','qr','system')),
  status text not null default 'queued' check (status in ('queued','sent','failed','skipped')),
  recipient text not null default '',
  subject text not null default '',
  payload jsonb not null default '{}'::jsonb,
  error text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists booking_notifications_ref_idx on public.booking_notifications (reference, created_at desc);
alter table public.booking_notifications enable row level security;

insert into storage.buckets (id, name, public)
values ('booking-receipts', 'booking-receipts', false)
on conflict (id) do nothing;
