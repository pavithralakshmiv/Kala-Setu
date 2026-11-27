// Personalised recommendations and search suggestions – plain scoring, no paid AI service required.
const RECENT = 'kalasetu_recent_views'

export const getRecentIds = () => { try { return JSON.parse(localStorage.getItem(RECENT) || '[]') } catch { return [] } }
export function pushRecent(id) {
  try { const l = [id, ...getRecentIds().filter((x) => x !== id)].slice(0, 12); localStorage.setItem(RECENT, JSON.stringify(l)) } catch { /* ignore */ }
}

/** Score = category affinity + state affinity + popularity + rating. Interests come from recent views, wishlist and past orders. */
export function recommend(products, { recentIds = [], wishlistIds = [], orderedIds = [], limit = 8 } = {}) {
  const seen = new Set([...orderedIds])
  const sig = products.filter((p) => [...recentIds, ...wishlistIds, ...orderedIds].includes(p.id))
  const cats = {}, states = {}
  sig.forEach((p) => { cats[p.category_id] = (cats[p.category_id] || 0) + 1; states[p.state] = (states[p.state] || 0) + 1 })
  const maxSold = Math.max(1, ...products.map((p) => p.sold_count))
  return products
    .filter((p) => !seen.has(p.id) && p.stock > 0)
    .map((p) => ({ p, s: (cats[p.category_id] || 0) * 3 + (states[p.state] || 0) * 1.5 + (p.sold_count / maxSold) * 2 + (p.rating_avg || 0) / 5 }))
    .sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.p)
}

export function similarProducts(product, products, limit = 4) {
  return products
    .filter((p) => p.id !== product.id)
    .map((p) => ({ p, s: (p.category_id === product.category_id ? 3 : 0) + (p.state === product.state ? 2 : 0) + (p.artisan_id === product.artisan_id ? 1 : 0) }))
    .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.p)
}

export function suggestions(q, { products, categories, artisans }) {
  const s = q.trim().toLowerCase()
  if (s.length < 2) return []
  const out = []
  categories.filter((c) => c.name.toLowerCase().includes(s)).slice(0, 2).forEach((c) => out.push({ type: 'Category', label: c.name, to: `/explore?category=${c.id}` }))
  artisans.filter((a) => (a.display_name + ' ' + a.craft).toLowerCase().includes(s)).slice(0, 2).forEach((a) => out.push({ type: 'Artisan', label: a.display_name, to: `/artisans/${a.id}` }))
  products.filter((p) => (p.name + ' ' + (p.craft_origin || '')).toLowerCase().includes(s)).slice(0, 4).forEach((p) => out.push({ type: 'Product', label: p.name, to: `/product/${p.id}` }))
  return out.slice(0, 7)
}
