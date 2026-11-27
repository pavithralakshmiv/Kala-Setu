// Business actions. In LIVE mode these call Supabase (RPCs / RLS-protected tables); in DEMO mode they emulate the same
// rules in the browser. The authoritative rules always live in /supabase/*.sql – never trust the demo logic for security.
import { supabase, isLive } from '../lib/supabase'
import { db, demo } from '../lib/db'
import { uid, shippingFor } from '../lib/format'

const now = () => new Date().toISOString()

/* ------------------------------------------------------------------ auth helpers (demo) */
export function demoActor() {
  try {
    const s = JSON.parse(localStorage.getItem('kalasetu_demo_session') || 'null')
    if (!s) return null
    const roles = demo.T('user_roles').filter((r) => r.user_id === s.id).map((r) => r.role)
    const role = ['admin', 'ngo', 'artisan', 'customer'].find((r) => roles.includes(r)) || 'customer'
    return { id: s.id, role }
  } catch { return null }
}
function demoNotify(user_id, title, body, link) {
  demo.T('notifications').push({ id: uid(), user_id, title, body, link, is_read: false, created_at: now() }); demo.persist()
}
const fail = (m) => { throw new Error(m) }

/* ------------------------------------------------------------------ images & files */
export async function resizeImage(file, max = 1400, quality = 0.85) {
  if (!file.type.startsWith('image/')) return file
  const bmp = await createImageBitmap(file).catch(() => null)
  if (!bmp) return file
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((res) => c.toBlob((b) => res(b || file), 'image/jpeg', quality))
}
const blobToDataUrl = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b) })

/** Upload a validated file. Public buckets return a public URL; the private 'verification-docs' bucket returns only the path. */
export async function uploadFile(bucket, file, userId) {
  const isDoc = bucket === 'verification-docs'
  if (!isLive) {
    if (file.type === 'application/pdf') return { path: 'demo-pdf:' + file.name, url: null }
    const blob = await resizeImage(file, 700, 0.75)
    const data = await blobToDataUrl(blob)
    return { path: data, url: data }
  }
  const blob = file.type === 'application/pdf' ? file : await resizeImage(file)
  const ext = blob.type === 'application/pdf' ? 'pdf' : 'jpg'
  const path = `${userId}/${uid()}.${ext}`
  const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: blob.type, upsert: false })
  if (error) throw error
  if (isDoc) return { path, url: null }
  return { path, url: supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl }
}

export async function documentUrl(path) {
  if (!path) return null
  if (!isLive) return path.startsWith('data:') ? path : null
  const { data, error } = await supabase.storage.from('verification-docs').createSignedUrl(path, 300)
  if (error) throw error
  return data.signedUrl
}

/* ------------------------------------------------------------------ catalogue */
let catalogCache = null
let catalogInflight = null
export function invalidateCatalog() { catalogCache = null }

export function loadCatalog() {
  if (catalogCache && Date.now() - catalogCache.t < 20000) return Promise.resolve(catalogCache.data)
  if (!catalogInflight) catalogInflight = fetchCatalog().finally(() => { catalogInflight = null })
  return catalogInflight
}

async function fetchCatalog() {
  const [products, categories, artisans, images] = await Promise.all([
    db.list('products', { eq: { status: 'approved' } }),
    db.list('categories', { order: 'sort_order' }),
    db.list('artisan_profiles', { eq: { verification_status: 'approved' } }),
    db.list('product_images', { order: 'sort_order' }),
  ])
  const aMap = Object.fromEntries(artisans.map((a) => [a.id, a]))
  const cMap = Object.fromEntries(categories.map((c) => [c.id, c]))
  const iMap = {}
  images.forEach((i) => (iMap[i.product_id] ||= []).push(i.url))
  const live = products.filter((p) => p.is_active && aMap[p.artisan_id]).map((p) => ({ ...p, images: iMap[p.id] || [], artisan: aMap[p.artisan_id], category: cMap[p.category_id] }))
  const data = { products: live, categories, artisans, artisanMap: aMap, categoryMap: cMap }
  catalogCache = { t: Date.now(), data }
  return data
}

export async function trackView(id) {
  try {
    if (isLive) await supabase.rpc('track_product_view', { p_id: id })
    else { const p = demo.T('products').find((x) => x.id === id); if (p) { p.view_count++; demo.persist() } }
  } catch { /* non-critical */ }
}

