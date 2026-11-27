import { Link } from 'react-router-dom'
import { Heart, MapPin, ShoppingBag, Users } from 'lucide-react'
import { ProductImage, Avatar } from './Art'
import { Stars, VerifiedBadge } from './ui'
import { inr, discountPct } from '../lib/format'
import { useCart } from '../context/CartContext'
import { useI18n } from '../context/I18nContext'

export function WishButton({ product, className = '' }) {
  const { isWished, toggleWish } = useCart()
  const on = isWished(product.id)
  return (
    <button aria-label={on ? 'Remove from wishlist' : 'Save to wishlist'} aria-pressed={on} onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWish(product) }}
      className={`grid h-9 w-9 place-items-center rounded-full bg-ivory/90 text-terracotta shadow-soft backdrop-blur transition hover:scale-110 ${className}`}>
      <Heart size={17} className={on ? 'fill-terracotta' : ''} />
    </button>
  )
}

/** variant "tall" is the editorial card (4:5 with details over the image); "standard" is the grid card. */
export function ProductCard({ product, variant = 'standard' }) {
  const { add } = useCart()
  const { t } = useI18n()
  const off = discountPct(product.price, product.original_price)
  const out = product.stock <= 0
  if (variant === 'tall') {
    return (
      <Link to={`/product/${product.id}`} className="group relative block overflow-hidden rounded-2xl shadow-soft">
        <div className="aspect-[4/5] overflow-hidden"><div className="h-full w-full transition duration-500 group-hover:scale-105"><ProductImage product={product} /></div></div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-terracotta-900/90 via-terracotta-900/60 to-transparent p-4 pt-14 text-ivory">
          <p className="line-clamp-1 font-serif text-xl font-semibold">{product.name}</p>
          <p className="text-xs text-ivory/75">{product.artisan?.display_name} · {product.state}</p>
          <p className="tabular mt-1 font-semibold">{inr(product.price)}{off > 0 && <span className="ml-2 text-xs font-normal text-ivory/60 line-through">{inr(product.original_price)}</span>}</p>
        </div>
        <WishButton product={product} className="absolute right-3 top-3" />
      </Link>
    )
  }
  return (
    <div className="group flex flex-col">
      <Link to={`/product/${product.id}`} className="relative block aspect-square overflow-hidden rounded-2xl bg-sand/50">
        <div className="h-full w-full transition duration-500 group-hover:scale-105"><ProductImage product={product} /></div>
        <WishButton product={product} className="absolute right-2.5 top-2.5" />
        {off > 0 && <span className="absolute left-2.5 top-2.5 rounded-full bg-forest px-2 py-0.5 text-[11px] font-bold text-ivory">{off}% off</span>}
        {out && <span className="absolute inset-0 grid place-items-center bg-ivory/70 text-sm font-semibold text-terracotta">{t('out_of_stock')}</span>}
      </Link>
      <div className="mt-3 flex flex-1 flex-col">
        <Link to={`/product/${product.id}`} className="line-clamp-2 text-[15px] font-semibold leading-snug text-ink hover:text-terracotta">{product.name}</Link>
        <p className="mt-0.5 line-clamp-1 text-xs text-ink/55">{product.artisan?.display_name} · {product.state || product.artisan?.state}</p>
        <div className="mt-1.5"><Stars value={product.rating_avg} size={12} count={product.rating_count} /></div>
        <div className="mt-auto flex items-center justify-between pt-2">
          <p className="tabular font-semibold text-terracotta">{inr(product.price)}{off > 0 && <span className="ml-1.5 text-xs font-normal text-ink/45 line-through">{inr(product.original_price)}</span>}</p>
          {!out && <button aria-label={`Add ${product.name} to cart`} onClick={() => add(product)} className="grid h-9 w-9 place-items-center rounded-full bg-terracotta text-ivory transition hover:bg-terracotta-700 active:scale-95"><ShoppingBag size={16} /></button>}
        </div>
      </div>
    </div>
  )
}

export function ArtisanCard({ artisan, compact = false }) {
  return (
    <Link to={`/artisans/${artisan.id}`} className="group block text-center">
      <div className={`relative mx-auto overflow-hidden rounded-arch bg-sand bg-pattern ${compact ? 'h-40 w-32' : 'h-56 w-44'} shadow-soft transition duration-300 group-hover:shadow-lift`}>
        <div className="grid h-full w-full place-items-center bg-gradient-to-b from-sand-100 to-sand-300">
          <Avatar name={artisan.display_name} url={artisan.avatar_url} size={compact ? 76 : 104} arch className="ring-4 ring-ivory" />
        </div>
      </div>
      <h3 className="mt-3 font-serif text-xl font-semibold text-terracotta">{artisan.display_name}</h3>
      <p className="text-sm text-ink/65">{artisan.craft}</p>
      <p className="mt-0.5 flex items-center justify-center gap-1 text-xs text-ink/50"><MapPin size={12} />{artisan.location_city}, {artisan.state}</p>
      {!compact && <div className="mt-2 flex items-center justify-center gap-3 text-xs text-ink/60"><Stars value={artisan.rating_avg} size={12} /><span className="inline-flex items-center gap-1"><Users size={12} />{artisan.follower_count}</span></div>}
      {!compact && <div className="mt-2"><VerifiedBadge status={artisan.verification_status} small /></div>}
    </Link>
  )
}
