import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Heart, Share2, Minus, Plus, MapPin, ShoppingBag, Truck, BadgeCheck, MessageSquare } from 'lucide-react'
import { ProductImage, CraftArt, Avatar } from '../../components/Art'
import { ProductCard } from '../../components/Cards'
import { Badge, Empty, ErrorState, Skeleton, Stars, StarInput, VerifiedBadge, Field } from '../../components/ui'
import { useAsync, useCatalog } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { useUI } from '../../context/UIContext'
import { db } from '../../lib/db'
import { addReview, canReview, trackView } from '../../services/api'
import { pushRecent, similarProducts } from '../../lib/recommend'
import { reviewSchema } from '../../lib/validation'
import { inr, discountPct, timeAgo } from '../../lib/format'
import { ART_FOR_CATEGORY } from '../../lib/art'

export default function ProductDetail() {
  const { id } = useParams(); const nav = useNavigate()
  const { data, loading, error, reload } = useCatalog()
  const { user, profile } = useAuth(); const { add, toggleWish, isWished } = useCart(); const { toast } = useUI()
  const [qty, setQty] = useState(1); const [img, setImg] = useState(0)
  const product = data?.products.find((p) => p.id === id)
  const reviews = useAsync(() => db.list('reviews', { eq: { product_id: id, status: 'visible' }, order: '-created_at' }), [id])
  const can = useAsync(async () => (user ? canReview(id, user.id) : false), [id, user?.id])

  useEffect(() => { if (product) { trackView(id); pushRecent(id); setQty(1); setImg(0) } }, [id, !!product]) // eslint-disable-line

  if (error) return <div className="container-x py-10"><ErrorState error={error} retry={reload} /></div>
  if (loading) return <div className="container-x grid gap-8 py-8 md:grid-cols-2"><Skeleton className="aspect-square" /><div className="space-y-4"><Skeleton className="h-10 w-3/4" /><Skeleton className="h-6 w-1/3" /><Skeleton className="h-40" /></div></div>
  if (!product) return <div className="container-x py-16"><Empty title="This product is not available" text="It may have been removed or is awaiting review." action={<Link to="/explore" className="btn-primary">Browse crafts</Link>} /></div>

  const off = discountPct(product.price, product.original_price)
  const a = product.artisan, out = product.stock <= 0, low = product.stock > 0 && product.stock <= 5
  const gallery = product.images.length ? product.images : [0, 1, 2]
  const share = async () => {
    const url = location.href
    try { if (navigator.share) await navigator.share({ title: product.name, text: `${product.name} on KalaSetu`, url }); else { await navigator.clipboard.writeText(url); toast.success('Link copied') } } catch { /* cancelled */ }
  }
  const similar = similarProducts(product, data.products)

  return (
    <div className="container-x py-6 md:py-10">
      <nav className="mb-4 text-xs text-ink/55" aria-label="Breadcrumb"><Link to="/explore" className="hover:text-terracotta">Explore</Link> / <Link to={`/explore?category=${product.category_id}`} className="hover:text-terracotta">{product.category?.name}</Link></nav>
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-3xl bg-sand/50 shadow-soft">
            {product.images.length ? <img src={product.images[img]} alt={product.name} className="h-full w-full object-cover" /> : <CraftArt kind={product.category?.slug || 'pot'} seed={product.id + img} className="h-full w-full" label={product.name} />}
            {off > 0 && <span className="absolute left-4 top-4 rounded-full bg-forest px-3 py-1 text-xs font-bold text-ivory">{off}% off</span>}
          </div>
          <div className="mt-3 flex gap-3">{gallery.map((g, i) => (
            <button key={i} aria-label={`Show image ${i + 1}`} onClick={() => setImg(i)} className={`h-20 w-20 overflow-hidden rounded-xl border-2 transition ${img === i ? 'border-terracotta' : 'border-transparent opacity-70 hover:opacity-100'}`}>
              {product.images.length ? <img src={g} alt="" className="h-full w-full object-cover" /> : <CraftArt kind={product.category?.slug || 'pot'} seed={product.id + i} className="h-full w-full" />}</button>))}</div>
        </div>

        <div>
          <h1 className="font-serif text-4xl font-semibold leading-tight text-terracotta sm:text-5xl">{product.name}</h1>
          <a href="#reviews" className="mt-2 inline-block"><Stars value={product.rating_avg} size={16} count={product.rating_count} /></a>
          <p className="tabular mt-4 flex items-baseline gap-3"><span className="text-4xl font-bold text-terracotta">{inr(product.price)}</span>{off > 0 && <><span className="text-lg text-ink/45 line-through">{inr(product.original_price)}</span><Badge tone="green">{off}% off</Badge></>}</p>
          <p className="mt-1 text-xs text-ink/50">Inclusive of all taxes · Shipping calculated at checkout</p>
          <p className="mt-5 leading-relaxed text-ink/75">{product.description}</p>

          <Link to={`/artisans/${a.id}`} className="mt-6 flex items-center gap-4 rounded-2xl border border-sand bg-white/70 p-4 transition hover:border-gold">
            <Avatar name={a.display_name} url={a.avatar_url} size={52} arch />
            <div className="min-w-0 flex-1"><p className="text-xs text-ink/50">Handmade by</p><p className="truncate font-serif text-xl font-semibold text-terracotta">{a.display_name}</p><p className="flex items-center gap-1 text-xs text-ink/60"><MapPin size={12} />{a.location_city}, {a.state}</p></div>
            <VerifiedBadge status={a.verification_status} small />
          </Link>

          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            {[['Craft origin', product.craft_origin], ['Material', product.material], ['Region', product.state], ['Category', product.category?.name]].filter(([, v]) => v).map(([k, v]) => <div key={k} className="rounded-xl bg-sand/40 px-4 py-3"><dt className="text-xs text-ink/50">{k}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>

          <p className={`mt-5 text-sm font-semibold ${out ? 'text-red-700' : low ? 'text-gold-700' : 'text-forest'}`}>{out ? 'Out of stock' : low ? `Only ${product.stock} left` : `In stock (${product.stock} available)`}</p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-full border border-sand-300 bg-white">
              <button aria-label="Decrease quantity" className="grid h-11 w-11 place-items-center" onClick={() => setQty(Math.max(1, qty - 1))}><Minus size={16} /></button>
              <span className="w-8 text-center font-semibold tabular" aria-live="polite">{qty}</span>
              <button aria-label="Increase quantity" className="grid h-11 w-11 place-items-center" onClick={() => setQty(Math.min(product.stock, 20, qty + 1))}><Plus size={16} /></button>
            </div>
            <button className="btn-primary flex-1 !py-3.5 sm:flex-none sm:!px-10" disabled={out} onClick={() => add(product, qty)}><ShoppingBag size={17} />Add to cart</button>
            <button className="btn-outline !py-3.5" disabled={out} onClick={async () => { await add(product, qty); nav('/checkout') }}>Buy now</button>
            <button aria-label="Wishlist" aria-pressed={isWished(product.id)} onClick={() => toggleWish(product)} className="grid h-12 w-12 place-items-center rounded-full border border-sand-300 bg-white text-terracotta"><Heart className={isWished(product.id) ? 'fill-terracotta' : ''} size={19} /></button>
            <button aria-label="Share product" onClick={share} className="grid h-12 w-12 place-items-center rounded-full border border-sand-300 bg-white text-terracotta"><Share2 size={19} /></button>
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs text-ink/55"><Truck size={14} />Ships from {a.location_city}. Track your order after it is confirmed.</p>
        </div>
      </div>

      <section id="reviews" className="mt-16 scroll-mt-24">
        <h2 className="h-section">Customer reviews</h2>
        <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="space-y-4">
            {reviews.loading ? <Skeleton className="h-24" /> : (reviews.data || []).length === 0 ? <Empty icon={MessageSquare} title="No reviews yet" text="Be the first to share your experience once your order arrives." /> :
              reviews.data.map((r) => (
                <article key={r.id} className="card-solid p-5">
                  <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><Avatar name={r.reviewer_name} size={36} /><div><p className="text-sm font-semibold">{r.reviewer_name}</p><p className="text-xs text-ink/50">{timeAgo(r.created_at)}</p></div></div><Stars value={r.rating} /></div>
                  <p className="mt-3 text-sm text-ink/80">{r.comment}</p>
                  {r.artisan_reply && <div className="mt-3 rounded-xl bg-sand/50 p-3 text-sm"><p className="flex items-center gap-1 text-xs font-semibold text-terracotta"><BadgeCheck size={13} />Reply from {a.display_name}</p><p className="mt-1 text-ink/75">{r.artisan_reply}</p></div>}
                </article>))}
          </div>
          <ReviewForm product={product} user={user} profile={profile} can={can.data} onDone={() => { reviews.reload(); reload() }} />
        </div>
      </section>

      {similar.length > 0 && <section className="mt-16"><h2 className="h-section mb-5">You may also like</h2><div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">{similar.map((p) => <ProductCard key={p.id} product={p} />)}</div></section>}
    </div>
  )
}

function ReviewForm({ product, user, profile, can, onDone }) {
  const { toast } = useUI()
  const { register, handleSubmit, setValue, watch, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(reviewSchema), defaultValues: { rating: 0, comment: '' } })
  if (!user) return <div className="card-solid h-fit p-5 text-sm text-ink/65"><Link to="/login" state={{ from: `/product/${product.id}` }} className="link">Sign in</Link> to review products you have purchased.</div>
  if (!can) return <div className="card-solid h-fit p-5 text-sm text-ink/65">You can write a review after this product has been delivered to you.</div>
  return (
    <form className="card-solid h-fit space-y-4 p-5" noValidate onSubmit={handleSubmit(async (v) => { try { await addReview({ product, user, profile, ...v }); toast.success('Thank you for your review'); reset(); onDone() } catch (e) { toast.error(e) } })}>
      <h3 className="font-serif text-2xl font-semibold text-terracotta">Write a review</h3>
      <div><StarInput value={Number(watch('rating'))} onChange={(n) => setValue('rating', n, { shouldValidate: true })} />{errors.rating && <p className="field-error">{errors.rating.message}</p>}</div>
      <Field as="textarea" label="Your experience" error={errors.comment} {...register('comment')} />
      <button className="btn-primary w-full" disabled={isSubmitting}>Submit review</button>
    </form>
  )
}