/** Create or update a product (+ images). Moderation status is enforced server-side (trigger) – clients cannot self-approve. */
export async function saveProduct({ id, artisanId, values, files = [], removeImageIds = [] }) {
  if (!isLive && !id) {
    const a = await db.get('artisan_profiles', artisanId)
    if (a?.verification_status !== 'approved') throw new Error('Your artisan account must be verified before you can add products.')
  }
  const row = {
    name: values.name.trim(), category_id: values.category_id, description: values.description.trim(),
    price: Number(values.price), original_price: values.original_price === '' || values.original_price == null ? null : Number(values.original_price),
    stock: Number(values.stock), craft_origin: values.craft_origin || null, state: values.state || null, material: values.material || null,
  }
  if (row.original_price !== null && row.original_price < row.price) throw new Error('Original price must be at least the selling price')
  let product
  if (id) {
    if (!isLive) {
      const old = await db.get('products', id)
      if (old && old.status !== 'pending' && (old.name !== row.name || old.description !== row.description)) row.status = 'pending'
    }
    product = await db.update('products', id, row)
  } else {
    product = await db.insert('products', { ...row, artisan_id: artisanId, is_active: true, status: 'pending', rating_avg: 0, rating_count: 0, sold_count: 0, view_count: 0 })
  }
  for (const rid of removeImageIds) await db.remove('product_images', rid)
  const existing = await db.list('product_images', { eq: { product_id: product.id } })
  let order = existing.length
  for (const f of files) {
    const { url } = await uploadFile('product-images', f, artisanId)
    await db.insert('product_images', { product_id: product.id, url, sort_order: order++ })
  }
  invalidateCatalog()
  return product
}

export async function saveArtisanProfile(userId, values, avatarFile) {
  const patch = { ...values, years_experience: Number(values.years_experience) }
  if (avatarFile) patch.avatar_url = (await uploadFile('avatars', avatarFile, userId)).url
  const existing = await db.get('artisan_profiles', userId)
  invalidateCatalog()
  if (existing) return db.update('artisan_profiles', userId, patch)
  return db.insert('artisan_profiles', { id: userId, ...patch, verification_status: 'unsubmitted', is_featured: false, follower_count: 0, rating_avg: 0, rating_count: 0 })
}

export async function saveNgoProfile(userId, values, logoFile) {
  const patch = { ...values }
  if (logoFile) patch.logo_url = (await uploadFile('avatars', logoFile, userId)).url
  const existing = await db.get('ngo_profiles', userId)
  if (existing) return db.update('ngo_profiles', userId, patch)
  return db.insert('ngo_profiles', { id: userId, ...patch, verification_status: 'unsubmitted' })
}

/* ------------------------------------------------------------------ orders */
export async function placeOrder({ items, address, method }) {
  if (isLive) {
    const { data, error } = await supabase.rpc('place_order', { p_items: items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })), p_address: address, p_payment_method: method })
    if (error) throw new Error(error.message)
    invalidateCatalog()
    return data
  }
  const me = demoActor() || fail('Please sign in to place an order')
  if (!['cod', 'test'].includes(method)) fail('Unsupported payment method')
  if (!items.length) fail('Your cart is empty')
  const prods = demo.T('products')
  const byArtisan = {}
  for (const it of items) {
    const p = prods.find((x) => x.id === it.product_id) || fail('A product in your cart no longer exists')
    if (p.artisan_id === me.id) fail('You cannot buy your own products')
    if (p.status !== 'approved' || !p.is_active) fail(`${p.name} is no longer available`)
    if (p.stock < it.quantity) fail(`Only ${p.stock} left of ${p.name}`)
    ;(byArtisan[p.artisan_id] ||= []).push({ p, qty: it.quantity })
  }
  const ids = []
  for (const [aid, lines] of Object.entries(byArtisan)) {
    const sub = lines.reduce((s, l) => s + l.p.price * l.qty, 0), ship = shippingFor(sub), oid = uid()
    demo.T('orders').push({ id: oid, customer_id: me.id, artisan_id: aid, status: 'pending', subtotal: sub, shipping_fee: ship, total: sub + ship, shipping_address: address, payment_method: method, cancel_reason: null, created_at: now(), updated_at: now() })
    lines.forEach(({ p, qty }) => {
      demo.T('order_items').push({ id: uid(), order_id: oid, product_id: p.id, product_name: p.name, unit_price: p.price, quantity: qty })
      p.stock -= qty; p.sold_count += qty
    })
    demo.T('payments').push({ id: uid(), order_id: oid, provider: method, status: method === 'test' ? 'paid' : 'pending', amount: sub + ship, is_test: method === 'test', created_at: now() })
    demo.T('order_events').push({ id: uid(), order_id: oid, status: 'pending', note: 'Order placed', created_at: now() })
    demoNotify(aid, 'New order received', `You have a new order worth ₹${sub + ship}`, '/studio/orders')
    demoNotify(me.id, 'Order placed', 'Your order was sent to the artisan for confirmation.', '/orders/' + oid)
    ids.push(oid)
  }
  const cart = demo.T('carts').find((c) => c.user_id === me.id)
  if (cart) demo.loadStore().tables.cart_items = demo.T('cart_items').filter((i) => i.cart_id !== cart.id)
  demo.persist(); invalidateCatalog()
  return ids
}

