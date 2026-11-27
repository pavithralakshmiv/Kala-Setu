-- =====================================================================
-- KalaSetu – 05_seed.sql  (reference data only – no fake users, artisans or products)
-- =====================================================================
insert into public.categories (name, slug, description, sort_order) values
  ('Pottery & Ceramics',       'pottery-ceramics',    'Hand-thrown and hand-painted clay, terracotta and blue pottery.', 1),
  ('Handloom & Textiles',      'handloom-textiles',   'Woven, printed and embroidered fabrics made on traditional looms.', 2),
  ('Wooden Handicrafts',       'wooden-handicrafts',  'Carved, turned and lacquered woodwork.', 3),
  ('Handmade Jewellery',       'handmade-jewellery',  'Jewellery crafted by hand in traditional styles.', 4),
  ('Paintings & Artwork',      'paintings-artwork',   'Folk and classical paintings by hand.', 5),
  ('Metal Crafts',             'metal-crafts',        'Brass, bronze, dokra and inlay metalwork.', 6),
  ('Bamboo & Cane Products',   'bamboo-cane',         'Woven bamboo and cane baskets, lights and furniture.', 7),
  ('Home Decor',               'home-decor',          'Handmade accents for living spaces.', 8),
  ('Traditional Clothing',     'traditional-clothing','Sarees, dupattas and regional garments.', 9),
  ('Leather Crafts',           'leather-crafts',      'Hand-stitched and hand-tooled leather goods.', 10),
  ('Handmade Accessories',     'handmade-accessories','Bags, pouches and everyday accessories.', 11),
  ('Eco-friendly Products',    'eco-friendly',        'Sustainable products made from natural materials.', 12)
on conflict (slug) do nothing;

insert into public.app_settings (id, value) values
  ('platform', '{"shipping_fee":99,"free_shipping_above":5000,"cod_enabled":true,"test_payments_enabled":true,"maintenance":false}')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- PROMOTE AN ADMIN (run manually in the SQL editor AFTER that person has signed up normally):
--   insert into public.user_roles (user_id, role)
--   select id, 'admin' from auth.users where email = 'you@example.com'
--   on conflict do nothing;
-- ---------------------------------------------------------------------
