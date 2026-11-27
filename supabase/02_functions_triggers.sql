-- =====================================================================
-- KalaSetu – 02_functions_triggers.sql
-- =====================================================================

-- ---------- Role helpers (SECURITY DEFINER so RLS policies can call them safely) ----------
create or replace function public.has_role(_role text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = _role)
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.has_role('admin')
$$;

create or replace function public.is_verified_artisan(_uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.artisan_profiles where id = _uid and verification_status = 'approved')
$$;

create or replace function public.is_verified_ngo(_uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ngo_profiles where id = _uid and verification_status = 'approved')
$$;

-- Internal helper: create a notification. Not callable by clients.
create or replace function public.notify(_user uuid, _title text, _body text, _link text default null) returns void
language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, title, body, link) values (_user, _title, _body, _link)
$$;
revoke all on function public.notify(uuid, text, text, text) from public, anon, authenticated;

-- ---------- updated_at ----------
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

create trigger trg_profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger trg_artisan_touch before update on public.artisan_profiles for each row execute function public.touch_updated_at();
create trigger trg_ngo_touch before update on public.ngo_profiles for each row execute function public.touch_updated_at();
create trigger trg_products_touch before update on public.products for each row execute function public.touch_updated_at();
create trigger trg_orders_touch before update on public.orders for each row execute function public.touch_updated_at();

-- ---------- New user bootstrap ----------
-- The role in signup metadata is user-controlled, so it is WHITELISTED here.
-- 'admin' can never be obtained this way: promote admins manually with SQL (see README).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r text := coalesce(new.raw_user_meta_data ->> 'role', 'customer');
begin
  if r not in ('customer', 'artisan', 'ngo') then r := 'customer'; end if;
  insert into public.profiles (id, email, full_name)
    values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  insert into public.user_roles (user_id, role) values (new.id, r);
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Column protection (clients may not set moderation / counter fields) ----------
-- current_user = 'authenticated' for direct API calls; it is the function owner inside SECURITY DEFINER code.
create or replace function public.protect_artisan_profile() returns trigger language plpgsql as $$
begin
  if current_user = 'authenticated' and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.verification_status := 'unsubmitted'; new.is_featured := false;
      new.follower_count := 0; new.rating_avg := 0; new.rating_count := 0;
    else
      new.verification_status := old.verification_status; new.is_featured := old.is_featured;
      new.follower_count := old.follower_count; new.rating_avg := old.rating_avg; new.rating_count := old.rating_count;
    end if;
  end if;
  return new;
end $$;
create trigger trg_protect_artisan before insert or update on public.artisan_profiles
  for each row execute function public.protect_artisan_profile();

create or replace function public.protect_ngo_profile() returns trigger language plpgsql as $$
begin
  if current_user = 'authenticated' and not public.is_admin() then
    if tg_op = 'INSERT' then new.verification_status := 'unsubmitted';
    else new.verification_status := old.verification_status; end if;
  end if;
  return new;
end $$;
create trigger trg_protect_ngo before insert or update on public.ngo_profiles
  for each row execute function public.protect_ngo_profile();

create or replace function public.protect_product() returns trigger language plpgsql as $$
begin
  if current_user = 'authenticated' and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.status := 'pending'; new.rating_avg := 0; new.rating_count := 0;
      new.sold_count := 0; new.view_count := 0; new.moderation_note := null;
    else
      new.rating_avg := old.rating_avg; new.rating_count := old.rating_count;
      new.sold_count := old.sold_count; new.view_count := old.view_count;
      new.moderation_note := old.moderation_note; new.status := old.status;
      -- Changing name/description re-submits the product for moderation.
      if old.status in ('approved', 'rejected')
         and (new.name is distinct from old.name or new.description is distinct from old.description) then
        new.status := 'pending';
      end if;
    end if;
  end if;
  return new;
end $$;
create trigger trg_protect_product before insert or update on public.products
  for each row execute function public.protect_product();

create or replace function public.protect_complaint() returns trigger language plpgsql as $$
begin
  if current_user = 'authenticated' and not public.is_admin() then
    new.status := 'open'; new.admin_response := null;
  end if;
  return new;
end $$;
create trigger trg_protect_complaint before insert on public.complaints
  for each row execute function public.protect_complaint();

