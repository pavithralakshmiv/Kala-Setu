import { useMemo } from 'react'
import { artSvg, ART_FOR_CATEGORY } from '../lib/art'

/** Illustrated craft art. Used wherever no uploaded photograph exists. */
export function CraftArt({ kind = 'pot', seed = '', className = '', label }) {
  const k = ART_FOR_CATEGORY[kind] || kind
  const html = useMemo(() => artSvg(k, seed || k), [k, seed])
  return <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className={className} role={label ? 'img' : 'presentation'} aria-label={label} aria-hidden={label ? undefined : true} dangerouslySetInnerHTML={{ __html: html }} />
}

/** Product image: uploaded photo if present, otherwise illustration for the product's category. */
export function ProductImage({ product, index = 0, className = 'w-full h-full object-cover' }) {
  const url = product?.images?.[index]
  if (url) return <img src={url} alt={product.name} loading="lazy" className={className} />
  return <CraftArt kind={product?.category?.slug || 'pot'} seed={(product?.id || '') + index} className={className} label={product?.name} />
}

const TONES = ['bg-terracotta text-ivory', 'bg-forest text-ivory', 'bg-gold text-terracotta-900', 'bg-sand-300 text-terracotta']
export function Avatar({ name = '?', url, size = 44, arch = false, className = '' }) {
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  const tone = TONES[(name.charCodeAt(0) || 0) % TONES.length]
  const shape = arch ? 'rounded-t-full rounded-b-xl' : 'rounded-full'
  return url
    ? <img src={url} alt={name} width={size} height={size} style={{ width: size, height: size }} className={`${shape} object-cover shrink-0 ${className}`} />
    : <span aria-hidden style={{ width: size, height: size, fontSize: size * 0.38 }} className={`${shape} ${tone} grid place-items-center font-serif font-semibold shrink-0 ${className}`}>{initials}</span>
}
