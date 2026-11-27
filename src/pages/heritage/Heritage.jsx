import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, BookOpen, MapPin } from 'lucide-react'
import IndiaMap from '../../components/IndiaMap'
import { CraftArt, Avatar } from '../../components/Art'
import { ArtisanCard, ProductCard } from '../../components/Cards'
import { Empty, PageHeader, ProductGridSkeleton, Tabs, Skeleton } from '../../components/ui'
import { useAsync, useCatalog } from '../../hooks/useAsync'
import { db } from '../../lib/db'
import { CRAFT_STATES } from '../../lib/crafts'
import { timeAgo } from '../../lib/format'

const NOTE = 'These are short, general overviews. For detailed history, consult the GI Registry, the Development Commissioner (Handicrafts) or local craft bodies.'

export function ExploreIndia() {
  const [sel, setSel] = useState('rajasthan')
  const { data } = useCatalog()
  const counts = {}; (data?.products || []).forEach((p) => { if (p.state) counts[p.state] = (counts[p.state] || 0) + 1 })
  const st = CRAFT_STATES.find((s) => s.slug === sel)
  return (
    <div className="container-x py-6 md:py-10">
      <PageHeader title="Explore India" subtitle="Tap a marker to discover the crafts each region is known for." />
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_420px]">
        <div className="rounded-3xl bg-white/60 p-4 shadow-soft bg-pattern"><IndiaMap selected={sel} onSelect={setSel} counts={counts} /></div>
        <div className="lg:sticky lg:top-24">
          <article className="card-solid overflow-hidden">
            <div className="flex gap-4 p-4"><div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl"><CraftArt kind={st.art} seed={st.slug} className="h-full w-full" /></div>
              <div><h2 className="font-serif text-3xl font-semibold text-terracotta">{st.name}</h2><p className="text-sm text-ink/60">{st.crafts.map((c) => c.name).join(' · ')}</p><Link to={`/india/${st.slug}`} className="btn-primary btn-sm mt-3">Explore<ArrowRight size={14} /></Link></div></div>
            <ul className="divide-y divide-sand/60 border-t border-sand/60 text-sm">{st.crafts.map((c) => <li key={c.name} className="px-4 py-3"><p className="font-semibold">{c.name}</p><p className="text-ink/65">{c.about}</p></li>)}</ul>
          </article>
        </div>
      </div>
      <h2 className="mt-12 mb-4 font-serif text-3xl font-semibold text-terracotta">Discover by region</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{CRAFT_STATES.map((s) => (
        <Link key={s.slug} to={`/india/${s.slug}`} className="group relative h-32 overflow-hidden rounded-2xl shadow-soft"><CraftArt kind={s.art} seed={s.slug} className="h-full w-full transition duration-500 group-hover:scale-105" /><div className="absolute inset-0 bg-gradient-to-t from-terracotta-900/85 to-transparent" /><p className="absolute bottom-2.5 left-3.5 font-serif text-xl font-semibold text-ivory">{s.name}</p></Link>))}</div>
      <p className="mt-6 text-xs text-ink/45">{NOTE}</p>
    </div>
  )
}