create or replace function public.protect_collab() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then new.status := 'pending'; new.response := null;
  elsif current_user = 'authenticated' and not public.is_admin() then
    new.ngo_id := old.ngo_id; new.artisan_id := old.artisan_id; new.message := old.message;
  end if;
  return new;
end $$;
create trigger trg_protect_collab before insert or update on public.collaboration_requests
  for each row execute function public.protect_collab();

-- Notify on collaboration activity
create or replace function public.collab_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare ngo_name text;
begin
  select org_name into ngo_name from public.ngo_profiles where id = new.ngo_id;
  if tg_op = 'INSERT' then
    perform public.notify(new.artisan_id, 'New collaboration request', coalesce(ngo_name, 'An NGO') || ' would like to collaborate with you.', '/studio');
  elsif new.status is distinct from old.status then
    perform public.notify(new.ngo_id, 'Collaboration ' || new.status, 'An artisan responded to your request.', '/ngo/collaborations');
  end if;
  return new;
end $$;
create trigger trg_collab_notify after insert or update on public.collaboration_requests
  for each row execute function public.collab_notify();

-- ---------- Author names (so clients cannot spoof who wrote a post, comment or review) ----------
create or replace function public.stamp_post() returns trigger language plpgsql security definer set search_path = public as $$
begin
  select full_name into new.author_name from public.profiles where id = new.author_id;
  select role into new.author_role from public.user_roles
    where user_id = new.author_id order by (role = 'admin') desc, (role = 'ngo') desc, (role = 'artisan') desc limit 1;
  if tg_op = 'INSERT' and not public.is_admin() then
    new.status := 'visible'; new.like_count := 0; new.comment_count := 0;
  end if;
  if new.kind = 'story' and new.author_role not in ('artisan', 'ngo', 'admin') then new.kind := 'post'; end if;
  return new;
end $$;
create trigger trg_stamp_post before insert on public.community_posts
  for each row execute function public.stamp_post();

create or replace function public.stamp_comment() returns trigger language plpgsql security definer set search_path = public as $$
begin
  select full_name into new.author_name from public.profiles where id = new.author_id;
  return new;
end $$;
create trigger trg_stamp_comment before insert on public.post_comments
  for each row execute function public.stamp_comment();

create or replace function public.stamp_review() returns trigger language plpgsql security definer set search_path = public as $$
begin
  select full_name into new.reviewer_name from public.profiles where id = new.customer_id;
  select artisan_id into new.artisan_id from public.products where id = new.product_id;
  if current_user = 'authenticated' and not public.is_admin() then new.status := 'visible'; end if;
  return new;
end $$;
create trigger trg_stamp_review before insert on public.reviews
  for each row execute function public.stamp_review();

-- Customers may only edit rating/comment of their own review; replies & moderation are separate.
create or replace function public.protect_review_update() returns trigger language plpgsql as $$
begin
  if current_user = 'authenticated' and not public.is_admin() then
    new.product_id := old.product_id; new.artisan_id := old.artisan_id; new.customer_id := old.customer_id;
    new.reviewer_name := old.reviewer_name; new.artisan_reply := old.artisan_reply; new.status := old.status;
  end if;
  return new;
end $$;
create trigger trg_protect_review_update before update on public.reviews
  for each row execute function public.protect_review_update();

-- ---------- Denormalised counters ----------
create or replace function public.refresh_ratings() returns trigger language plpgsql security definer set search_path = public as $$
declare pid uuid := coalesce(new.product_id, old.product_id); aid uuid := coalesce(new.artisan_id, old.artisan_id);
begin
  update public.products set
    rating_avg = coalesce((select round(avg(rating)::numeric, 2) from public.reviews where product_id = pid and status = 'visible'), 0),
    rating_count = (select count(*) from public.reviews where product_id = pid and status = 'visible')
  where id = pid;
  update public.artisan_profiles set
    rating_avg = coalesce((select round(avg(rating)::numeric, 2) from public.reviews where artisan_id = aid and status = 'visible'), 0),
    rating_count = (select count(*) from public.reviews where artisan_id = aid and status = 'visible')
  where id = aid;
  return null;
