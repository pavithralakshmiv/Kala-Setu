// Data access layer with two interchangeable back-ends:
//   LIVE : Supabase (Postgres + RLS). Used when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are set.
//   DEMO : browser-only sample data in localStorage so the app can be explored with zero setup.
// Pages never talk to Supabase directly; they use `db` (generic CRUD) and `services/api.js` (business actions).
import { supabase, isLive } from './supabase'
import { buildDemoTables, DEMO_VERSION } from './demoData'
import { uid } from './format'

const KEY = 'kalasetu_demo_db'
const CACHE_KEY = 'kalasetu_offline_cache'
let store = null

function loadStore() {
  if (store) return store
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (s && s.version === DEMO_VERSION) { store = s; return store }
  } catch { /* fall through and reseed */ }
  store = { version: DEMO_VERSION, tables: buildDemoTables() }
  persist()
  return store
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(store)) } catch { /* storage full */ }
}
export function resetDemo() { localStorage.removeItem(KEY); store = null; localStorage.removeItem('kalasetu_demo_session'); loadStore() }
const T = (name) => (loadStore().tables[name] ||= [])

const OFFLINE_TABLES = ['products', 'categories', 'artisan_profiles', 'product_images', 'workshops', 'exhibitions', 'community_posts', 'announcements']
function readCache() { try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') } catch { return {} } }
function writeCache(k, rows) { try { const c = readCache(); c[k] = rows; localStorage.setItem(CACHE_KEY, JSON.stringify(c)) } catch { /* ignore */ } }

const clean = (q) => String(q).replace(/[,()%*\\]/g, ' ').trim()

function demoList(table, o = {}) {
  let rows = [...T(table)]
  if (o.eq) for (const [k, v] of Object.entries(o.eq)) rows = rows.filter((r) => r[k] === v)
  if (o.in) for (const [k, v] of Object.entries(o.in)) rows = rows.filter((r) => v.includes(r[k]))
  if (o.search?.q) {
    const q = clean(o.search.q).toLowerCase()
    rows = rows.filter((r) => o.search.cols.some((c) => String(r[c] ?? '').toLowerCase().includes(q)))
  }
  if (o.order) {
    const desc = o.order.startsWith('-'), col = o.order.replace('-', '')
    rows.sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (desc ? -1 : 1))
  }
  if (o.limit) rows = rows.slice(0, o.limit)
  return rows.map((r) => ({ ...r }))
}

export const db = {
  async list(table, o = {}) {
    if (!isLive) return demoList(table, o)
    const ck = table + JSON.stringify(o)
    try {
      let q = supabase.from(table).select('*')
      if (o.eq) for (const [k, v] of Object.entries(o.eq)) q = q.eq(k, v)
      if (o.in) for (const [k, v] of Object.entries(o.in)) q = q.in(k, v.length ? v : ['00000000-0000-0000-0000-000000000000'])
      if (o.search?.q) { const s = clean(o.search.q); q = q.or(o.search.cols.map((c) => `${c}.ilike.%${s}%`).join(',')) }
      if (o.order) q = q.order(o.order.replace('-', ''), { ascending: !o.order.startsWith('-') })
      if (o.limit) q = q.limit(o.limit)
      const { data, error } = await q
      if (error) throw error
      if (OFFLINE_TABLES.includes(table)) writeCache(ck, data)
      return data
    } catch (e) {
      const cached = readCache()[ck]
      if (cached && OFFLINE_TABLES.includes(table) && !navigator.onLine) return cached // offline: serve previously viewed public content
      throw e
    }
  },
  async get(table, id) {
    if (!isLive) return T(table).find((r) => r.id === id) ? { ...T(table).find((r) => r.id === id) } : null
    const { data, error } = await supabase.from(table).select('*').eq('id', id).maybeSingle()
    if (error) throw error
    return data
  },
  async insert(table, row) {
    if (!isLive) {
      const r = { id: uid(), created_at: new Date().toISOString(), ...row }
      T(table).push(r); persist(); return { ...r }
    }
    const { data, error } = await supabase.from(table).insert(row).select().single()
    if (error) throw error
    return data
  },
  async update(table, id, patch) {
    if (!isLive) {
      const i = T(table).findIndex((r) => r.id === id)
      if (i < 0) throw new Error('Record not found')
      T(table)[i] = { ...T(table)[i], ...patch }; persist(); return { ...T(table)[i] }
    }
    const { data, error } = await supabase.from(table).update(patch).eq('id', id).select().single()
    if (error) throw error
    return data
  },
  async remove(table, id) {
    if (!isLive) { loadStore().tables[table] = T(table).filter((r) => r.id !== id); persist(); return }
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) throw error
  },
  async removeWhere(table, eq) {
    if (!isLive) { loadStore().tables[table] = T(table).filter((r) => !Object.entries(eq).every(([k, v]) => r[k] === v)); persist(); return }
    let q = supabase.from(table).delete()
    for (const [k, v] of Object.entries(eq)) q = q.eq(k, v)
    const { error } = await q
    if (error) throw error
  },
  async upsertById(table, row) {
    const ex = await this.get(table, row.id)
    return ex ? this.update(table, row.id, row) : this.insert(table, row)
  },
}

// Demo-only helpers used by services to emulate server-side triggers / RPCs.
export const demo = { T, persist, loadStore }
