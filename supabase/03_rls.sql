-- =====================================================================
-- KalaSetu – 03_rls.sql   (Row Level Security is the primary security boundary)
-- Roles come from public.user_roles via has_role()/is_admin(); a role sent by the browser is never trusted.
-- =====================================================================
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','user_roles','artisan_profiles','ngo_profiles','categories','products','product_images','addresses',
    'carts','cart_items','wishlists','wishlist_items','orders','order_items','order_events','payments','reviews',
    'artisan_followers','community_posts','post_likes','post_comments','workshops','exhibitions','event_registrations',
    'collaboration_requests','notifications','complaints','artisan_verifications','ngo_verifications','announcements','app_settings'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ---------- profiles / roles ----------
create policy "profiles: read own or admin" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "profiles: update own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles: admin update" on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
-- profiles are created by the auth trigger only (no INSERT policy).

create policy "user_roles: read own or admin" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
-- No INSERT/UPDATE/DELETE policies: roles cannot be changed from the client. Admins are promoted with SQL.

-- ---------- artisans ----------
create policy "artisans: public reads approved, owner and admin read all" on public.artisan_profiles for select to anon, authenticated
  using (verification_status = 'approved' or id = auth.uid() or public.is_admin());
create policy "artisans: create own" on public.artisan_profiles for insert to authenticated
  with check (id = auth.uid() and public.has_role('artisan'));
create policy "artisans: update own" on public.artisan_profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "artisans: admin all" on public.artisan_profiles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- NGOs ----------
create policy "ngos: public reads approved, owner and admin read all" on public.ngo_profiles for select to anon, authenticated
  using (verification_status = 'approved' or id = auth.uid() or public.is_admin());
create policy "ngos: create own" on public.ngo_profiles for insert to authenticated
  with check (id = auth.uid() and public.has_role('ngo'));
create policy "ngos: update own" on public.ngo_profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "ngos: admin all" on public.ngo_profiles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- categories ----------
create policy "categories: public read" on public.categories for select to anon, authenticated
  using (is_active or public.is_admin());
create policy "categories: admin manage" on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- products ----------
create policy "products: public reads live, owner and admin read all" on public.products for select to anon, authenticated
  using ((status = 'approved' and is_active) or artisan_id = auth.uid() or public.is_admin());
create policy "products: verified artisan creates own" on public.products for insert to authenticated
  with check (artisan_id = auth.uid() and public.is_verified_artisan(auth.uid()));
create policy "products: owner updates" on public.products for update to authenticated
  using (artisan_id = auth.uid()) with check (artisan_id = auth.uid());
create policy "products: owner deletes" on public.products for delete to authenticated
  using (artisan_id = auth.uid());
create policy "products: admin all" on public.products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "product_images: read when product readable" on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id));
create policy "product_images: owner manages" on public.product_images for all to authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.artisan_id = auth.uid()))
  with check (exists (select 1 from public.products p where p.id = product_id and p.artisan_id = auth.uid()));
create policy "product_images: admin all" on public.product_images for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- customer-private data ----------
create policy "addresses: own" on public.addresses for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "carts: own" on public.carts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "cart_items: own" on public.cart_items for all to authenticated
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));

create policy "wishlists: own" on public.wishlists for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "wishlist_items: own" on public.wishlist_items for all to authenticated
  using (exists (select 1 from public.wishlists w where w.id = wishlist_id and w.user_id = auth.uid()))
  with check (exists (select 1 from public.wishlists w where w.id = wishlist_id and w.user_id = auth.uid()));

-- ---------- orders (read-only for clients; writes go through place_order / set_order_status) ----------
create policy "orders: customer, artisan or admin read" on public.orders for select to authenticated
  using (customer_id = auth.uid() or artisan_id = auth.uid() or public.is_admin());
create policy "order_items: readable with order" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
create policy "order_events: readable with order" on public.order_events for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
create policy "payments: readable with order" on public.payments for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));

-- ---------- reviews ----------
create policy "reviews: public reads visible; author, artisan, admin read theirs" on public.reviews for select to anon, authenticated
  using (status = 'visible' or customer_id = auth.uid() or artisan_id = auth.uid() or public.is_admin());
create policy "reviews: only buyers of a delivered order may review" on public.reviews for insert to authenticated
  with check (
    customer_id = auth.uid()
    and exists (
      select 1 from public.order_items oi join public.orders o on o.id = oi.order_id
      where oi.product_id = reviews.product_id and o.customer_id = auth.uid() and o.status = 'delivered'
    )
  );
create policy "reviews: author edits own" on public.reviews for update to authenticated
  using (customer_id = auth.uid()) with check (customer_id = auth.uid());
create policy "reviews: author deletes own" on public.reviews for delete to authenticated
  using (customer_id = auth.uid());
create policy "reviews: admin moderates" on public.reviews for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- community ----------
create policy "followers: read related" on public.artisan_followers for select to authenticated
  using (follower_id = auth.uid() or artisan_id = auth.uid() or public.is_admin());
create policy "followers: follow as self" on public.artisan_followers for insert to authenticated
  with check (follower_id = auth.uid());
create policy "followers: unfollow as self" on public.artisan_followers for delete to authenticated
  using (follower_id = auth.uid());

create policy "posts: public reads visible" on public.community_posts for select to anon, authenticated
  using (status = 'visible' or author_id = auth.uid() or public.is_admin());
create policy "posts: create as self" on public.community_posts for insert to authenticated
  with check (author_id = auth.uid());
create policy "posts: author edits own" on public.community_posts for update to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy "posts: author deletes own" on public.community_posts for delete to authenticated
  using (author_id = auth.uid());