end $$;
create trigger trg_reviews_rating after insert or update or delete on public.reviews
  for each row execute function public.refresh_ratings();

create or replace function public.refresh_likes() returns trigger language plpgsql security definer set search_path = public as $$
declare pid uuid := coalesce(new.post_id, old.post_id);
begin
  update public.community_posts set like_count = (select count(*) from public.post_likes where post_id = pid) where id = pid;
  return null;
end $$;
create trigger trg_likes after insert or delete on public.post_likes for each row execute function public.refresh_likes();

create or replace function public.refresh_comments() returns trigger language plpgsql security definer set search_path = public as $$
declare pid uuid := coalesce(new.post_id, old.post_id);
begin
  update public.community_posts set comment_count = (select count(*) from public.post_comments where post_id = pid) where id = pid;
  return null;
end $$;
create trigger trg_comments after insert or delete on public.post_comments for each row execute function public.refresh_comments();

create or replace function public.refresh_followers() returns trigger language plpgsql security definer set search_path = public as $$
declare aid uuid := coalesce(new.artisan_id, old.artisan_id);
begin
  update public.artisan_profiles set follower_count = (select count(*) from public.artisan_followers where artisan_id = aid) where id = aid;
  return null;
end $$;
create trigger trg_followers after insert or delete on public.artisan_followers for each row execute function public.refresh_followers();

-- ---------- Event capacity ----------
create or replace function public.check_capacity() returns trigger language plpgsql security definer set search_path = public as $$
declare cap int; taken int; ngo uuid; ttl text;
begin
  if new.workshop_id is not null then
    select capacity, ngo_id, title into cap, ngo, ttl from public.workshops where id = new.workshop_id and status = 'published';
    if not found then raise exception 'This workshop is not open for registration'; end if;
    select count(*) into taken from public.event_registrations where workshop_id = new.workshop_id and status = 'registered';
    if cap is not null and taken >= cap then raise exception 'This workshop is full'; end if;
  else
    select ngo_id, title into ngo, ttl from public.exhibitions where id = new.exhibition_id and status = 'published';
    if not found then raise exception 'This exhibition is not open for registration'; end if;
  end if;
  perform public.notify(ngo, 'New registration', new.attendee_name || ' registered for ' || ttl, '/ngo/events');
  return new;
end $$;
create trigger trg_capacity before insert on public.event_registrations
  for each row execute function public.check_capacity();

-- ---------- Verification workflow ----------
create or replace function public.artisan_verification_submitted() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.artisan_profiles set verification_status = 'pending' where id = new.artisan_id and verification_status <> 'approved';
  return new;
end $$;
create trigger trg_artisan_ver_new after insert on public.artisan_verifications
  for each row execute function public.artisan_verification_submitted();

create or replace function public.artisan_verification_reviewed() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    new.reviewed_by := auth.uid(); new.reviewed_at := now();
  end if;
  return new;
end $$;
create trigger trg_artisan_ver_review before update on public.artisan_verifications
  for each row execute function public.artisan_verification_reviewed();

create or replace function public.artisan_verification_synced() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and new.status in ('approved', 'rejected') then
    update public.artisan_profiles set verification_status = new.status where id = new.artisan_id;
    perform public.notify(new.artisan_id,
      case when new.status = 'approved' then 'You are verified!' else 'Verification needs attention' end,
      case when new.status = 'approved' then 'You can now publish products on KalaSetu.' else coalesce(new.admin_note, 'Please review the note and resubmit your documents.') end,
      '/studio/verification');
  end if;
  return null;
end $$;
create trigger trg_artisan_ver_sync after update on public.artisan_verifications
  for each row execute function public.artisan_verification_synced();

create or replace function public.ngo_verification_submitted() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.ngo_profiles set verification_status = 'pending' where id = new.ngo_id and verification_status <> 'approved';
  return new;
end $$;
create trigger trg_ngo_ver_new after insert on public.ngo_verifications
  for each row execute function public.ngo_verification_submitted();

create or replace function public.ngo_verification_reviewed() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then new.reviewed_by := auth.uid(); new.reviewed_at := now(); end if;
  return new;
end $$;
create trigger trg_ngo_ver_review before update on public.ngo_verifications
  for each row execute function public.ngo_verification_reviewed();

