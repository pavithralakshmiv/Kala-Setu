import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, BadgeCheck, HandHeart, Truck, Landmark, MapPin, Quote, Sparkles } from 'lucide-react'
import { CraftArt } from '../../components/Art'
import { Ornament } from '../../components/Logo'
import { ArtisanCard, ProductCard } from '../../components/Cards'
import IndiaMap from '../../components/IndiaMap'
import { Stars, ProductGridSkeleton, SectionHead, DemoBadge } from '../../components/ui'
import { useCatalog, useAsync } from '../../hooks/useAsync'
import { useI18n } from '../../context/I18nContext'
import { db } from '../../lib/db'
import { CRAFT_STATES } from '../../lib/crafts'
import { dateFmt } from '../../lib/format'
import { subscribeNewsletter } from '../../services/api'

const fade = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { duration: 0.6 } }

export default function Landing() {
  const nav = useNavigate(); const { t } = useI18n()
  const { data, loading } = useCatalog()
  const extra = useAsync(async () => {
    const [reviews, posts, workshops] = await Promise.all([db.list('reviews', { eq: { status: 'visible' }, order: '-created_at', limit: 12 }), db.list('community_posts', { eq: { kind: 'story', status: 'visible' }, order: '-created_at', limit: 2 }), db.list('workshops', { eq: { status: 'published' }, order: 'starts_at', limit: 3 })])
    return { reviews, posts, workshops }
  }, [])
  const [sel, setSel] = useState(null)

  // Installed PWA users get the onboarding flow on first launch
  useEffect(() => { if (window.matchMedia?.('(display-mode: standalone)').matches && !localStorage.getItem('kalasetu_onboarded')) nav('/onboarding', { replace: true }) }, [nav])

  const products = data?.products || [], artisans = data?.artisans || [], cats = data?.categories || []
  const best = [...products].sort((a, b) => b.sold_count - a.sold_count).slice(0, 4)
  const feat = artisans.filter((a) => a.is_featured).slice(0, 4)
  const quotes = (extra.data?.reviews || []).filter((r) => r.comment.length > 40 && r.rating >= 4).slice(0, 3)
  const counts = {}; products.forEach((p) => { if (p.state) counts[p.state] = (counts[p.state] || 0) + 1 })
  const states = new Set(artisans.map((a) => a.state)).size

  return (
    <div>
      {/* 2. Hero */}
      <section className="relative overflow-hidden bg-pattern">
        <div className="container-x grid items-center gap-10 py-12 md:py-20 lg:grid-cols-[1.1fr_1fr]">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold-50 px-3 py-1 text-xs font-semibold text-gold-700"><Sparkles size={13} />Handmade in India · direct from the maker</p>
            <h1 className="h-display text-5xl sm:text-6xl lg:text-7xl">{t('hero_title')}</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink/70">{t('hero_sub')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/explore" className="btn-primary !px-7 !py-3.5 text-base">{t('cta_explore')}<ArrowRight size={17} /></Link>
              <Link to="/register?role=artisan" className="btn-outline !px-7 !py-3.5 text-base">{t('cta_artisan')}</Link>
            </div>
            <dl className="mt-10 flex flex-wrap gap-8 text-terracotta">
              {[[artisans.length, 'verified artisans'], [products.length, 'handmade products'], [states, 'states represented']].map(([n, l]) => (
                <div key={l}><dt className="sr-only">{l}</dt><dd><span className="font-serif text-4xl font-semibold tabular">{loading ? '–' : n}</span><span className="block text-xs text-ink/55">{l}</span></dd></div>
              ))}
            </dl>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.15 }} className="relative mx-auto h-[26rem] w-full max-w-lg sm:h-[32rem]" aria-hidden>
            <div className="absolute left-0 top-10 h-[78%] w-[44%] overflow-hidden rounded-arch border-4 border-ivory shadow-lift"><CraftArt kind="pot" seed="hero1" className="h-full w-full" /></div>
            <div className="absolute left-[28%] top-0 z-10 h-[88%] w-[46%] overflow-hidden rounded-arch border-4 border-ivory shadow-lift"><CraftArt kind="dupatta" seed="hero2" className="h-full w-full" /></div>
            <div className="absolute right-0 top-16 h-[74%] w-[40%] overflow-hidden rounded-arch border-4 border-ivory shadow-lift"><CraftArt kind="lamp" seed="hero3" className="h-full w-full" /></div>
            <div className="absolute -bottom-2 left-[10%] z-20 rounded-2xl bg-white px-4 py-3 shadow-lift"><p className="font-serif text-lg font-semibold text-terracotta">Blue pottery, Jaipur</p><p className="text-xs text-ink/55">Hand-painted · made to order</p></div>
          </motion.div>
        </div>
      </section>

      {/* 3. Explore traditional crafts */}
      <section className="container-x py-14">
        <motion.div {...fade}><SectionHead title="Explore traditional crafts" to="/explore" sub="Twelve craft families, each with its own technique and heritage." />
          <div className="no-scrollbar -mx-4 flex gap-5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-6">
            {cats.map((c) => (
              <Link key={c.id} to={`/explore?category=${c.id}`} className="group w-28 shrink-0 text-center sm:w-auto">
                <div className="mx-auto h-36 w-28 overflow-hidden rounded-arch shadow-soft ring-2 ring-transparent transition group-hover:ring-gold sm:h-44 sm:w-full"><CraftArt kind={c.slug} seed={c.slug} className="h-full w-full transition duration-500 group-hover:scale-105" /></div>
                <p className="mt-2 text-sm font-semibold text-ink/80 group-hover:text-terracotta">{c.name}</p>
              </Link>))}
          </div>
        </motion.div>
      </section>

      {/* 4. Featured artisans */}
      <section className="bg-sand/40 py-14 bg-pattern">
        <div className="container-x"><motion.div {...fade}>
          <SectionHead title="Featured artisans" to="/artisans" sub="Meet the makers keeping regional crafts alive." />
          {loading ? <ProductGridSkeleton n={4} /> : <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">{feat.map((a) => <ArtisanCard key={a.id} artisan={a} />)}</div>}
        </motion.div></div>
      </section>

      {/* 5. Best sellers */}
      <section className="container-x py-14">
        <motion.div {...fade}><SectionHead title="Best-selling handicrafts" to="/explore?sort=popular" />
          {loading ? <ProductGridSkeleton n={4} /> : <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">{best.map((p) => <ProductCard key={p.id} product={p} variant="tall" />)}</div>}
        </motion.div>
      </section>

      {/* 6. Crafts across India */}
      <section className="bg-forest py-16 text-ivory">
        <div className="container-x grid items-center gap-10 lg:grid-cols-2">
          <motion.div {...fade}>
            <h2 className="font-serif text-4xl font-semibold sm:text-5xl">Discover crafts across India</h2>
            <p className="mt-3 max-w-md text-ivory/75">Tap a marker to see what each region is known for, then shop pieces made there.</p>
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {CRAFT_STATES.slice(0, 6).map((s) => (
                <li key={s.slug}><Link to={`/india/${s.slug}`} className="flex items-center justify-between rounded-xl border border-ivory/20 px-4 py-3 transition hover:border-gold hover:bg-ivory/5"><span><span className="block font-semibold">{s.name}</span><span className="text-xs text-ivory/60">{s.crafts.map((c) => c.name).slice(0, 2).join(' · ')}</span></span><ArrowRight size={15} className="text-gold" /></Link></li>))}
            </ul>
            <Link to="/india" className="btn-gold mt-6">Open the full map<ArrowRight size={16} /></Link>
          </motion.div>
          <motion.div {...fade} className="rounded-3xl bg-ivory p-6 shadow-lift"><IndiaMap selected={sel} counts={counts} onSelect={(s) => { setSel(s); nav(`/india/${s}`) }} /></motion.div>
        </div>
      </section>

      {/* 7. Why KalaSetu */}
      <section className="container-x py-16">
        <motion.div {...fade} className="text-center"><h2 className="h-section">Why KalaSetu?</h2><Ornament className="mt-3" /></motion.div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[[BadgeCheck, 'Verified makers', 'Every artisan is reviewed by our team before they can sell.'], [HandHeart, 'Direct from the artisan', 'Meet the maker, read their story and ask them questions.'], [Truck, 'Transparent orders', 'Track each order from confirmation to delivery.'], [Landmark, 'Heritage you can explore', 'Learn the craft and its region before you buy.']].map(([Icon, h, p], i) => (
            <motion.div key={h} {...fade} transition={{ delay: i * 0.08, duration: 0.5 }} className="card-solid p-6"><span className="grid h-12 w-12 place-items-center rounded-full bg-terracotta text-ivory"><Icon size={22} /></span><h3 className="mt-4 font-serif text-2xl font-semibold text-terracotta">{h}</h3><p className="mt-1 text-sm text-ink/65">{p}</p></motion.div>))}
        </div>
      </section>

      {/* 8. Support artisans + NGO */}
      <section className="container-x grid gap-6 pb-16 lg:grid-cols-2">
        <motion.div {...fade} className="relative overflow-hidden rounded-3xl bg-terracotta bg-pattern-dark p-8 text-ivory sm:p-10">
          <h2 className="font-serif text-4xl font-semibold">Support local artisans</h2>
          <p className="mt-3 max-w-md text-ivory/80">Selling on KalaSetu gives you a storefront, order tools and sales reports. You set your prices and manage your stock.</p>
          <Link to="/register?role=artisan" className="btn-gold mt-6">Open your storefront<ArrowRight size={16} /></Link>
        </motion.div>
        <motion.div {...fade} className="rounded-3xl border border-sand bg-sand/40 p-8 sm:p-10">
          <h2 className="font-serif text-4xl font-semibold text-terracotta">NGO collaboration</h2>
          <p className="mt-3 text-ink/70">Verified NGOs can discover artisans by region and craft, send collaboration requests and host workshops and exhibitions.</p>
          <ul className="mt-4 space-y-2 text-sm">{(extra.data?.workshops || []).map((w) => <li key={w.id} className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-2.5"><span className="font-medium">{w.title}</span><span className="shrink-0 text-xs text-ink/55">{dateFmt(w.starts_at)}</span></li>)}</ul>
          <div className="mt-5 flex gap-3"><Link to="/events" className="btn-outline btn-sm">See events</Link><Link to="/register?role=ngo" className="btn-primary btn-sm">Register your NGO</Link></div>
        </motion.div>
      </section>

      {/* 9. Testimonials */}
      {quotes.length > 0 && (
        <section className="bg-sand/40 py-16 bg-pattern"><div className="container-x">
          <motion.div {...fade} className="text-center"><h2 className="h-section">What customers say</h2><div className="mt-2"><DemoBadge /></div></motion.div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">{quotes.map((q) => (
            <motion.figure key={q.id} {...fade} className="card-solid p-6"><Quote className="text-gold" size={26} /><blockquote className="mt-3 text-ink/80">{q.comment}</blockquote><figcaption className="mt-4 flex items-center justify-between text-sm"><span className="font-semibold text-terracotta">{q.reviewer_name}</span><Stars value={q.rating} /></figcaption></motion.figure>))}</div>
        </div></section>)}

      {/* 10. Artisan stories */}
      {(extra.data?.posts || []).length > 0 && (
        <section className="container-x py-16"><SectionHead title="Artisan stories" to="/stories" />
          <div className="grid gap-5 md:grid-cols-2">{extra.data.posts.map((p) => (
            <Link key={p.id} to={`/stories/${p.id}`} className="group flex overflow-hidden rounded-2xl border border-sand bg-white shadow-soft transition hover:shadow-lift">
              <div className="w-2/5 shrink-0 overflow-hidden">{p.image_url ? <img src={p.image_url} alt="" className="h-full w-full object-cover" /> : <CraftArt kind={p.art || 'wood'} seed={p.id} className="h-full w-full transition duration-500 group-hover:scale-105" />}</div>
              <div className="p-5"><p className="text-xs text-ink/50">{p.author_name}</p><h3 className="mt-1 font-serif text-2xl font-semibold text-terracotta">{p.title}</h3><p className="mt-2 line-clamp-3 text-sm text-ink/65">{p.body}</p></div>
            </Link>))}</div>
        </section>)}

      {/* 11. Newsletter */}
      <section className="container-x pb-6"><NewsletterBand /></section>
    </div>
  )
}

export function NewsletterBand() {
  const [email, setEmail] = useState(''); const [done, setDone] = useState(false)
  return (
    <div className="rounded-3xl bg-gold-100 p-8 text-center sm:p-12">
      <h2 className="font-serif text-4xl font-semibold text-terracotta">New crafts, delivered quietly</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink/65">One short email a month: new artisans, upcoming workshops and craft stories.</p>
      {done ? <p className="mt-5 font-semibold text-forest">Thank you. You are on the list.</p> : (
        <form className="mx-auto mt-5 flex max-w-md gap-2" onSubmit={async (e) => { e.preventDefault(); try { await subscribeNewsletter(email); setDone(true) } catch (er) { alert(er.message) } }}>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" aria-label="Email address" className="input !rounded-full" /><button className="btn-primary">Subscribe</button>
        </form>)}
    </div>
  )
}
