-- =====================================================================
-- KalaSetu – 01_schema.sql
-- Run order: 01_schema -> 02_functions_triggers -> 03_rls -> 04_storage -> 05_seed
-- Roles live ONLY in public.user_roles and can never be written by clients.
-- =====================================================================
create extension if not exists pgcrypto;

-- ---------- Identity ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  phone text check (phone is null or phone ~ '^[6-9][0-9]{9}$'),
  avatar_url text,
  city text,
  state text,
  language text not null default 'en' check (language in ('en','hi','kn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('customer','artisan','ngo','admin')),
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create table public.artisan_profiles (
  id uuid primary key references public.profiles(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 80),
  craft text not null,
  bio text,
  story text,
  location_city text,
  state text,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  years_experience int not null default 0 check (years_experience between 0 and 80),
  avatar_url text,
  cover_url text,
  verification_status text not null default 'unsubmitted'
    check (verification_status in ('unsubmitted','pending','approved','rejected')),
  is_featured boolean not null default false,
  follower_count int not null default 0,
  rating_avg numeric(3,2) not null default 0,
  rating_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ngo_profiles (
  id uuid primary key references public.profiles(id) on delete cascade,
  org_name text not null check (char_length(org_name) between 3 and 100),
  mission text,
  registration_number text,
  city text,
  state text,
  website text,
  contact_email text,
  logo_url text,
  verification_status text not null default 'unsubmitted'
    check (verification_status in ('unsubmitted','pending','approved','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Catalogue ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  artisan_id uuid not null references public.artisan_profiles(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  name text not null check (char_length(name) between 3 and 100),
  description text not null default '',
  price numeric(10,2) not null check (price > 0),
  original_price numeric(10,2) check (original_price is null or original_price >= price),
  stock int not null default 0 check (stock >= 0),
  craft_origin text,
  state text,
  material text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','archived')),
  is_active boolean not null default true,
  moderation_note text,
  rating_avg numeric(3,2) not null default 0,
  rating_count int not null default 0,
  sold_count int not null default 0,
  view_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Customer data ----------
create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Home',
  full_name text not null,
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  line1 text not null,
  line2 text,
  city text not null,
  state text not null,
  pincode text not null check (pincode ~ '^[0-9]{6}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity int not null default 1 check (quantity between 1 and 20),
  created_at timestamptz not null default now(),
  unique (cart_id, product_id)
);

create table public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  wishlist_id uuid not null references public.wishlists(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (wishlist_id, product_id)
);

-- ---------- Orders & payments (written only through SECURITY DEFINER functions) ----------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  artisan_id uuid not null references public.artisan_profiles(id) on delete restrict,
  status text not null default 'pending'
    check (status in ('pending','confirmed','processing','shipped','delivered','cancelled')),
  subtotal numeric(10,2) not null default 0,
  shipping_fee numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  shipping_address jsonb not null,
  payment_method text not null check (payment_method in ('cod','test','razorpay')),
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price numeric(10,2) not null,
  quantity int not null check (quantity > 0)
);
create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  note text,
  created_at timestamptz not null default now()
);
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null check (provider in ('cod','test','razorpay')),
  status text not null default 'pending' check (status in ('pending','paid','failed','refunded')),
  amount numeric(10,2) not null,
  is_test boolean not null default false,
  provider_order_id text,
  provider_payment_id text,
  created_at timestamptz not null default now()
);

-- ---------- Reviews ----------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  artisan_id uuid not null references public.artisan_profiles(id) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  reviewer_name text not null default '',
  rating int not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 5 and 1000),
  artisan_reply text,
  status text not null default 'visible' check (status in ('visible','hidden')),
  created_at timestamptz not null default now(),
  unique (product_id, customer_id)
);

-- ---------- Community ----------
create table public.artisan_followers (
  id uuid primary key default gen_random_uuid(),
  artisan_id uuid not null references public.artisan_profiles(id) on delete cascade,
  follower_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (artisan_id, follower_id)
);
create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  author_name text not null default '',
  author_role text not null default 'customer',
  kind text not null default 'post' check (kind in ('post','story')),
  title text,
  body text not null check (char_length(body) between 3 and 2000),
  image_url text,
  like_count int not null default 0,
  comment_count int not null default 0,
  status text not null default 'visible' check (status in ('visible','hidden')),
  created_at timestamptz not null default now()
);
create table public.post_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);
create table public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  author_name text not null default '',
  body text not null check (char_length(body) between 1 and 800),
  created_at timestamptz not null default now()
);