export async function setOrderStatus(orderId, status, note = null) {
  if (isLive) {
    const { error } = await supabase.rpc('set_order_status', { p_order_id: orderId, p_status: status, p_note: note })
    if (error) throw new Error(error.message)
    return
  }
  const me = demoActor() || fail('Please sign in')
  const o = demo.T('orders').find((x) => x.id === orderId) || fail('Order not found')
  let ok = false
  if (me.role === 'admin') ok = !['delivered', 'cancelled'].includes(o.status)
  else if (me.id === o.artisan_id) ok = (o.status === 'pending' && ['confirmed', 'cancelled'].includes(status)) || (o.status === 'confirmed' && ['processing', 'cancelled'].includes(status)) || (o.status === 'processing' && status === 'shipped') || (o.status === 'shipped' && status === 'delivered')
  else if (me.id === o.customer_id) ok = status === 'cancelled' && ['pending', 'confirmed'].includes(o.status)
  else fail('Not allowed')
  if (!ok) fail(`Cannot change order from ${o.status} to ${status}`)
  o.status = status; o.updated_at = now()
  if (status === 'cancelled') {
    o.cancel_reason = note
    demo.T('order_items').filter((i) => i.order_id === o.id).forEach((i) => { const p = demo.T('products').find((x) => x.id === i.product_id); if (p) { p.stock += i.quantity; p.sold_count = Math.max(0, p.sold_count - i.quantity) } })
    demo.T('payments').filter((p) => p.order_id === o.id && p.status === 'paid').forEach((p) => (p.status = 'refunded'))
  }
  if (status === 'delivered') demo.T('payments').filter((p) => p.order_id === o.id && p.provider === 'cod' && p.status === 'pending').forEach((p) => (p.status = 'paid'))
  demo.T('order_events').push({ id: uid(), order_id: o.id, status, note, created_at: now() })
  demoNotify(o.customer_id, `Order ${status}`, `Your order is now ${status}.`, '/orders/' + o.id)
  if (me.id === o.customer_id) demoNotify(o.artisan_id, 'Order cancelled by customer', note || 'The customer cancelled the order.', '/studio/orders')
  demo.persist(); invalidateCatalog()
}

/* ------------------------------------------------------------------ reviews */
export async function canReview(productId, userId) {
  const orders = await db.list('orders', { eq: { customer_id: userId, status: 'delivered' } })
  if (!orders.length) return false
  const items = await db.list('order_items', { in: { order_id: orders.map((o) => o.id) } })
  return items.some((i) => i.product_id === productId)
}

function demoRecomputeRatings(productId, artisanId) {
  const vis = (f) => demo.T('reviews').filter((r) => f(r) && r.status === 'visible')
  const avg = (rs) => (rs.length ? Math.round((rs.reduce((s, r) => s + r.rating, 0) / rs.length) * 100) / 100 : 0)
  const p = demo.T('products').find((x) => x.id === productId)
  if (p) { const rs = vis((r) => r.product_id === productId); p.rating_avg = avg(rs); p.rating_count = rs.length }
  const a = demo.T('artisan_profiles').find((x) => x.id === artisanId)
  if (a) { const rs = vis((r) => r.artisan_id === artisanId); a.rating_avg = avg(rs); a.rating_count = rs.length }
  demo.persist(); invalidateCatalog()
}