create or replace function public.ngo_verification_synced() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and new.status in ('approved', 'rejected') then
    update public.ngo_profiles set verification_status = new.status where id = new.ngo_id;
    perform public.notify(new.ngo_id,
      case when new.status = 'approved' then 'Your NGO is verified' else 'Verification needs attention' end,
      case when new.status = 'approved' then 'You can now publish events and contact artisans.' else coalesce(new.admin_note, 'Please review the note and resubmit your documents.') end,
      '/ngo/verification');
  end if;
  return null;
end $$;
create trigger trg_ngo_ver_sync after update on public.ngo_verifications
  for each row execute function public.ngo_verification_synced();

-- Product moderation notifications
create or replace function public.product_moderated() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and new.status in ('approved', 'rejected') then
    perform public.notify(new.artisan_id,
      'Product ' || new.status || ': ' || new.name,
      coalesce(new.moderation_note, case when new.status = 'approved' then 'It is now live in the marketplace.' else 'Please update it and it will be reviewed again.' end),
      '/studio/products');
  end if;
  return null;
end $$;
create trigger trg_product_moderated after update on public.products
  for each row execute function public.product_moderated();

-- =====================================================================
-- Order RPCs. Orders, items, payments and stock are NEVER written directly by clients.
-- Prices and stock are read from the database, not trusted from the browser.
-- =====================================================================
create or replace function public.place_order(p_items jsonb, p_address jsonb, p_payment_method text)
returns uuid[] language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid(); aid uuid; oid uuid; it jsonb; prod public.products; qty int;
  sub numeric; ship numeric; ids uuid[] := '{}';
begin
  if me is null then raise exception 'Please sign in to place an order'; end if;
  if p_payment_method not in ('cod', 'test') then raise exception 'Unsupported payment method'; end if;
  -- Admin-controlled switches (Platform settings). Default to enabled if the row is missing.
  if p_payment_method = 'cod' and not coalesce((select (value ->> 'cod_enabled')::boolean from public.app_settings where id = 'platform'), true) then
    raise exception 'Cash on delivery is currently unavailable';
  end if;
  if p_payment_method = 'test' and not coalesce((select (value ->> 'test_payments_enabled')::boolean from public.app_settings where id = 'platform'), true) then
    raise exception 'Test payments are currently disabled';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'Your cart is empty'; end if;
  if coalesce(p_address ->> 'line1', '') = '' or coalesce(p_address ->> 'city', '') = ''
     or coalesce(p_address ->> 'pincode', '') !~ '^[0-9]{6}$' or coalesce(p_address ->> 'phone', '') !~ '^[6-9][0-9]{9}$' then
    raise exception 'Please provide a complete shipping address';
  end if;

  for aid in
    select distinct p.artisan_id from jsonb_array_elements(p_items) i
    join public.products p on p.id = (i ->> 'product_id')::uuid
  loop
    if aid = me then raise exception 'You cannot buy your own products'; end if;
    insert into public.orders (customer_id, artisan_id, shipping_address, payment_method)
      values (me, aid, p_address, p_payment_method) returning id into oid;
    sub := 0;
    for it in select * from jsonb_array_elements(p_items) loop
      select * into prod from public.products where id = (it ->> 'product_id')::uuid for update;
      if prod.id is null or prod.artisan_id <> aid then continue; end if;
      qty := greatest(least(coalesce((it ->> 'quantity')::int, 1), 20), 1);
      if prod.status <> 'approved' or not prod.is_active then raise exception '% is no longer available', prod.name; end if;
      if prod.stock < qty then raise exception 'Only % left of %', prod.stock, prod.name; end if;
      insert into public.order_items (order_id, product_id, product_name, unit_price, quantity)
        values (oid, prod.id, prod.name, prod.price, qty);
      update public.products set stock = stock - qty, sold_count = sold_count + qty where id = prod.id;
      sub := sub + prod.price * qty;
    end loop;
    ship := case when sub >= 5000 then 0 else 99 end;
    update public.orders set subtotal = sub, shipping_fee = ship, total = sub + ship where id = oid;
    -- 'test' is a clearly labelled sandbox payment (no money moves). 'cod' stays pending until delivery.
    insert into public.payments (order_id, provider, status, amount, is_test)
      values (oid, p_payment_method, case when p_payment_method = 'test' then 'paid' else 'pending' end, sub + ship, p_payment_method = 'test');
    insert into public.order_events (order_id, status, note) values (oid, 'pending', 'Order placed');
    perform public.notify(aid, 'New order received', 'You have a new order worth ₹' || (sub + ship), '/studio/orders');
    perform public.notify(me, 'Order placed', 'Your order was sent to the artisan for confirmation.', '/orders/' || oid);
    ids := ids || oid;
  end loop;

  delete from public.cart_items where cart_id in (select id from public.carts where user_id = me);
  return ids;
