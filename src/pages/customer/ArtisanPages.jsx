import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MapPin, Award, Users, Package, MessageCircle, Search, Navigation } from 'lucide-react'
import { Avatar, CraftArt } from '../../components/Art'
import { ArtisanCard, ProductCard } from '../../components/Cards'
import { Badge, Empty, ErrorState, Field, Modal, PageHeader, ProductGridSkeleton, Skeleton, Stars, Tabs, VerifiedBadge } from '../../components/ui'
import { useAsync, useCatalog, useGeo } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { useUI } from '../../context/UIContext'
import { db } from '../../lib/db'
import { toggleFollow, sendInquiry } from '../../services/api'
import { INDIAN_STATES, haversine, timeAgo } from '../../lib/format'

export function ArtisanProfile() {
  const { id } = useParams(); const nav = useNavigate()
  const { data, loading, error, reload } = useCatalog()
  const { user, role } = useAuth(); const { toast } = useUI()
  const [tab, setTab] = useState('products'); const [inq, setInq] = useState(false); const [msg, setMsg] = useState('')
  const follow = useAsync(async () => (user ? (await db.list('artisan_followers', { eq: { artisan_id: id, follower_id: user.id } })).length > 0 : false), [id, user?.id])
  const reviews = useAsync(() => db.list('reviews', { eq: { artisan_id: id, status: 'visible' }, order: '-created_at', limit: 20 }), [id])

  if (error) return <div className="container-x py-10"><ErrorState error={error} retry={reload} /></div>
  if (loading) return <div className="container-x py-10"><Skeleton className="h-64" /></div>
  const a = data.artisanMap[id]
  if (!a) return <div className="container-x py-16"><Empty title="Artisan not found" text="This storefront may not be published yet." action={<Link to="/artisans" className="btn-primary">See all artisans</Link>} /></div>
  const products = data.products.filter((p) => p.artisan_id === id)
  const following = !!follow.data

  const onFollow = async () => {
    if (!user) return nav('/login', { state: { from: `/artisans/${id}` } })
    try { await toggleFollow(id, user.id, following); follow.setData(!following); reload() } catch (e) { toast.error(e) }
  }
  const onInquiry = async () => {
    if (!user) return nav('/login', { state: { from: `/artisans/${id}` } })
    if (msg.trim().length < 10) return toast.error('Please write at least 10 characters')
    try { await sendInquiry(a.id, user.id, msg); toast.success('Your message was sent to the artisan'); setInq(false); setMsg('') } catch (e) { toast.error(e) }
  }
  const bbox = a.latitude ? `${a.longitude - 0.06},${a.latitude - 0.04},${a.longitude + 0.06},${a.latitude + 0.04}` : null

  return (
    <div>
      <div className="relative h-44 overflow-hidden bg-terracotta bg-pattern-dark sm:h-56"><div className="absolute inset-0 opacity-40"><CraftArt kind={products[0]?.category?.slug || 'pot'} seed={'cover' + id} className="h-full w-full" /></div><div className="absolute inset-0 bg-gradient-to-t from-terracotta-900/70 to-transparent" /></div>
      <div className="container-x">
        <div className="-mt-20 flex flex-col gap-5 sm:-mt-24 sm:flex-row sm:items-end">
          <div className="overflow-hidden rounded-arch border-4 border-ivory bg-sand shadow-lift"><Avatar name={a.display_name} url={a.avatar_url} size={150} arch className="!rounded-none" /></div>
          <div className="flex-1 pb-2">
            <div className="flex flex-wrap items-center gap-2"><h1 className="font-serif text-4xl font-semibold text-terracotta sm:text-5xl">{a.display_name}</h1><VerifiedBadge status={a.verification_status} /></div>
            <p className="mt-1 text-ink/70">{a.craft}</p><p className="mt-0.5 flex items-center gap-1 text-sm text-ink/55"><MapPin size={14} />{a.location_city}, {a.state}</p>
          </div>
          <div className="flex gap-2 pb-2">
            {role !== 'artisan' && role !== 'ngo' && role !== 'admin' && <button className={following ? 'btn-outline' : 'btn-primary'} onClick={onFollow}>{following ? 'Following' : 'Follow'}</button>}
            <button className="btn-outline" onClick={() => setInq(true)}><MessageCircle size={16} />Inquiry</button>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[[Users, a.follower_count, 'Followers'], [Package, products.length, 'Products'], [Award, `${a.years_experience} yrs`, 'Experience'], [null, a.rating_count ? a.rating_avg.toFixed(1) : 'New', `Rating${a.rating_count ? ` (${a.rating_count})` : ''}`]].map(([Icon, v, l]) => (
            <div key={l} className="card-solid p-4 text-center"><dd className="font-serif text-3xl font-semibold text-terracotta tabular">{v}</dd><dt className="text-xs text-ink/55">{l}</dt></div>))}
        </dl>

        <Tabs className="mt-8" value={tab} onChange={setTab} tabs={[{ value: 'products', label: 'Collection' }, { value: 'about', label: 'About & story' }, { value: 'reviews', label: 'Reviews' }, { value: 'location', label: 'Location' }]} />
        <div className="py-6">
          {tab === 'products' && (products.length ? <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div> : <Empty title="No products yet" text="This artisan has not published products yet." />)}
          {tab === 'about' && <div className="max-w-3xl space-y-6"><div><h2 className="font-serif text-3xl font-semibold text-terracotta">About {a.display_name.split(' ')[0]}</h2><p className="mt-2 leading-relaxed text-ink/75">{a.bio}</p></div>{a.story && <div><h3 className="font-serif text-2xl font-semibold text-terracotta">The craft story</h3><p className="mt-2 leading-relaxed text-ink/75">{a.story}</p></div>}</div>}
          {tab === 'reviews' && <div className="max-w-3xl space-y-4">{reviews.loading ? <Skeleton className="h-24" /> : (reviews.data || []).length === 0 ? <Empty title="No reviews yet" /> : reviews.data.map((r) => <article key={r.id} className="card-solid p-5"><div className="flex items-center justify-between"><span className="font-semibold">{r.reviewer_name}</span><Stars value={r.rating} /></div><p className="mt-2 text-sm text-ink/75">{r.comment}</p><p className="mt-1 text-xs text-ink/45">{timeAgo(r.created_at)}</p></article>)}</div>}
          {tab === 'location' && (bbox ? <div><iframe title={`Map of ${a.location_city}`} loading="lazy" className="h-80 w-full rounded-2xl border border-sand" src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${a.latitude},${a.longitude}`} /><p className="mt-2 text-xs text-ink/50">Approximate location © OpenStreetMap contributors. <a className="link" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${a.latitude}&mlon=${a.longitude}#map=11/${a.latitude}/${a.longitude}`}>Open larger map</a></p></div> : <Empty title="Location not shared" text={`${a.location_city}, ${a.state}`} />)}
        </div>
      </div>
      <Modal open={inq} onClose={() => setInq(false)} title={`Message ${a.display_name}`}>
        <p className="mb-3 text-sm text-ink/60">Ask about custom orders, materials or availability. The artisan will see your message in their dashboard.</p>
        <textarea className="input min-h-[120px]" maxLength={1000} value={msg} onChange={(e) => setMsg(e.target.value)} aria-label="Your message" placeholder="Hello, I would like to know…" />
        <div className="mt-4 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setInq(false)}>Cancel</button><button className="btn-primary" onClick={onInquiry}>Send message</button></div>
      </Modal>
    </div>
  )
}