-- ---------- NGO / events ----------
create table public.workshops (
  id uuid primary key default gen_random_uuid(),
  ngo_id uuid not null references public.ngo_profiles(id) on delete cascade,
  title text not null,
  description text,
  craft text,
  location text,
  starts_at timestamptz not null,
  capacity int check (capacity is null or capacity > 0),
  fee numeric(10,2) not null default 0 check (fee >= 0),
  image_url text,
  status text not null default 'published' check (status in ('draft','published','cancelled')),
  created_at timestamptz not null default now()
);
create table public.exhibitions (
  id uuid primary key default gen_random_uuid(),
  ngo_id uuid not null references public.ngo_profiles(id) on delete cascade,
  title text not null,
  description text,
  venue text,
  city text,
  starts_on date not null,
  ends_on date,
  image_url text,
  status text not null default 'published' check (status in ('draft','published','cancelled')),
  created_at timestamptz not null default now()
);
create table public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  workshop_id uuid references public.workshops(id) on delete cascade,
  exhibition_id uuid references public.exhibitions(id) on delete cascade,
  attendee_name text not null,
  attendee_phone text,
  status text not null default 'registered' check (status in ('registered','cancelled')),
  created_at timestamptz not null default now(),
  check (((workshop_id is not null)::int + (exhibition_id is not null)::int) = 1),
  unique (user_id, workshop_id),
  unique (user_id, exhibition_id)
);
create table public.collaboration_requests (
  id uuid primary key default gen_random_uuid(),
  ngo_id uuid not null references public.ngo_profiles(id) on delete cascade,
  artisan_id uuid not null references public.artisan_profiles(id) on delete cascade,
  message text not null check (char_length(message) between 10 and 1000),
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  response text,
  created_at timestamptz not null default now(),
  unique (ngo_id, artisan_id, created_at)
);

-- ---------- Platform ----------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  subject text not null,
  body text not null,
  status text not null default 'open' check (status in ('open','in_review','resolved')),
  admin_response text,
  created_at timestamptz not null default now()
);
create table public.artisan_verifications (
  id uuid primary key default gen_random_uuid(),
  artisan_id uuid not null references public.artisan_profiles(id) on delete cascade,
  doc_type text not null,
  document_path text not null,
  note text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.ngo_verifications (
  id uuid primary key default gen_random_uuid(),
  ngo_id uuid not null references public.ngo_profiles(id) on delete cascade,
  doc_type text not null,
  document_path text not null,
  note text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  audience text not null default 'all' check (audience in ('all','customers','artisans','ngos')),
  is_pinned boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.app_settings (
  id text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------- Indexes ----------
create index on public.user_roles (user_id);
create index on public.artisan_profiles (verification_status, state);
create index on public.artisan_profiles (is_featured) where is_featured;
create index on public.ngo_profiles (verification_status);
create index on public.products (artisan_id);
create index on public.products (category_id);
create index on public.products (status, is_active);
create index on public.products (state);
create index on public.products (sold_count desc);
create index on public.products using gin (to_tsvector('simple', name || ' ' || coalesce(description,'') || ' ' || coalesce(craft_origin,'')));
create index on public.product_images (product_id, sort_order);
create index on public.addresses (user_id);
create index on public.cart_items (cart_id);
create index on public.wishlist_items (wishlist_id);
create index on public.orders (customer_id, created_at desc);
create index on public.orders (artisan_id, created_at desc);
create index on public.orders (status);
create index on public.order_items (order_id);
create index on public.order_events (order_id, created_at);
create index on public.payments (order_id);
create index on public.reviews (product_id);
create index on public.reviews (artisan_id);
create index on public.artisan_followers (follower_id);
create index on public.community_posts (created_at desc);
create index on public.post_likes (post_id);
create index on public.post_comments (post_id, created_at);
create index on public.workshops (ngo_id, starts_at);
create index on public.exhibitions (ngo_id, starts_on);
create index on public.event_registrations (workshop_id);
create index on public.event_registrations (exhibition_id);
create index on public.collaboration_requests (artisan_id);
create index on public.collaboration_requests (ngo_id);
create index on public.notifications (user_id, is_read, created_at desc);
create index on public.complaints (user_id);
create index on public.complaints (status);
create index on public.artisan_verifications (artisan_id, status);
create index on public.ngo_verifications (ngo_id, status);

-- ---------- Inquiries & newsletter ----------
create table public.artisan_inquiries (
  id uuid primary key default gen_random_uuid(),
  artisan_id uuid not null references public.artisan_profiles(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_name text not null default '',
  message text not null check (char_length(message) between 10 and 1000),
  created_at timestamptz not null default now()
);
create index on public.artisan_inquiries (artisan_id, created_at desc);

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  created_at timestamptz not null default now()
);
