// SAMPLE DATA for browser-only DEMO mode (used when Supabase is not configured).
// Every name, review and number below is fictional sample content, shown with a "Demo mode" banner in the UI.
// It is stored in localStorage only and never mixed with real Supabase data.
import { CRAFT_STATES } from './crafts'

export const DEMO_VERSION = 3
export const DEMO_PASSWORD = 'Demo@1234'
export const DEMO_ACCOUNTS = [
  { role: 'customer', email: 'customer@demo.kalasetu', label: 'Customer' },
  { role: 'artisan', email: 'artisan@demo.kalasetu', label: 'Artisan' },
  { role: 'ngo', email: 'ngo@demo.kalasetu', label: 'NGO' },
  { role: 'admin', email: 'admin@demo.kalasetu', label: 'Admin' },
]

const day = 86400000
const ago = (d, h = 0) => new Date(Date.now() - d * day - h * 3600000).toISOString()
const ahead = (d) => new Date(Date.now() + d * day).toISOString()

const CATS = [
  ['pottery-ceramics', 'Pottery & Ceramics'], ['handloom-textiles', 'Handloom & Textiles'], ['wooden-handicrafts', 'Wooden Handicrafts'],
  ['handmade-jewellery', 'Handmade Jewellery'], ['paintings-artwork', 'Paintings & Artwork'], ['metal-crafts', 'Metal Crafts'],
  ['bamboo-cane', 'Bamboo & Cane Products'], ['home-decor', 'Home Decor'], ['traditional-clothing', 'Traditional Clothing'],
  ['leather-crafts', 'Leather Crafts'], ['handmade-accessories', 'Handmade Accessories'], ['eco-friendly', 'Eco-friendly Products'],
]

const ARTISANS = [
  { id: 'a1', display_name: 'Lakshmi Devi', craft: 'Traditional Pottery', location_city: 'Hyderabad', state: 'Telangana', latitude: 17.38, longitude: 78.48, years_experience: 22, followers: 1200,
    bio: 'A traditional potter carrying forward her family’s craft for generations. Every piece is shaped on the wheel and fired in a wood kiln.',
    story: 'This is a sample profile. Pottery in many Indian villages is a family craft: clay is dug locally, shaped on a wheel, painted by hand and fired in a kiln. On KalaSetu, real artisans tell their own stories here.' },
  { id: 'a2', display_name: 'Meera Prajapat', craft: 'Blue Pottery & Block Print', location_city: 'Jaipur', state: 'Rajasthan', latitude: 26.91, longitude: 75.79, years_experience: 15, followers: 860,
    bio: 'Works with blue pottery glazes and hand-block printing in Jaipur, and stitches mojari with a family workshop.', story: 'Sample profile for demonstration.' },
  { id: 'a3', display_name: 'Ramesh Gowda', craft: 'Lacquered Wooden Toys', location_city: 'Channapatna', state: 'Karnataka', latitude: 12.65, longitude: 77.21, years_experience: 18, followers: 640,
    bio: 'Turns and lacquers wooden toys and beads on a hand-driven lathe in Channapatna.', story: 'Sample profile for demonstration.' },
  { id: 'a4', display_name: 'Anjali Sheth', craft: 'Bandhani & Kutch Embroidery', location_city: 'Bhuj', state: 'Gujarat', latitude: 23.25, longitude: 69.67, years_experience: 12, followers: 980,
    bio: 'Leads a small group of women who tie-dye Bandhani and stitch mirror-work embroidery in Kutch.', story: 'Sample profile for demonstration.' },
  { id: 'a5', display_name: 'Subrata Mondal', craft: 'Dokra, Kantha & Terracotta', location_city: 'Bankura', state: 'West Bengal', latitude: 23.23, longitude: 87.07, years_experience: 25, followers: 520,
    bio: 'Casts dokra figures by the lost-wax method and works with family members on kantha stitching and terracotta.', story: 'Sample profile for demonstration.' },
  { id: 'a6', display_name: 'Kavitha Rajan', craft: 'Silk Weaving & Tanjore Art', location_city: 'Kanchipuram', state: 'Tamil Nadu', latitude: 12.83, longitude: 79.7, years_experience: 20, followers: 1500,
    bio: 'Third-generation weaver and painter working with silk, gold leaf and bronze in Tamil Nadu.', story: 'Sample profile for demonstration.' },
  { id: 'a7', display_name: 'Bimal Das', craft: 'Bamboo & Cane', location_city: 'Guwahati', state: 'Assam', latitude: 26.14, longitude: 91.74, years_experience: 16, followers: 410,
    bio: 'Weaves baskets, lamps and tableware from locally grown bamboo and cane.', story: 'Sample profile for demonstration.' },
  { id: 'a8', display_name: 'Suresh Naik', craft: 'Bidriware', location_city: 'Bidar', state: 'Karnataka', latitude: 17.91, longitude: 77.52, years_experience: 30, followers: 730,
    bio: 'Engraves and inlays silver on blackened metal in the Bidri tradition.', story: 'Sample profile for demonstration.' },
]

