import { Link } from 'react-router-dom'
import { ArrowRight, MapPin, Heart } from 'lucide-react'
import { CraftArt } from '../../components/Art'
import { ArtisanCard, ProductCard } from '../../components/Cards'
import SearchBox from '../../components/SearchBox'
import { ProductGridSkeleton, SectionHead, ErrorState, Badge } from '../../components/ui'
import { useAsync, useCatalog, useGeo } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { useI18n } from '../../context/I18nContext'
import { db } from '../../lib/db'
import { getRecentIds, recommend } from '../../lib/recommend'
import { CRAFT_STATES } from '../../lib/crafts'
import { haversine, dateFmt } from '../../lib/format'

const Row = ({ children }) => <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">{children}</div>

export default function Home() {
  const { data, loading, error, reload } = useCatalog()
  const { user, profile } = useAuth(); const { wish } = useCart(); const { t } = useI18n()
  const [geo, askGeo] = useGeo()
  const extra = useAsync(async () => {
    const [stories, ngos, workshops, orders] = await Promise.all([
      db.list('community_posts', { eq: { kind: 'story', status: 'visible' }, order: '-created_at', limit: 3 }),
      db.list('ngo_profiles', { eq: { verification_status: 'approved' } }),
      db.list('workshops', { eq: { status: 'published' }, order: 'starts_at', limit: 3 }),
      user ? db.list('orders', { eq: { customer_id: user.id } }) : Promise.resolve([]),
    ])
    const items = orders.length ? await db.list('order_items', { in: { order_id: orders.map((o) => o.id) } }) : []
    return { stories, ngos, workshops, orderedIds: items.map((i) => i.product_id) }
  }, [user?.id])

  if (error) return <div className="container-x py-10"><ErrorState error={error} retry={reload} /></div>
  const products = data?.products || [], artisans = data?.artisans || [], cats = data?.categories || []
  const trending = [...products].sort((a, b) => b.view_count - a.view_count).slice(0, 4)
  const newest = [...products].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 4)
  const best = [...products].sort((a, b) => b.sold_count - a.sold_count).slice(0, 4)
  const recentIds = getRecentIds()
  const recent = recentIds.map((id) => products.find((p) => p.id === id)).filter(Boolean).slice(0, 4)
  const picks = recommend(products, { recentIds, wishlistIds: wish.map((w) => w.product_id), orderedIds: extra.data?.orderedIds || [], limit: 4 })

  // "Near you": distance from the browser location, otherwise products from the customer's saved state
  let near = []
  if (geo) near = [...products].filter((p) => p.artisan?.latitude).map((p) => ({ p, d: haversine(geo.lat, geo.lon, p.artisan.latitude, p.artisan.longitude) })).sort((a, b) => a.d - b.d).slice(0, 4)
  else if (profile?.state) near = products.filter((p) => p.state === profile.state).slice(0, 4).map((p) => ({ p }))

  return (
    <div className="container-x space-y-12 py-6 md:py-10">
      <div className="md:hidden"><p className="font-serif text-3xl font-semibold text-terracotta">{user ? `Namaste, ${(profile?.full_name || '').split(' ')[0]}` : 'Namaste'}</p></div>

      <section className="relative overflow-hidden rounded-3xl bg-terracotta bg-pattern-dark text-ivory">
        <div className="grid items-center gap-6 p-6 sm:p-10 md:grid-cols-[1.2fr_1fr]">
          <div><h1 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl">Timeless crafts,<br />handmade with love</h1><p className="mt-3 max-w-md text-ivory/80">{t('hero_sub')}</p>
            <Link to="/explore" className="btn-gold mt-6">{t('cta_explore')}<ArrowRight size={16} /></Link></div>
          <div className="mx-auto hidden h-56 w-44 overflow-hidden rounded-arch border-4 border-gold/70 shadow-lift md:block"><CraftArt kind="pot" seed="homehero" className="h-full w-full" /></div>
        </div>
      </section>

      <section>
        <SectionHead title={t('explore_craft')} to="/categories" />
        <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {cats.map((c) => (
            <Link key={c.id} to={`/explore?category=${c.id}`} className="group w-20 shrink-0 text-center sm:w-24">
              <div className="mx-auto grid h-20 w-20 place-items-center overflow-hidden rounded-full ring-2 ring-sand transition group-hover:ring-gold sm:h-24 sm:w-24"><CraftArt kind={c.slug} seed={c.slug} className="h-full w-full" /></div>
              <p className="mt-1.5 line-clamp-2 text-[11px] font-medium leading-tight text-ink/75">{c.name}</p>
            </Link>))}
        </div>
      </section>

      {loading ? <ProductGridSkeleton n={4} /> : (<>
        <section><SectionHead title={t('trending')} to="/explore?sort=popular" /><Row>{trending.map((p) => <ProductCard key={p.id} product={p} variant="tall" />)}</Row></section>
        {picks.length > 0 && <section><SectionHead title={t('recommended')} sub="Based on what you view, save and buy." /><Row>{picks.map((p) => <ProductCard key={p.id} product={p} />)}</Row></section>}
        <section className="rounded-3xl bg-sand/40 bg-pattern p-5 sm:p-8"><SectionHead title={t('featured_artisans')} to="/artisans" />
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">{artisans.filter((a) => a.is_featured).slice(0, 4).map((a) => <ArtisanCard key={a.id} artisan={a} compact />)}</div></section>
        <section><SectionHead title={t('new_arrivals')} to="/explore?sort=new" /><Row>{newest.map((p) => <ProductCard key={p.id} product={p} />)}</Row></section>
        <section><SectionHead title={t('best_sellers')} to="/explore?sort=popular" /><Row>{best.map((p) => <ProductCard key={p.id} product={p} />)}</Row></section>
        <section>
          <SectionHead title={t('near_you')} sub={geo ? 'Sorted by distance from your location.' : profile?.state ? `Made in ${profile.state}.` : 'Allow location to see crafts made closest to you.'} />
          {near.length ? <Row>{near.map(({ p, d }) => <div key={p.id}>{d != null && <Badge tone="green" className="mb-1.5"><MapPin size={11} />{Math.round(d)} km away</Badge>}<ProductCard product={p} /></div>)}</Row>
            : <button className="btn-outline" onClick={askGeo}><MapPin size={16} />Use my location</button>}
        </section>
      </>)}

      <section>
        <SectionHead title="Regional craft collections" to="/india" />
        <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0">
          {CRAFT_STATES.slice(0, 4).map((s) => (
            <Link key={s.slug} to={`/india/${s.slug}`} className="group relative h-44 w-56 shrink-0 overflow-hidden rounded-2xl shadow-soft sm:w-auto">
              <CraftArt kind={s.art} seed={s.slug} className="h-full w-full transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-terracotta-900/85 to-transparent" /><div className="absolute bottom-3 left-4 text-ivory"><p className="font-serif text-2xl font-semibold">{s.name}</p><p className="text-xs text-ivory/75">{s.crafts[0].name}</p></div>
            </Link>))}
        </div>
      </section>

      {recent.length > 0 && <section><SectionHead title={t('recent')} /><Row>{recent.map((p) => <ProductCard key={p.id} product={p} />)}</Row></section>}

      {(extra.data?.stories || []).length > 0 && (
        <section><SectionHead title="Cultural stories" to="/stories" />
          <div className="grid gap-4 md:grid-cols-3">{extra.data.stories.map((s) => (
            <Link key={s.id} to={`/stories/${s.id}`} className="card-solid p-5 transition hover:shadow-lift"><p className="text-xs text-ink/50">{s.author_name}</p><h3 className="mt-1 font-serif text-2xl font-semibold text-terracotta">{s.title}</h3><p className="mt-2 line-clamp-3 text-sm text-ink/65">{s.body}</p></Link>))}</div></section>)}

      {(extra.data?.ngos || []).length > 0 && (
        <section><SectionHead title="Featured NGO initiatives" to="/events" />
          <div className="grid gap-4 md:grid-cols-3">{(extra.data.workshops || []).map((w) => (
            <Link key={w.id} to="/events" className="card-solid flex gap-4 p-5 transition hover:shadow-lift"><div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl"><CraftArt kind="cloth" seed={w.id} className="h-full w-full" /></div>
              <div><p className="font-semibold text-terracotta">{w.title}</p><p className="mt-0.5 text-xs text-ink/55">{w.location} · {dateFmt(w.starts_at)}</p><p className="mt-1 text-xs font-medium text-forest">{w.fee > 0 ? `₹${w.fee}` : 'Free'}</p></div></Link>))}</div></section>)}
    </div>
  )
}