export async function addReview({ product, user, profile, rating, comment }) {
  if (!(await canReview(product.id, user.id))) throw new Error('You can review a product after it has been delivered to you.')
  const row = { product_id: product.id, artisan_id: product.artisan_id, customer_id: user.id, rating: Number(rating), comment: comment.trim() }
  if (!isLive) {
    if (demo.T('reviews').some((r) => r.product_id === product.id && r.customer_id === user.id)) throw new Error('You have already reviewed this product.')
    await db.insert('reviews', { ...row, reviewer_name: profile?.full_name || 'Customer', artisan_reply: null, status: 'visible' })
    demoRecomputeRatings(product.id, product.artisan_id)
    return
  }
  await db.insert('reviews', row)
  invalidateCatalog()
}

export async function replyToReview(reviewId, reply) {
  if (isLive) { const { error } = await supabase.rpc('reply_to_review', { p_review_id: reviewId, p_reply: reply }); if (error) throw new Error(error.message); return }
  await db.update('reviews', reviewId, { artisan_reply: reply })
}

export async function setReviewStatus(review, status) {
  await db.update('reviews', review.id, { status })
  if (!isLive) demoRecomputeRatings(review.product_id, review.artisan_id)
}

/* ------------------------------------------------------------------ social */
export async function toggleFollow(artisanId, userId, following) {
  if (following) await db.removeWhere('artisan_followers', { artisan_id: artisanId, follower_id: userId })
  else await db.insert('artisan_followers', { artisan_id: artisanId, follower_id: userId })
  if (!isLive) {
    const a = demo.T('artisan_profiles').find((x) => x.id === artisanId)
    if (a) { a.follower_count = Math.max(0, a.follower_count + (following ? -1 : 1)); demo.persist() }
  }
  invalidateCatalog()
}

export async function toggleLike(postId, userId, liked) {
  if (liked) await db.removeWhere('post_likes', { post_id: postId, user_id: userId })
  else await db.insert('post_likes', { post_id: postId, user_id: userId })
  if (!isLive) { const p = demo.T('community_posts').find((x) => x.id === postId); if (p) { p.like_count = Math.max(0, p.like_count + (liked ? -1 : 1)); demo.persist() } }
}

export async function addComment(postId, user, profile, body) {
  const row = { post_id: postId, author_id: user.id, body: body.trim() }
  if (!isLive) {
    await db.insert('post_comments', { ...row, author_name: profile?.full_name || 'Member' })
    const p = demo.T('community_posts').find((x) => x.id === postId); if (p) { p.comment_count++; demo.persist() }
    return
  }
  await db.insert('post_comments', row)
}

export async function createPost({ user, profile, role, kind = 'post', title, body, file }) {
  let image_url = null
  if (file) image_url = (await uploadFile('post-images', file, user.id)).url
  const row = { author_id: user.id, kind, title: title || null, body: body.trim(), image_url }
  if (!isLive) {
    return db.insert('community_posts', { ...row, author_name: profile?.full_name || 'Member', author_role: role, kind: kind === 'story' && !['artisan', 'ngo', 'admin'].includes(role) ? 'post' : kind, like_count: 0, comment_count: 0, status: 'visible' })
  }
  return db.insert('community_posts', row)
}

/* ------------------------------------------------------------------ verification & moderation */
export async function submitVerification(kind, ownerId, { doc_type, file, note }) {
  const { path } = await uploadFile('verification-docs', file, ownerId)
  const table = kind === 'artisan' ? 'artisan_verifications' : 'ngo_verifications'
  const key = kind === 'artisan' ? 'artisan_id' : 'ngo_id'
  await db.insert(table, { [key]: ownerId, doc_type, document_path: path, note: note || null, status: 'pending' })
  if (!isLive) {
    const prof = demo.T(kind === 'artisan' ? 'artisan_profiles' : 'ngo_profiles').find((p) => p.id === ownerId)
    if (prof && prof.verification_status !== 'approved') { prof.verification_status = 'pending'; demo.persist() }
    demo.T('user_roles').filter((r) => r.role === 'admin').forEach((r) => demoNotify(r.user_id, 'New verification request', `A ${kind} submitted documents for review.`, '/admin/verifications'))
  }
}

export async function decideVerification(kind, row, status, note) {
  const table = kind === 'artisan' ? 'artisan_verifications' : 'ngo_verifications'
  await db.update(table, row.id, { status, admin_note: note || null })
  if (!isLive) {
    const ownerId = kind === 'artisan' ? row.artisan_id : row.ngo_id
    const prof = demo.T(kind === 'artisan' ? 'artisan_profiles' : 'ngo_profiles').find((p) => p.id === ownerId)
    if (prof) prof.verification_status = status
    demoNotify(ownerId, status === 'approved' ? 'You are verified!' : 'Verification needs attention', note || (status === 'approved' ? 'Your account is now verified.' : 'Please resubmit your documents.'), kind === 'artisan' ? '/studio/verification' : '/ngo/verification')
    demo.persist(); invalidateCatalog()
  }
}

