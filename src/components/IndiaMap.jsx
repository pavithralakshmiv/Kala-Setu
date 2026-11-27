import { useState } from 'react'
import { CRAFT_STATES, INDIA_OUTLINE } from '../lib/crafts'

const X = (lon) => (lon - 67.5) * 11.5
const Y = (lat) => (37.5 - lat) * 12.5
const outline = INDIA_OUTLINE.map(([lo, la], i) => `${i ? 'L' : 'M'}${X(lo).toFixed(1)} ${Y(la).toFixed(1)}`).join(' ') + 'Z'

/** Interactive illustrative map. Markers are keyboard accessible buttons. Not an authoritative boundary. */
export default function IndiaMap({ selected, onSelect, counts = {} }) {
  const [hover, setHover] = useState(null)
  const hov = CRAFT_STATES.find((s) => s.slug === hover)
  return (
    <figure className="relative">
      <svg viewBox="0 0 360 400" className="mx-auto h-auto w-full max-w-md" role="group" aria-label="Illustrative map of India with craft regions">
        <defs>
          <linearGradient id="indiaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F3E3C6" /><stop offset="1" stopColor="#E3C99C" /></linearGradient>
          <pattern id="indiaDots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="1" fill="#783D2D" fillOpacity=".12" /></pattern>
        </defs>
        <path d={outline} fill="url(#indiaFill)" stroke="#C18A4A" strokeWidth="1.5" strokeLinejoin="round" />
        <path d={outline} fill="url(#indiaDots)" />
        {CRAFT_STATES.map((s) => {
          const x = X(s.lon), y = Y(s.lat), on = selected === s.slug
          return (
            <g key={s.slug} role="button" tabIndex={0} aria-label={`${s.name}: ${s.crafts.map((c) => c.name).join(', ')}`} aria-pressed={on}
              onClick={() => onSelect?.(s.slug)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect?.(s.slug))}
              onMouseEnter={() => setHover(s.slug)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(s.slug)} onBlur={() => setHover(null)} className="cursor-pointer outline-none">
              <circle cx={x} cy={y} r={on ? 14 : 10} fill="#783D2D" fillOpacity={on ? 0.18 : 0.1} className={on ? 'animate-pulse' : ''} />
              <path transform={`translate(${x} ${y - 5})`} d="M0 0c-4.5-5-5.5-9-2.5-12.5C-1-14 1-14 2.5-12.5 5.5-9 4.5-5 0 0z" fill={on ? '#C18A4A' : '#783D2D'} stroke="#F7F0E5" strokeWidth="1" />
              <circle cx={x} cy={y - 11.5} r="1.8" fill="#F7F0E5" />
              {counts[s.name] > 0 && <text x={x + 7} y={y + 4} fontSize="8" fontWeight="700" fill="#344B3A">{counts[s.name]}</text>}
            </g>
          )
        })}
      </svg>
      <div className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 text-center" aria-hidden>
        {hov && <span className="rounded-full bg-terracotta px-3 py-1 text-xs font-semibold text-ivory shadow-soft">{hov.name}</span>}
      </div>
      <figcaption className="mt-2 text-center text-[11px] text-ink/45">Illustrative map, not to scale and not an authoritative boundary.</figcaption>
    </figure>
  )
}
