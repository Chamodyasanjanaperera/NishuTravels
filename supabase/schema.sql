-- ============================================================================
-- Nishu Travels — Supabase Postgres + Storage Schema
-- Run this once in your Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Tour Packages table
create table if not exists public.tours (
  slug text primary key,
  title text not null,
  duration text not null,
  theme text not null,
  destinations jsonb not null default '[]'::jsonb,
  description text not null,
  photo jsonb not null,
  highlights jsonb not null default '[]'::jsonb,
  itinerary jsonb not null default '[]'::jsonb,
  gallery jsonb not null default '[]'::jsonb,
  faq jsonb not null default '{"question":"","answer":""}'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Guest Reviews table
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  trip text not null default '',
  rating integer not null check (rating between 1 and 5),
  message text not null,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists reviews_created_at_idx on public.reviews (created_at desc);
create index if not exists tours_sort_order_idx on public.tours (sort_order asc, created_at asc);

-- 3. Row Level Security (public read-only; admin writes go through Next.js API using service_role)
alter table public.tours enable row level security;
alter table public.reviews enable row level security;

drop policy if exists "Public can read tours" on public.tours;
create policy "Public can read tours"
  on public.tours for select
  using (true);

drop policy if exists "Public can read visible reviews" on public.reviews;
create policy "Public can read visible reviews"
  on public.reviews for select
  using (visible = true);

-- 4. Public Storage Bucket for uploaded tour & gallery photos
insert into storage.buckets (id, name, public)
values ('tour-photos', 'tour-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can view tour photos" on storage.objects;
create policy "Public can view tour photos"
  on storage.objects for select
  using (bucket_id = 'tour-photos');

-- 5. Gallery Photos table
create table if not exists public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('Destinations', 'Tour Experiences', 'Vehicle', 'Happy Guests')),
  location text not null default '',
  src text not null,
  alt text not null,
  is_illustration boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists gallery_photos_created_at_idx on public.gallery_photos (created_at desc);

alter table public.gallery_photos enable row level security;

drop policy if exists "Public can read gallery photos" on public.gallery_photos;
create policy "Public can read gallery photos"
  on public.gallery_photos for select
  using (true);

-- 6. Trip Enquiries Inbox table (private — read/managed only via admin API)
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  travel_date text not null default '',
  travelers integer not null default 2,
  pickup text not null default '',
  tour text not null default 'Custom itinerary',
  duration text not null default '',
  requirements text not null default '',
  contact_info text not null default '',
  status text not null default 'new' check (status in ('new', 'replied', 'booked')),
  created_at timestamptz not null default now()
);

create index if not exists enquiries_created_at_idx on public.enquiries (created_at desc);

alter table public.enquiries enable row level security;
