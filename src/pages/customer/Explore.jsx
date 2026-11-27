import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, X, Search } from 'lucide-react'
import { ProductCard } from '../../components/Cards'
import { CraftArt } from '../../components/Art'
import { Empty, ErrorState, Modal, PageHeader, ProductGridSkeleton } from '../../components/ui'
import { useCatalog } from '../../hooks/useAsync'
import { INDIAN_STATES } from '../../lib/format'

const SORTS = [['relevance', 'Relevance'], ['popular', 'Most popular'], ['new', 'Newest'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low'], ['rating', 'Top rated']]

export default function Explore() {
  const { data, loading, error, reload } = useCatalog()
  const [sp, setSp] = useSearchParams()
  const [open, setOpen] = useState(false)
  const q = sp.get('q') || '', category = sp.get('category') || '', state = sp.get('state') || '', sort = sp.get('sort') || 'relevance'
  const min = sp.get('min') || '', max = sp.get('max') || '', stock = sp.get('stock') === '1'
  const set = (k, v) => { const n = new URLSearchParams(sp); if (v === '' || v == null || v === false) n.delete(k); else n.set(k, v === true ? '1' : v); setSp(n, { replace: true }) }

  const list = useMemo(() => {
    if (!data) return []
    let r = data.products.filter((p) => {
      if (category && p.category_id !== category) return false
      if (state && p.state !== state && p.artisan?.state !== state) return false
      if (min && p.price < Number(min)) return false
      if (max && p.price > Number(max)) return false
      if (stock && p.stock <= 0) return false
      if (q) { const hay = `${p.name} ${p.description} ${p.craft_origin} ${p.material} ${p.artisan?.display_name} ${p.artisan?.craft} ${p.category?.name}`.toLowerCase(); if (!q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false }
      return true
    })
    const by = { popular: (a, b) => b.sold_count - a.sold_count, new: (a, b) => new Date(b.created_at) - new Date(a.created_at), price_asc: (a, b) => a.price - b.price, price_desc: (a, b) => b.price - a.price, rating: (a, b) => b.rating_avg - a.rating_avg }[sort]
    return by ? [...r].sort(by) : r
  }, [data, q, category, state, min, max, stock, sort])

  const activeCount = [category, state, min, max, stock].filter(Boolean).length
  const catName = data?.categoryMap?.[category]?.name

  const Filters = (
    <div className="space-y-6">
      <div><h3 className="label !mb-2">Category</h3><div className="flex flex-wrap gap-2"><button className={`chip ${!category ? 'chip-active' : ''}`} onClick={() => set('category', '')}>All</button>{data?.categories.map((c) => <button key={c.id} className={`chip ${category === c.id ? 'chip-active' : ''}`} onClick={() => set('category', c.id)}>{c.name}</button>)}</div></div>
      <div><h3 className="label !mb-2">Price (₹)</h3><div className="flex items-center gap-2"><input type="number" min="0" inputMode="numeric" placeholder="Min" aria-label="Minimum price" className="input" value={min} onChange={(e) => set('min', e.target.value)} /><span>–</span><input type="number" min="0" inputMode="numeric" placeholder="Max" aria-label="Maximum price" className="input" value={max} onChange={(e) => set('max', e.target.value)} /></div></div>
      <div><label htmlFor="st" className="label">Location (state)</label><select id="st" className="input" value={state} onChange={(e) => set('state', e.target.value)}><option value="">All of India</option>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select></div>
      <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={stock} onChange={(e) => set('stock', e.target.checked)} className="h-4 w-4 accent-terracotta" />In stock only</label>
      {activeCount > 0 && <button className="btn-ghost btn-sm" onClick={() => setSp(q ? { q } : {}, { replace: true })}><X size={14} />Clear filters</button>}
    </div>
  )

  return (
    <div className="container-x py-6 md:py-10">
      <PageHeader title={q ? `Results for “${q}”` : catName || 'Explore handicrafts'} subtitle={loading ? ' ' : `${list.length} handmade ${list.length === 1 ? 'piece' : 'pieces'}`} />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <button className="btn-outline btn-sm lg:hidden" onClick={() => setOpen(true)}><SlidersHorizontal size={15} />Filters{activeCount > 0 && ` (${activeCount})`}</button>
        <label className="ml-auto flex items-center gap-2 text-sm text-ink/70"><span className="hidden sm:inline">Sort by</span>
          <select value={sort} onChange={(e) => set('sort', e.target.value)} className="input !w-auto !py-2" aria-label="Sort products">{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      </div>
      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="card-solid sticky top-24 hidden h-fit p-5 lg:block" aria-label="Filters"><h2 className="mb-4 font-serif text-2xl font-semibold text-terracotta">Filters</h2>{Filters}</aside>
        <div>
          {error ? <ErrorState error={error} retry={reload} /> : loading ? <ProductGridSkeleton /> : list.length === 0 ? (
            <Empty icon={Search} title="No crafts match your search" text="Try removing a filter or searching for a different craft, like pottery or silk." action={<button className="btn-primary" onClick={() => setSp({}, { replace: true })}>Clear search</button>} />
          ) : <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div>}
        </div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Search filters">{Filters}<button className="btn-primary mt-6 w-full" onClick={() => setOpen(false)}>Show {list.length} results</button></Modal>
    </div>
  )
}

export function Categories() {
  const { data, loading } = useCatalog()
  const count = (id) => data?.products.filter((p) => p.category_id === id).length || 0
  return (
    <div className="container-x py-6 md:py-10">
      <PageHeader title="Product categories" subtitle="Twelve families of Indian handicraft." />
      {loading ? <ProductGridSkeleton n={6} /> : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {data.categories.map((c) => (
            <Link key={c.id} to={`/explore?category=${c.id}`} className="group relative aspect-[4/5] overflow-hidden rounded-2xl shadow-soft">
              <CraftArt kind={c.slug} seed={c.slug} className="h-full w-full transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-terracotta-900/90 to-transparent p-4 pt-12 text-ivory"><p className="font-serif text-xl font-semibold leading-tight">{c.name}</p><p className="text-xs text-ivory/70">{count(c.id)} products</p></div>
            </Link>))}
        </div>)}
    </div>
  )
}