create policy "posts: admin moderates" on public.community_posts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "likes: read own" on public.post_likes for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "likes: like as self" on public.post_likes for insert to authenticated with check (user_id = auth.uid());
create policy "likes: unlike as self" on public.post_likes for delete to authenticated using (user_id = auth.uid());

create policy "comments: public read on visible posts" on public.post_comments for select to anon, authenticated
  using (exists (select 1 from public.community_posts p where p.id = post_id));
create policy "comments: create as self" on public.post_comments for insert to authenticated with check (author_id = auth.uid());
create policy "comments: delete own or admin" on public.post_comments for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());

-- ---------- NGO events ----------
create policy "workshops: public reads published" on public.workshops for select to anon, authenticated
  using (status = 'published' or ngo_id = auth.uid() or public.is_admin());
create policy "workshops: verified NGO creates own" on public.workshops for insert to authenticated
  with check (ngo_id = auth.uid() and public.is_verified_ngo(auth.uid()));
create policy "workshops: owner updates" on public.workshops for update to authenticated
  using (ngo_id = auth.uid()) with check (ngo_id = auth.uid());
create policy "workshops: owner deletes" on public.workshops for delete to authenticated using (ngo_id = auth.uid());
create policy "workshops: admin all" on public.workshops for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "exhibitions: public reads published" on public.exhibitions for select to anon, authenticated
  using (status = 'published' or ngo_id = auth.uid() or public.is_admin());
create policy "exhibitions: verified NGO creates own" on public.exhibitions for insert to authenticated
  with check (ngo_id = auth.uid() and public.is_verified_ngo(auth.uid()));
create policy "exhibitions: owner updates" on public.exhibitions for update to authenticated
  using (ngo_id = auth.uid()) with check (ngo_id = auth.uid());
create policy "exhibitions: owner deletes" on public.exhibitions for delete to authenticated using (ngo_id = auth.uid());
create policy "exhibitions: admin all" on public.exhibitions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "registrations: attendee, organiser or admin read" on public.event_registrations for select to authenticated
  using (
    user_id = auth.uid() or public.is_admin()
    or exists (select 1 from public.workshops w where w.id = workshop_id and w.ngo_id = auth.uid())
    or exists (select 1 from public.exhibitions e where e.id = exhibition_id and e.ngo_id = auth.uid())
  );
create policy "registrations: register as self" on public.event_registrations for insert to authenticated
  with check (user_id = auth.uid());
create policy "registrations: attendee updates own" on public.event_registrations for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "registrations: attendee deletes own" on public.event_registrations for delete to authenticated
  using (user_id = auth.uid());

create policy "collab: parties and admin read" on public.collaboration_requests for select to authenticated
  using (ngo_id = auth.uid() or artisan_id = auth.uid() or public.is_admin());
create policy "collab: verified NGO creates" on public.collaboration_requests for insert to authenticated
  with check (ngo_id = auth.uid() and public.is_verified_ngo(auth.uid()));
create policy "collab: artisan responds" on public.collaboration_requests for update to authenticated
  using (artisan_id = auth.uid()) with check (artisan_id = auth.uid());

-- ---------- platform ----------
create policy "notifications: own read" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "notifications: own update" on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notifications: own delete" on public.notifications for delete to authenticated using (user_id = auth.uid());
-- No INSERT policy: notifications are created by trusted database functions only.

create policy "complaints: own read, admin read" on public.complaints for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "complaints: file as self" on public.complaints for insert to authenticated with check (user_id = auth.uid());
create policy "complaints: admin updates" on public.complaints for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "artisan_verifications: own or admin read" on public.artisan_verifications for select to authenticated
  using (artisan_id = auth.uid() or public.is_admin());
create policy "artisan_verifications: submit as self" on public.artisan_verifications for insert to authenticated
  with check (artisan_id = auth.uid() and status = 'pending' and public.has_role('artisan'));
create policy "artisan_verifications: admin decides" on public.artisan_verifications for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "ngo_verifications: own or admin read" on public.ngo_verifications for select to authenticated
  using (ngo_id = auth.uid() or public.is_admin());
create policy "ngo_verifications: submit as self" on public.ngo_verifications for insert to authenticated
  with check (ngo_id = auth.uid() and status = 'pending' and public.has_role('ngo'));
create policy "ngo_verifications: admin decides" on public.ngo_verifications for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "announcements: public read" on public.announcements for select to anon, authenticated using (true);
create policy "announcements: admin manage" on public.announcements for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "announcements: verified NGO posts own" on public.announcements for insert to authenticated
  with check (author_id = auth.uid() and audience = 'all' and is_pinned = false and public.is_verified_ngo(auth.uid()));
create policy "announcements: NGO deletes own" on public.announcements for delete to authenticated
  using (author_id = auth.uid());

create policy "settings: public read" on public.app_settings for select to anon, authenticated using (true);
create policy "settings: admin manage" on public.app_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- Inquiries & newsletter ----------
alter table public.artisan_inquiries enable row level security;
alter table public.newsletter_subscribers enable row level security;

create policy "inquiries: sender or artisan or admin read" on public.artisan_inquiries for select to authenticated
  using (sender_id = auth.uid() or artisan_id = auth.uid() or public.is_admin());
create policy "inquiries: send as self" on public.artisan_inquiries for insert to authenticated
  with check (sender_id = auth.uid() and sender_id <> artisan_id);

-- Anyone may subscribe (insert only). Nobody can read the list from the client; admins read it in the dashboard/SQL editor.
create policy "newsletter: anyone subscribes" on public.newsletter_subscribers for insert to anon, authenticated with check (true);
create policy "newsletter: admin reads" on public.newsletter_subscribers for select to authenticated using (public.is_admin());