// [id, artisan, category slug, name, price, original, stock, state, origin, material, sold]
const PRODUCTS = [
  ['p1', 'a1', 'pottery-ceramics', 'Handpainted Terracotta Pot', 899, 1199, 14, 'Telangana', 'Kumbhar community, Telangana', 'Terracotta clay', 96],
  ['p2', 'a1', 'home-decor', 'Terracotta Diya Set of 12', 449, null, 40, 'Telangana', 'Telangana', 'Terracotta clay', 150],
  ['p3', 'a1', 'eco-friendly', 'Clay Water Bottle', 599, 749, 22, 'Telangana', 'Telangana', 'Unglazed clay', 74],
  ['p4', 'a2', 'pottery-ceramics', 'Blue Pottery Serving Bowl', 1250, 1550, 9, 'Rajasthan', 'Jaipur, Rajasthan', 'Quartz-based dough, glaze', 61],
  ['p5', 'a2', 'handloom-textiles', 'Block Print Table Runner', 1099, null, 18, 'Rajasthan', 'Rajasthan', 'Cotton, natural dyes', 48],
  ['p6', 'a2', 'leather-crafts', 'Jaipuri Mojari Pair', 1499, 1799, 12, 'Rajasthan', 'Jaipur, Rajasthan', 'Leather', 39],
  ['p7', 'a3', 'wooden-handicrafts', 'Lacquered Wooden Toy Train', 749, null, 30, 'Karnataka', 'Channapatna, Karnataka', 'Wood, lacquer', 120],
  ['p8', 'a3', 'handmade-jewellery', 'Lacquered Bead Necklace', 650, 850, 25, 'Karnataka', 'Channapatna, Karnataka', 'Wood, lacquer', 55],
  ['p9', 'a3', 'wooden-handicrafts', 'Carved Wooden Spice Box', 1350, null, 8, 'Karnataka', 'Karnataka', 'Wood', 33],
  ['p10', 'a4', 'traditional-clothing', 'Handloom Bandhani Dupatta', 1499, 1899, 16, 'Gujarat', 'Kutch, Gujarat', 'Cotton, natural dyes', 132],
  ['p11', 'a4', 'home-decor', 'Kutch Embroidered Wall Hanging', 1799, null, 6, 'Gujarat', 'Kutch, Gujarat', 'Cotton, mirror work', 28],
  ['p12', 'a4', 'handmade-accessories', 'Mirror-work Potli Bag', 799, 999, 20, 'Gujarat', 'Kutch, Gujarat', 'Cotton, silk thread', 66],
  ['p13', 'a5', 'metal-crafts', 'Dokra Dancing Figurine', 1899, null, 7, 'West Bengal', 'West Bengal', 'Brass (lost-wax cast)', 44],
  ['p14', 'a5', 'handloom-textiles', 'Kantha Stitch Throw', 2499, 2999, 5, 'West Bengal', 'West Bengal', 'Cotton', 36],
  ['p15', 'a5', 'pottery-ceramics', 'Terracotta Horse', 1100, null, 11, 'West Bengal', 'Bankura, West Bengal', 'Terracotta clay', 52],
  ['p16', 'a6', 'traditional-clothing', 'Kanchipuram Silk Saree', 12500, 14500, 3, 'Tamil Nadu', 'Kanchipuram, Tamil Nadu', 'Silk, zari', 18],
  ['p17', 'a6', 'paintings-artwork', 'Tanjore Painting – Krishna', 8900, null, 2, 'Tamil Nadu', 'Thanjavur style', 'Wood panel, gold leaf', 9],
  ['p18', 'a6', 'metal-crafts', 'Bronze Oil Lamp', 3200, 3600, 10, 'Tamil Nadu', 'Tamil Nadu', 'Bronze', 27],
  ['p19', 'a7', 'bamboo-cane', 'Bamboo Storage Basket', 699, null, 35, 'Assam', 'Assam', 'Bamboo', 81],
  ['p20', 'a7', 'bamboo-cane', 'Cane Lampshade', 1150, 1350, 14, 'Assam', 'Assam', 'Cane', 40],
  ['p21', 'a7', 'eco-friendly', 'Bamboo Tableware Set', 899, null, 28, 'Assam', 'Assam', 'Bamboo', 58],
  ['p22', 'a8', 'metal-crafts', 'Bidriware Vase', 4200, 4900, 4, 'Karnataka', 'Bidar, Karnataka', 'Zinc alloy, silver inlay', 21],
  ['p23', 'a8', 'handmade-jewellery', 'Bidri Silver-inlay Pendant', 1650, null, 13, 'Karnataka', 'Bidar, Karnataka', 'Zinc alloy, silver inlay', 30],
  ['p24', 'a8', 'home-decor', 'Bidriware Coaster Set', 1300, null, 17, 'Karnataka', 'Bidar, Karnataka', 'Zinc alloy, silver inlay', 35],
]

