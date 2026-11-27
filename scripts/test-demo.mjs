// Business-logic smoke test for DEMO mode (no browser, no Supabase). Run: npm run test:demo
// Covers: order splitting, stock, status transitions, cancellation, review eligibility, moderation and verification gates.
import { build } from 'esbuild'
import { mkdtempSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join, resolve } from 'path'
import { pathToFileURL } from 'url'
import assert from 'assert/strict'

const dir = mkdtempSync(join(tmpdir(), 'kalasetu-test-'))
writeFileSync(join(dir, 'stub.js'), 'export const createClient = () => { throw new Error("Supabase not used in demo tests") }')
const src = resolve('src').replace(/\\/g, '/')
const out = join(dir, 'bundle.mjs')
await build({
  stdin: { contents: `export * as api from '${src}/services/api.js'; export { db, demo } from '${src}/lib/db.js'; export { shippingFor } from '${src}/lib/format.js'`, resolveDir: process.cwd(), loader: 'js' },
  bundle: true, format: 'esm', platform: 'node', outfile: out, alias: { '@supabase/supabase-js': join(dir, 'stub.js') }, define: { 'import.meta.env': '{}' }, logLevel: 'error',
})

const mem = () => { const s = {}; return { getItem: (k) => (k in s ? s[k] : null), setItem: (k, v) => { s[k] = String(v) }, removeItem: (k) => { delete s[k] } } }
globalThis.localStorage = mem(); globalThis.sessionStorage = mem()
const { api, db, demo } = await import(pathToFileURL(out).href)
const as = (id) => localStorage.setItem('kalasetu_demo_session', JSON.stringify({ id, email: id + '@x' }))
const addr = { full_name: 'Test', phone: '9876543210', line1: '12 Test Street', line2: '', city: 'Bengaluru', state: 'Karnataka', pincode: '560001' }
let n = 0
const ok = async (name, fn) => { try { await fn(); n++; console.log('  ✔', name) } catch (e) { console.error('  ✘', name, '\n   ', e.message); process.exitCode = 1 } }
const throws = async (fn, re) => { try { await fn() } catch (e) { if (re && !re.test(e.message)) throw new Error('Wrong error: ' + e.message); return } throw new Error('Expected an error') }
const prod = (id) => demo.T('products').find((p) => p.id === id)