end $$;

create or replace function public.set_order_status(p_order_id uuid, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); o public.orders; ok boolean := false; it record;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if p_status not in ('confirmed', 'processing', 'shipped', 'delivered', 'cancelled') then raise exception 'Invalid status'; end if;

  if public.is_admin() then ok := o.status not in ('delivered', 'cancelled');
  elsif me = o.artisan_id then
    ok := (o.status = 'pending' and p_status in ('confirmed', 'cancelled'))
       or (o.status = 'confirmed' and p_status in ('processing', 'cancelled'))
       or (o.status = 'processing' and p_status = 'shipped')
       or (o.status = 'shipped' and p_status = 'delivered');
  elsif me = o.customer_id then
    ok := p_status = 'cancelled' and o.status in ('pending', 'confirmed');
  else raise exception 'Not allowed';
  end if;
  if not ok then raise exception 'Cannot change order from % to %', o.status, p_status; end if;

  update public.orders set status = p_status, cancel_reason = case when p_status = 'cancelled' then p_note else cancel_reason end where id = o.id;
  insert into public.order_events (order_id, status, note) values (o.id, p_status, p_note);

  if p_status = 'cancelled' then
    for it in select product_id, quantity from public.order_items where order_id = o.id loop
      update public.products set stock = stock + it.quantity, sold_count = greatest(sold_count - it.quantity, 0) where id = it.product_id;
    end loop;
    update public.payments set status = 'refunded' where order_id = o.id and status = 'paid';
  elsif p_status = 'delivered' then
    update public.payments set status = 'paid' where order_id = o.id and provider = 'cod' and status = 'pending';
  end if;

  perform public.notify(o.customer_id, 'Order ' || p_status, 'Your order is now ' || p_status || '.', '/orders/' || o.id);
  if me = o.customer_id then
    perform public.notify(o.artisan_id, 'Order cancelled by customer', coalesce(p_note, 'The customer cancelled the order.'), '/studio/orders');
  end if;
end $$;

create or replace function public.reply_to_review(p_review_id uuid, p_reply text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_reply, '')) not between 2 and 600 then raise exception 'Reply must be 2–600 characters'; end if;
  update public.reviews set artisan_reply = p_reply where id = p_review_id and artisan_id = auth.uid();
  if not found then raise exception 'Not allowed'; end if;
end $$;

create or replace function public.track_product_view(p_id uuid) returns void
language sql security definer set search_path = public as $$
  update public.products set view_count = view_count + 1 where id = p_id and status = 'approved'
$$;

revoke all on function public.place_order(jsonb, jsonb, text) from public, anon;
revoke all on function public.set_order_status(uuid, text, text) from public, anon;
revoke all on function public.reply_to_review(uuid, text) from public, anon;
grant execute on function public.place_order(jsonb, jsonb, text) to authenticated;
grant execute on function public.set_order_status(uuid, text, text) to authenticated;
grant execute on function public.reply_to_review(uuid, text) to authenticated;
grant execute on function public.track_product_view(uuid) to anon, authenticated;

-- ---------- Inquiries: stamp sender name + notify the artisan ----------
create or replace function public.stamp_inquiry() returns trigger language plpgsql security definer set search_path = public as $$
begin
  select full_name into new.sender_name from public.profiles where id = new.sender_id;
  perform public.notify(new.artisan_id, 'New customer inquiry', left(new.message, 80), '/studio');
  return new;
end $$;
create trigger trg_stamp_inquiry before insert on public.artisan_inquiries
  for each row execute function public.stamp_inquiry();