const DESCRIPTIONS = {
  'pottery-ceramics': 'Shaped by hand and finished with traditional motifs. Each piece varies slightly, which is part of the charm of handmade pottery.',
  'handloom-textiles': 'Made on traditional looms or printed by hand. Small variations in colour and pattern are natural in handmade textiles.',
  'wooden-handicrafts': 'Turned and finished by hand from sustainably sourced wood. Wipe clean with a dry cloth.',
  'handmade-jewellery': 'A handcrafted piece made in a traditional technique. Store away from moisture.',
  'paintings-artwork': 'Painted by hand using traditional methods. Display away from direct sunlight and moisture.',
  'metal-crafts': 'Cast or worked by hand in a traditional technique. Wipe with a soft dry cloth.',
  'bamboo-cane': 'Woven by hand from natural bamboo and cane. Keep dry and out of prolonged sunlight.',
  'home-decor': 'A handmade accent for your home, made using a regional craft technique.',
  'traditional-clothing': 'Handcrafted garment. Dry clean or gentle cold hand-wash is recommended.',
  'leather-crafts': 'Hand-stitched leather with traditional detailing. Condition occasionally and keep away from water.',
  'handmade-accessories': 'Handmade with traditional embroidery and detailing, made to be used every day.',
  'eco-friendly': 'Made from natural, renewable materials with minimal processing.',
}