export function StatePage() {
  const { slug } = useParams(); const st = CRAFT_STATES.find((s) => s.slug === slug)
  const { data, loading } = useCatalog()
  if (!st) return <div className="container-x py-16"><Empty title="Region not found" action={<Link to="/india" className="btn-primary">Back to the map</Link>} /></div>
  const products = (data?.products || []).filter((p) => p.state === st.name)
  const artisans = (data?.artisans || []).filter((a) => a.state === st.name)
  return (
    <div>
      <section className="relative overflow-hidden bg-terracotta bg-pattern-dark text-ivory"><div className="container-x grid items-center gap-8 py-12 md:grid-cols-[1fr_240px]">
        <div><Link to="/india" className="text-sm text-ivory/70 hover:text-gold">← Explore India</Link><h1 className="mt-2 font-serif text-5xl font-semibold sm:text-6xl">{st.name}</h1><p className="mt-3 flex items-center gap-2 text-ivory/80"><MapPin size={16} />Known for {st.crafts.map((c) => c.name).join(', ')}</p></div>
        <div className="hidden h-64 w-52 justify-self-end overflow-hidden rounded-arch border-4 border-gold/60 md:block"><CraftArt kind={st.art} seed={st.slug} className="h-full w-full" /></div></div></section>
      <div className="container-x space-y-14 py-10">
        <section><h2 className="h-section mb-5">Traditional crafts</h2>
          <div className="grid gap-4 md:grid-cols-3">{st.crafts.map((c) => (
            <article key={c.name} className="card-solid p-5"><BookOpen className="text-gold" size={22} /><h3 className="mt-2 font-serif text-2xl font-semibold text-terracotta">{c.name}</h3><p className="mt-1 text-sm leading-relaxed text-ink/70">{c.about}</p><Link to={`/explore?q=${encodeURIComponent(c.name.split(' ')[0])}`} className="link mt-3 inline-block text-sm">Search this craft</Link></article>))}</div>
          <p className="mt-3 text-xs text-ink/45">{NOTE}</p></section>
        <section><h2 className="h-section mb-5">Products from {st.name}</h2>{loading ? <ProductGridSkeleton n={4} /> : products.length ? <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div> : <Empty title="No products from this region yet" text="Artisans from here may join soon. Explore other regions in the meantime." action={<Link to="/explore" className="btn-primary">Browse all crafts</Link>} />}</section>
        {artisans.length > 0 && <section><h2 className="h-section mb-5">Artisans of {st.name}</h2><div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">{artisans.map((a) => <ArtisanCard key={a.id} artisan={a} compact />)}</div></section>}
      </div>
    </div>
  )
}

export function Stories() {
  const [tab, setTab] = useState('artisans')
  const res = useAsync(() => db.list('community_posts', { eq: { kind: 'story', status: 'visible' }, order: '-created_at' }), [])
  return (
    <div className="container-x py-6 md:py-10">
      <PageHeader title="Stories" subtitle="The people and traditions behind the crafts." />
      <Tabs value={tab} onChange={setTab} className="mb-6" tabs={[{ value: 'artisans', label: 'Artisan stories' }, { value: 'crafts', label: 'Craft traditions' }]} />
      {tab === 'artisans' ? (res.loading ? <Skeleton className="h-40" /> : (res.data || []).length === 0 ? <Empty icon={BookOpen} title="No stories yet" text="Verified artisans and NGOs can share their stories from the community page." action={<Link to="/community" className="btn-primary">Go to community</Link>} /> :
        <div className="grid gap-5 md:grid-cols-2">{res.data.map((p) => (
          <Link key={p.id} to={`/stories/${p.id}`} className="group flex overflow-hidden rounded-2xl border border-sand bg-white shadow-soft transition hover:shadow-lift">
            <div className="w-2/5 shrink-0 overflow-hidden">{p.image_url ? <img src={p.image_url} alt="" className="h-full w-full object-cover" /> : <CraftArt kind={p.art || 'pot'} seed={p.id} className="h-full w-full transition duration-500 group-hover:scale-105" />}</div>
            <div className="p-5"><p className="text-xs text-ink/50">{p.author_name} · {timeAgo(p.created_at)}</p><h2 className="mt-1 font-serif text-2xl font-semibold text-terracotta">{p.title}</h2><p className="mt-2 line-clamp-3 text-sm text-ink/65">{p.body}</p></div></Link>))}</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{CRAFT_STATES.flatMap((s) => s.crafts.map((c) => ({ ...c, state: s }))).map((c) => (
          <article key={c.name} className="card-solid p-5"><p className="text-xs font-semibold text-gold-700">{c.state.name}</p><h2 className="font-serif text-2xl font-semibold text-terracotta">{c.name}</h2><p className="mt-1 text-sm text-ink/70">{c.about}</p><Link to={`/india/${c.state.slug}`} className="link mt-3 inline-block text-sm">See {c.state.name}</Link></article>))}</div>)}
    </div>
  )
}

export function StoryDetail() {
  const { id } = useParams(); const res = useAsync(() => db.get('community_posts', id), [id])
  if (res.loading) return <div className="container-x py-10"><Skeleton className="h-64" /></div>
  const p = res.data
  if (!p || p.status !== 'visible') return <div className="container-x py-16"><Empty title="Story not found" action={<Link to="/stories" className="btn-primary">All stories</Link>} /></div>
  return (
    <article className="container-x max-w-3xl py-8 md:py-12">
      <Link to="/stories" className="text-sm text-ink/55 hover:text-terracotta">← All stories</Link>
      <div className="mt-4 aspect-[16/9] overflow-hidden rounded-3xl shadow-soft">{p.image_url ? <img src={p.image_url} alt="" className="h-full w-full object-cover" /> : <CraftArt kind={p.art || 'pot'} seed={p.id} className="h-full w-full" />}</div>
      <h1 className="mt-6 font-serif text-4xl font-semibold leading-tight text-terracotta sm:text-5xl">{p.title}</h1>
      <p className="mt-3 flex items-center gap-2 text-sm text-ink/60"><Avatar name={p.author_name} size={28} />{p.author_name} · {timeAgo(p.created_at)}</p>
      <div className="mt-6 space-y-4 whitespace-pre-line text-lg leading-relaxed text-ink/80">{p.body}</div>
    </article>
  )
}
