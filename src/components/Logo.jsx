import { Link } from 'react-router-dom'

export function Lotus({ size = 32, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M32 10c-5 7-5 15 0 23 5-8 5-16 0-23z" />
      <path d="M32 33c-8-1-14-6-16-13 7 0 13 4 16 13z" /><path d="M32 33c8-1 14-6 16-13-7 0-13 4-16 13z" />
      <path d="M32 34c-10 0-17 4-21 10 8 2 17-1 21-10z" /><path d="M32 34c10 0 17 4 21 10-8 2-17-1-21-10z" />
      <path d="M18 51h28" />
    </svg>
  )
}

export function Logo({ light = false, size = 'md', to = '/' }) {
  const text = size === 'lg' ? 'text-4xl' : size === 'sm' ? 'text-xl' : 'text-2xl'
  return (
    <Link to={to} className={`inline-flex items-center gap-2 ${light ? 'text-ivory' : 'text-terracotta'}`} aria-label="KalaSetu home">
      <Lotus size={size === 'lg' ? 40 : size === 'sm' ? 24 : 30} className={light ? 'text-gold' : 'text-gold'} />
      <span className={`font-serif font-semibold ${text} leading-none`}>KalaSetu</span>
    </Link>
  )
}

export function Ornament({ className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-3 text-gold ${className}`} aria-hidden>
      <span className="h-px w-14 bg-gold/60" /><span className="h-2 w-2 rotate-45 bg-gold" /><span className="h-px w-14 bg-gold/60" />
    </div>
  )
}