export function buildDemoTables() {
  const T = {}
  T.categories = CATS.map(([slug, name], i) => ({ id: 'cat-' + slug, slug, name, sort_order: i + 1, is_active: true, description: '', created_at: ago(90) }))
  const catId = (slug) => 'cat-' + slug

  const people = [
    { id: 'c1', email: 'customer@demo.kalasetu', full_name: 'Pavithra Lakshmi V', phone: '9876543210', city: 'Bengaluru', state: 'Karnataka', role: 'customer' },
    { id: 'c2', email: 'asha@demo.kalasetu', full_name: 'Asha Menon', phone: '9812345670', city: 'Kochi', state: 'Kerala', role: 'customer' },
    { id: 'c3', email: 'rohan@demo.kalasetu', full_name: 'Rohan Verma', phone: '9811122233', city: 'Delhi', state: 'Delhi', role: 'customer' },
    { id: 'n1', email: 'ngo@demo.kalasetu', full_name: 'Hastakala Sahayata Trust (sample)', phone: '', city: 'New Delhi', state: 'Delhi', role: 'ngo' },
    { id: 'n2', email: 'ngo2@demo.kalasetu', full_name: 'Sutradhar Foundation (sample)', phone: '', city: 'Bengaluru', state: 'Karnataka', role: 'ngo' },
    { id: 'adm1', email: 'admin@demo.kalasetu', full_name: 'Platform Admin', phone: '', city: '', state: '', role: 'admin' },
    ...ARTISANS.map((a, i) => ({ id: a.id, email: i === 0 ? 'artisan@demo.kalasetu' : `${a.id}@demo.kalasetu`, full_name: a.display_name, phone: '', city: a.location_city, state: a.state, role: 'artisan' })),
  ]
  T.profiles = people.map((p) => ({ id: p.id, email: p.email, full_name: p.full_name, phone: p.phone, avatar_url: null, city: p.city, state: p.state, language: 'en', created_at: ago(120) }))
  T.user_roles = people.map((p) => ({ id: 'r-' + p.id, user_id: p.id, role: p.role, created_at: ago(120) }))
  T.demo_users = people.filter((p) => ['c1', 'n1', 'adm1', 'a1'].includes(p.id)).map((p) => ({ id: p.id, email: p.email, password: DEMO_PASSWORD }))
  T.demo_users.push(...people.filter((p) => ['c2', 'c3', 'n2'].includes(p.id)).map((p) => ({ id: p.id, email: p.email, password: DEMO_PASSWORD })))

  T.artisan_profiles = ARTISANS.map((a, i) => ({ id: a.id, display_name: a.display_name, craft: a.craft, bio: a.bio, story: a.story, location_city: a.location_city, state: a.state,
    latitude: a.latitude, longitude: a.longitude, years_experience: a.years_experience, avatar_url: null, cover_url: null, verification_status: 'approved',
    is_featured: i < 6, follower_count: a.followers, rating_avg: 4.6, rating_count: 20 + i * 7, created_at: ago(200 - i * 5) }))
  T.ngo_profiles = [
    { id: 'n1', org_name: 'Hastakala Sahayata Trust (sample)', mission: 'A sample NGO that supports artisan clusters with design workshops, market access and exhibitions.', registration_number: 'SAMPLE-0001', city: 'New Delhi', state: 'Delhi', website: '', contact_email: 'ngo@demo.kalasetu', logo_url: null, verification_status: 'approved', created_at: ago(150) },
    { id: 'n2', org_name: 'Sutradhar Foundation (sample)', mission: 'A sample foundation documenting craft traditions and organising community learning events.', registration_number: 'SAMPLE-0002', city: 'Bengaluru', state: 'Karnataka', website: '', contact_email: 'ngo2@demo.kalasetu', logo_url: null, verification_status: 'pending', created_at: ago(10) },
  ]

  T.products = PRODUCTS.map(([id, aid, cat, name, price, original, stock, state, origin, material, sold], i) => ({
    id, artisan_id: aid, category_id: catId(cat), name, description: DESCRIPTIONS[cat], price, original_price: original, stock, craft_origin: origin, state, material,
    status: 'approved', is_active: true, moderation_note: null, rating_avg: +(4.3 + ((i * 7) % 7) / 10).toFixed(1), rating_count: 8 + ((i * 5) % 30), sold_count: sold, view_count: sold * 9 + 40, created_at: ago(60 - i * 2),
  }))
  T.products.push({ id: 'p25', artisan_id: 'a1', category_id: catId('pottery-ceramics'), name: 'Painted Clay Planter (awaiting review)', description: 'A hand-painted clay planter with a traditional border. Submitted for moderation.', price: 699, original_price: null, stock: 10, craft_origin: 'Telangana', state: 'Telangana', material: 'Clay', status: 'pending', is_active: true, moderation_note: null, rating_avg: 0, rating_count: 0, sold_count: 0, view_count: 0, created_at: ago(1) })
  T.product_images = []

  T.addresses = [{ id: 'ad1', user_id: 'c1', label: 'Home', full_name: 'Pavithra Lakshmi V', phone: '9876543210', line1: 'Sir MVIT, Hunasamaranahalli', line2: '', city: 'Bengaluru', state: 'Karnataka', pincode: '562157', is_default: true }]
  T.carts = []; T.cart_items = []; T.wishlists = []; T.wishlist_items = []

  const addr = { full_name: 'Pavithra Lakshmi V', phone: '9876543210', line1: 'Sir MVIT, Hunasamaranahalli', line2: '', city: 'Bengaluru', state: 'Karnataka', pincode: '562157' }
  T.orders = [
    { id: 'o1', customer_id: 'c1', artisan_id: 'a1', status: 'delivered', subtotal: 899, shipping_fee: 99, total: 998, shipping_address: addr, payment_method: 'test', cancel_reason: null, created_at: ago(20), updated_at: ago(14) },
    { id: 'o2', customer_id: 'c1', artisan_id: 'a4', status: 'shipped', subtotal: 1499, shipping_fee: 99, total: 1598, shipping_address: addr, payment_method: 'cod', cancel_reason: null, created_at: ago(4), updated_at: ago(1) },
    { id: 'o3', customer_id: 'c2', artisan_id: 'a1', status: 'pending', subtotal: 449 * 2, shipping_fee: 99, total: 997, shipping_address: { ...addr, full_name: 'Asha Menon', city: 'Kochi', state: 'Kerala', pincode: '682001' }, payment_method: 'cod', cancel_reason: null, created_at: ago(0, 3), updated_at: ago(0, 3) },
    { id: 'o4', customer_id: 'c3', artisan_id: 'a1', status: 'processing', subtotal: 599, shipping_fee: 99, total: 698, shipping_address: { ...addr, full_name: 'Rohan Verma', city: 'Delhi', state: 'Delhi', pincode: '110001' }, payment_method: 'test', cancel_reason: null, created_at: ago(2), updated_at: ago(1) },
    { id: 'o5', customer_id: 'c3', artisan_id: 'a1', status: 'delivered', subtotal: 1348, shipping_fee: 99, total: 1447, shipping_address: { ...addr, full_name: 'Rohan Verma', city: 'Delhi', state: 'Delhi', pincode: '110001' }, payment_method: 'test', cancel_reason: null, created_at: ago(35), updated_at: ago(28) },
  ]
  T.order_items = [
    { id: 'oi1', order_id: 'o1', product_id: 'p1', product_name: 'Handpainted Terracotta Pot', unit_price: 899, quantity: 1 },
    { id: 'oi2', order_id: 'o2', product_id: 'p10', product_name: 'Handloom Bandhani Dupatta', unit_price: 1499, quantity: 1 },
    { id: 'oi3', order_id: 'o3', product_id: 'p2', product_name: 'Terracotta Diya Set of 12', unit_price: 449, quantity: 2 },
    { id: 'oi4', order_id: 'o4', product_id: 'p3', product_name: 'Clay Water Bottle', unit_price: 599, quantity: 1 },
    { id: 'oi5', order_id: 'o5', product_id: 'p2', product_name: 'Terracotta Diya Set of 12', unit_price: 449, quantity: 3 },
  ]
  const ev = (oid, s, d, note) => ({ id: `ev-${oid}-${s}`, order_id: oid, status: s, note, created_at: ago(d) })
  T.order_events = [ev('o1', 'pending', 20, 'Order placed'), ev('o1', 'confirmed', 19), ev('o1', 'shipped', 17), ev('o1', 'delivered', 14),
    ev('o2', 'pending', 4, 'Order placed'), ev('o2', 'confirmed', 3), ev('o2', 'shipped', 1), ev('o3', 'pending', 0, 'Order placed'),
    ev('o4', 'pending', 2, 'Order placed'), ev('o4', 'confirmed', 2), ev('o4', 'processing', 1), ev('o5', 'pending', 35, 'Order placed'), ev('o5', 'delivered', 28)]
  T.payments = T.orders.map((o) => ({ id: 'pay-' + o.id, order_id: o.id, provider: o.payment_method, status: o.payment_method === 'test' || o.status === 'delivered' ? 'paid' : 'pending', amount: o.total, is_test: o.payment_method === 'test', created_at: o.created_at }))

  T.reviews = [
    { id: 'rv1', product_id: 'p1', artisan_id: 'a1', customer_id: 'c3', reviewer_name: 'Rohan Verma', rating: 5, comment: 'Beautiful colours and well packed. It looks even better in person.', artisan_reply: 'Thank you Rohan! Glad it arrived safely.', status: 'visible', created_at: ago(18) },
    { id: 'rv2', product_id: 'p2', artisan_id: 'a1', customer_id: 'c3', reviewer_name: 'Rohan Verma', rating: 4, comment: 'Lovely diyas, a couple were slightly smaller than the rest, but that is handmade.', artisan_reply: null, status: 'visible', created_at: ago(26) },
    { id: 'rv3', product_id: 'p10', artisan_id: 'a4', customer_id: 'c2', reviewer_name: 'Asha Menon', rating: 5, comment: 'The tie-dye work is so fine. Soft cotton and the colours did not bleed.', artisan_reply: null, status: 'visible', created_at: ago(12) },
    { id: 'rv4', product_id: 'p7', artisan_id: 'a3', customer_id: 'c2', reviewer_name: 'Asha Menon', rating: 5, comment: 'My nephew loves it. Smooth finish and bright, safe colours.', artisan_reply: null, status: 'visible', created_at: ago(30) },
    { id: 'rv5', product_id: 'p16', artisan_id: 'a6', customer_id: 'c3', reviewer_name: 'Rohan Verma', rating: 5, comment: 'A gift for my mother, she was delighted with the weave and the zari.', artisan_reply: null, status: 'visible', created_at: ago(44) },
    { id: 'rv6', product_id: 'p19', artisan_id: 'a7', customer_id: 'c2', reviewer_name: 'Asha Menon', rating: 4, comment: 'Sturdy and neat weaving. Slight bamboo smell at first which faded in a day.', artisan_reply: null, status: 'visible', created_at: ago(22) },
  ]

  T.artisan_followers = [{ id: 'f1', artisan_id: 'a1', follower_id: 'c1', created_at: ago(30) }]
  T.community_posts = [
    { id: 'cp1', author_id: 'a1', author_name: 'Lakshmi Devi', author_role: 'artisan', kind: 'post', title: null, body: 'Fresh from the kiln this morning. Traditional crafts, timeless beauty.', image_url: null, art: 'pottery', like_count: 842, comment_count: 2, status: 'visible', created_at: ago(0, 2) },
    { id: 'cp2', author_id: 'a3', author_name: 'Ramesh Gowda', author_role: 'artisan', kind: 'story', title: 'Why we still use hand-driven lathes', body: 'In our workshop the lathe is driven by a hand-held cord. It is slower, but it lets us feel the wood and decide when to stop. The lacquer is then rubbed on while the piece is still spinning, which is how the soft shine appears.', image_url: null, art: 'wood', like_count: 311, comment_count: 1, status: 'visible', created_at: ago(2) },
    { id: 'cp3', author_id: 'n1', author_name: 'Hastakala Sahayata Trust (sample)', author_role: 'ngo', kind: 'post', title: null, body: 'Our next workshop is open for registration. Come learn the basics of block printing from a master artisan.', image_url: null, art: 'textile', like_count: 128, comment_count: 0, status: 'visible', created_at: ago(3) },
    { id: 'cp4', author_id: 'c2', author_name: 'Asha Menon', author_role: 'customer', kind: 'post', title: null, body: 'Unboxed my Bandhani dupatta today. The detail in the knots is unreal.', image_url: null, art: 'textile', like_count: 56, comment_count: 0, status: 'visible', created_at: ago(5) },
    { id: 'cp5', author_id: 'a4', author_name: 'Anjali Sheth', author_role: 'artisan', kind: 'story', title: 'A day in the Bandhani workshop', body: 'Each tiny dot is tied by hand before dyeing. A single dupatta can take several days to prepare, depending on the pattern. We dry the cloth in the open air so the colours settle slowly.', image_url: null, art: 'textile', like_count: 203, comment_count: 0, status: 'visible', created_at: ago(7) },
  ]
  T.post_likes = [{ id: 'pl1', post_id: 'cp1', user_id: 'c1' }]
  T.post_comments = [
    { id: 'pc1', post_id: 'cp1', author_id: 'c1', author_name: 'Pavithra Lakshmi V', body: 'The colours are gorgeous!', created_at: ago(0, 1) },
    { id: 'pc2', post_id: 'cp1', author_id: 'a2', author_name: 'Meera Prajapat', body: 'Beautiful work, Lakshmi ji.', created_at: ago(0, 1) },
    { id: 'pc3', post_id: 'cp2', author_id: 'c3', author_name: 'Rohan Verma', body: 'Loved reading this.', created_at: ago(1) },
  ]

  T.workshops = [
    { id: 'w1', ngo_id: 'n1', title: 'Introduction to Block Printing', description: 'A hands-on introduction to hand block printing with natural dyes, led by a master printer. All materials provided.', craft: 'Block Printing', location: 'New Delhi', starts_at: ahead(12), capacity: 20, fee: 500, image_url: null, status: 'published', created_at: ago(5) },
    { id: 'w2', ngo_id: 'n1', title: 'Clay Modelling for Beginners', description: 'Learn centring and shaping on a potter’s wheel with a traditional potter. Suitable for first-timers.', craft: 'Pottery', location: 'Hyderabad', starts_at: ahead(25), capacity: 12, fee: 0, image_url: null, status: 'published', created_at: ago(4) },
    { id: 'w3', ngo_id: 'n1', title: 'Natural Dyeing Basics', description: 'An introduction to dyeing cotton with plant-based dyes, with a take-home sample.', craft: 'Textile dyeing', location: 'Jaipur', starts_at: ahead(40), capacity: 15, fee: 300, image_url: null, status: 'published', created_at: ago(3) },
  ]
  T.exhibitions = [
    { id: 'x1', ngo_id: 'n1', title: 'Hands of India: Craft Exhibition', description: 'A multi-day exhibition showing handloom, pottery and metalwork from artisan clusters across the country.', venue: 'Community Hall', city: 'New Delhi', starts_on: ahead(30).slice(0, 10), ends_on: ahead(34).slice(0, 10), image_url: null, status: 'published', created_at: ago(5) },
  ]
  T.event_registrations = [{ id: 'er1', user_id: 'c1', workshop_id: 'w1', exhibition_id: null, attendee_name: 'Pavithra Lakshmi V', attendee_phone: '9876543210', status: 'registered', created_at: ago(1) }]
  T.collaboration_requests = [{ id: 'cr1', ngo_id: 'n1', artisan_id: 'a1', message: 'We would love to host you as a guest instructor at our pottery workshop.', status: 'pending', response: null, created_at: ago(2) }]

  T.notifications = [
    { id: 'nt1', user_id: 'c1', title: 'Order shipped', body: 'Your Bandhani dupatta is on its way.', link: '/orders/o2', is_read: false, created_at: ago(1) },
    { id: 'nt2', user_id: 'a1', title: 'New order received', body: 'You have a new order worth ₹997', link: '/studio/orders', is_read: false, created_at: ago(0, 3) },
    { id: 'nt3', user_id: 'n1', title: 'New registration', body: 'Pavithra Lakshmi V registered for Introduction to Block Printing', link: '/ngo/events', is_read: false, created_at: ago(1) },
    { id: 'nt4', user_id: 'adm1', title: 'Pending verifications', body: 'An NGO and a product are waiting for review.', link: '/admin/verifications', is_read: false, created_at: ago(1) },
  ]
  T.complaints = [{ id: 'cm1', user_id: 'c3', order_id: 'o5', subject: 'Packaging was damaged', body: 'The outer box was dented on arrival, though the diyas were fine.', status: 'open', admin_response: null, created_at: ago(1) }]
  T.artisan_verifications = ARTISANS.map((a) => ({ id: 'av-' + a.id, artisan_id: a.id, doc_type: 'Artisan card', document_path: 'sample', note: 'Sample', status: 'approved', admin_note: null, created_at: ago(190) }))
  T.ngo_verifications = [{ id: 'nv-n2', ngo_id: 'n2', doc_type: 'Registration certificate', document_path: 'sample', note: 'Sample', status: 'pending', admin_note: null, created_at: ago(9) },
    { id: 'nv-n1', ngo_id: 'n1', doc_type: 'Registration certificate', document_path: 'sample', note: 'Sample', status: 'approved', admin_note: null, created_at: ago(140) }]
  T.announcements = [
    { id: 'an1', author_id: 'adm1', title: 'Welcome to KalaSetu (demo)', body: 'This is a demo announcement. Real announcements from the KalaSetu team appear here.', audience: 'all', is_pinned: true, created_at: ago(3) },
    { id: 'an2', author_id: 'n1', title: 'Workshop season is open', body: 'Registrations are open for upcoming craft workshops. See the Events page.', audience: 'all', is_pinned: false, created_at: ago(2) },
  ]
  T.artisan_inquiries = []
  T.newsletter_subscribers = []
  T.app_settings = [{ id: 'platform', value: { shipping_fee: 99, free_shipping_above: 5000, cod_enabled: true, test_payments_enabled: true, maintenance: false } }]
  return T
}

export const STATE_NAMES = CRAFT_STATES.map((s) => s.name)