export async function moderateProduct(product, status, note) {
  await db.update('products', product.id, { status, moderation_note: note || null })
  if (!isLive) demoNotify(product.artisan_id, `Product ${status}: ${product.name}`, note || (status === 'approved' ? 'It is now live.' : 'Please update and resubmit.'), '/studio/products')
  invalidateCatalog()
}

/* ------------------------------------------------------------------ NGO / events */
export async function registerForEvent({ type, event, user, name, phone }) {
  const key = type === 'workshop' ? 'workshop_id' : 'exhibition_id'
  const row = { user_id: user.id, [key]: event.id, attendee_name: name, attendee_phone: phone || null, status: 'registered' }
  if (!isLive) {
    const regs = demo.T('event_registrations')
    if (regs.some((r) => r.user_id === user.id && r[key] === event.id && r.status === 'registered')) throw new Error('You are already registered.')
    if (type === 'workshop' && event.capacity && regs.filter((r) => r.workshop_id === event.id && r.status === 'registered').length >= event.capacity) throw new Error('This workshop is full')
    demoNotify(event.ngo_id, 'New registration', `${name} registered for ${event.title}`, '/ngo/events')
  }
  try { return await db.insert('event_registrations', row) } catch (e) {
    if (/duplicate|unique/i.test(e.message)) throw new Error('You are already registered.')
    throw e
  }
}

export async function createCollab(ngoId, artisanId, message) {
  const r = await db.insert('collaboration_requests', { ngo_id: ngoId, artisan_id: artisanId, message: message.trim(), status: 'pending', response: null })
  if (!isLive) demoNotify(artisanId, 'New collaboration request', 'An NGO would like to collaborate with you.', '/studio')
  return r
}
export async function respondCollab(row, status, response) {
  await db.update('collaboration_requests', row.id, { status, response: response || null })
  if (!isLive) demoNotify(row.ngo_id, `Collaboration ${status}`, 'An artisan responded to your request.', '/ngo/collaborations')
}

/* ------------------------------------------------------------------ misc */
export async function fileComplaint({ user, subject, body, order_id }) {
  return db.insert('complaints', { user_id: user.id, order_id: order_id || null, subject, body, status: 'open', admin_response: null })
}
export async function markNotificationsRead(list) {
  await Promise.all(list.filter((n) => !n.is_read).map((n) => db.update('notifications', n.id, { is_read: true })))
}
export async function getSettings() {
  const s = await db.get('app_settings', 'platform').catch(() => null)
  return s?.value || { shipping_fee: 99, free_shipping_above: 5000, cod_enabled: true, test_payments_enabled: true, maintenance: false }
}
export async function saveSettings(value) { return db.upsertById('app_settings', { id: 'platform', value }) }

export async function askCraftAssistant(question, fallback) {
  const url = import.meta.env.VITE_AI_ENDPOINT
  if (!url) return fallback(question)
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || ''}` }, body: JSON.stringify({ question }) })
    const j = await r.json()
    return j.answer || fallback(question)
  } catch { return fallback(question) }
}

/** Customer -> artisan inquiry (artisan sees it on their dashboard; a database trigger notifies them in live mode). */
export async function sendInquiry(artisanId, userId, message) {
  const text = message.trim()
  if (text.length < 10 || text.length > 1000) throw new Error('Message must be 10 to 1000 characters')
  if (!isLive) {
    const sender = demo.T('profiles').find((p) => p.id === userId)
    await db.insert('artisan_inquiries', { artisan_id: artisanId, sender_id: userId, sender_name: sender?.full_name || 'Customer', message: text })
    demoNotify(artisanId, 'New customer inquiry', text.slice(0, 80), '/studio')
    return
  }
  await db.insert('artisan_inquiries', { artisan_id: artisanId, sender_id: userId, message: text })
}

export async function subscribeNewsletter(email) {
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Enter a valid email address')
  try { await db.insert('newsletter_subscribers', { email: email.trim().toLowerCase() }) } catch (e) { if (!/duplicate|unique/i.test(e.message)) throw e }
}