export function ArtisansDirectory() {
  const { data, loading, error, reload } = useCatalog()
  const [q, setQ] = useState(''); const [state, setState] = useState(''); const [sort, setSort] = useState('featured')
  const [geo, askGeo] = useGeo()
  let list = (data?.artisans || []).filter((a) => (!state || a.state === state) && (!q || `${a.display_name} ${a.craft} ${a.location_city}`.toLowerCase().includes(q.toLowerCase())))
  if (sort === 'near' && geo) list = [...list].map((a) => ({ ...a, d: a.latitude ? haversine(geo.lat, geo.lon, a.latitude, a.longitude) : 1e9 })).sort((x, y) => x.d - y.d)
  else if (sort === 'followers') list = [...list].sort((a, b) => b.follower_count - a.follower_count)
  else if (sort === 'rating') list = [...list].sort((a, b) => b.rating_avg - a.rating_avg)
  return (
    <div className="container-x py-6 md:py-10">
      <PageHeader title="Artisans" subtitle="Every artisan on KalaSetu is reviewed before they can sell." />
      <div className="mb-6 grid gap-3 md:grid-cols-[1fr_200px_200px_auto]">
        <div className="relative"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" /><input className="input !pl-10" placeholder="Search by name, craft or city" aria-label="Search artisans" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input" aria-label="State" value={state} onChange={(e) => setState(e.target.value)}><option value="">All states</option>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select>
        <select className="input" aria-label="Sort" value={sort} onChange={(e) => { setSort(e.target.value); if (e.target.value === 'near' && !geo) askGeo() }}><option value="featured">Featured</option><option value="near">Nearest to me</option><option value="followers">Most followed</option><option value="rating">Top rated</option></select>
      </div>
      {sort === 'near' && !geo && <p className="mb-4 flex items-center gap-2 text-sm text-ink/60"><Navigation size={14} />Allow location access in your browser to sort by distance.</p>}
      {error ? <ErrorState error={error} retry={reload} /> : loading ? <ProductGridSkeleton n={4} /> : list.length === 0 ? <Empty title="No artisans found" text="Try a different search or state." /> :
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">{list.map((a) => <div key={a.id}><ArtisanCard artisan={a} />{a.d != null && a.d < 1e9 && <p className="mt-1 text-center text-xs text-forest">{Math.round(a.d)} km away</p>}</div>)}</div>}
    </div>
  )
}