console.log('KalaSetu demo-mode tests')
as('c1')
let ids
await ok('places a multi-artisan cart as two separate orders with correct totals', async () => {
  const s1 = prod('p1').stock
  ids = await api.placeOrder({ items: [{ product_id: 'p1', quantity: 2 }, { product_id: 'p10', quantity: 1 }], address: addr, method: 'test' })
  assert.equal(ids.length, 2)
  const orders = ids.map((i) => demo.T('orders').find((o) => o.id === i))
  assert.deepEqual(orders.map((o) => o.total).sort((a, b) => a - b), [1598, 1897])
  assert.equal(prod('p1').stock, s1 - 2)
  assert.ok(demo.T('payments').filter((p) => ids.includes(p.order_id)).every((p) => p.status === 'paid' && p.is_test))
})
await ok('rejects quantity above stock', async () => throws(() => api.placeOrder({ items: [{ product_id: 'p16', quantity: 99 }], address: addr, method: 'cod' }), /left of/))
await ok('COD stays unpaid until delivery', async () => { const [o] = await api.placeOrder({ items: [{ product_id: 'p19', quantity: 1 }], address: addr, method: 'cod' }); assert.equal(demo.T('payments').find((p) => p.order_id === o).status, 'pending'); ids.push(o) })
await ok('rejects unsupported payment method (razorpay not pretend-paid)', async () => throws(() => api.placeOrder({ items: [{ product_id: 'p1', quantity: 1 }], address: addr, method: 'razorpay' }), /Unsupported/))
await ok('customer can cancel a pending order and stock is restored', async () => {
  const [o] = await api.placeOrder({ items: [{ product_id: 'p3', quantity: 3 }], address: addr, method: 'test' })
  const before = prod('p3').stock
  await api.setOrderStatus(o, 'cancelled', 'changed mind')
  assert.equal(prod('p3').stock, before + 3)
  assert.equal(demo.T('payments').find((p) => p.order_id === o).status, 'refunded')
})
as('a1')
await ok('artisan cannot buy their own product', async () => throws(() => api.placeOrder({ items: [{ product_id: 'p1', quantity: 1 }], address: addr, method: 'cod' }), /own products/))
await ok('artisan follows the status flow and cannot skip steps', async () => {
  const oid = ids.find((i) => demo.T('orders').find((o) => o.id === i).artisan_id === 'a1')
  await throws(() => api.setOrderStatus(oid, 'shipped'), /Cannot change/)
  for (const s of ['confirmed', 'processing', 'shipped', 'delivered']) await api.setOrderStatus(oid, s)
  assert.equal(demo.T('orders').find((o) => o.id === oid).status, 'delivered')
})
as('c1')
await ok('customer cannot cancel a shipped order', async () => {
  const oid = ids.find((i) => demo.T('orders').find((o) => o.id === i).artisan_id === 'a4')
  as('a4'); await api.setOrderStatus(oid, 'confirmed'); await api.setOrderStatus(oid, 'processing'); await api.setOrderStatus(oid, 'shipped'); as('c1')
  await throws(() => api.setOrderStatus(oid, 'cancelled'), /Cannot change/)
})
await ok('a stranger cannot change someone else’s order', async () => { as('c2'); await throws(() => api.setOrderStatus(ids[0], 'cancelled'), /Not allowed/); as('c1') })
await ok('reviews require a delivered purchase; duplicates blocked; ratings recomputed', async () => {
  assert.equal(await api.canReview('p1', 'c1'), true)
  assert.equal(await api.canReview('p2', 'c1'), false)
  await throws(() => api.addReview({ product: prod('p2'), user: { id: 'c1' }, profile: { full_name: 'T' }, rating: 5, comment: 'nope nope' }), /after it has been delivered/)
  await api.addReview({ product: prod('p1'), user: { id: 'c1' }, profile: { full_name: 'Pavithra' }, rating: 3, comment: 'Decent pot overall.' })
  assert.ok(prod('p1').rating_count >= 1)
  await throws(() => api.addReview({ product: prod('p1'), user: { id: 'c1' }, profile: {}, rating: 5, comment: 'again again' }), /already reviewed/)
})
await ok('unverified artisans cannot add products; verified ones submit for moderation', async () => {
  await db.insert('profiles', { id: 'x1', email: 'x1@x', full_name: 'New Artisan' })
  await db.insert('user_roles', { user_id: 'x1', role: 'artisan' })
  await api.saveArtisanProfile('x1', { display_name: 'New Artisan', craft: 'Weaving', location_city: 'Pune', state: 'Maharashtra', years_experience: 3, bio: 'A bio that is long enough.', story: '' })
  const v = { name: 'Woven Mat', category_id: 'cat-home-decor', description: 'A handwoven mat made from cotton.', price: 500, original_price: '', stock: 4, craft_origin: '', state: 'Maharashtra', material: '' }
  as('x1'); await throws(() => api.saveProduct({ artisanId: 'x1', values: v }), /verified/)
  await api.submitVerification('artisan', 'x1', { doc_type: 'ID', file: { type: 'application/pdf', name: 'id.pdf' }, note: '' })
  assert.equal(demo.T('artisan_profiles').find((a) => a.id === 'x1').verification_status, 'pending')
  const ver = demo.T('artisan_verifications').find((x) => x.artisan_id === 'x1')
  as('adm1'); await api.decideVerification('artisan', ver, 'approved', 'ok')
  as('x1'); const p = await api.saveProduct({ artisanId: 'x1', values: v })
  assert.equal(p.status, 'pending')
  api.invalidateCatalog(); assert.ok(!(await api.loadCatalog()).products.some((x) => x.id === p.id), 'pending product must not be public')
  as('adm1'); await api.moderateProduct(p, 'approved', ''); api.invalidateCatalog()
  assert.ok((await api.loadCatalog()).products.some((x) => x.id === p.id), 'approved product must be public')
})
await ok('editing an approved product’s name sends it back to moderation', async () => {
  as('x1'); const p = demo.T('products').find((x) => x.artisan_id === 'x1')
  const u = await api.saveProduct({ id: p.id, artisanId: 'x1', values: { ...p, name: 'Woven Floor Mat', original_price: '' } })
  assert.equal(u.status, 'pending')
})
await ok('shipping is free above ₹5,000 per artisan order', async () => { assert.equal((await import(pathToFileURL(out).href)).shippingFor(5000), 0); assert.equal((await import(pathToFileURL(out).href)).shippingFor(4999), 99) })
console.log(process.exitCode ? '\nSome tests failed.' : `\nAll ${n} tests passed.`)
