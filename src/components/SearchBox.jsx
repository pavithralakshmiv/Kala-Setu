import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useCatalog, useDebounced } from '../hooks/useAsync'
import { suggestions } from '../lib/recommend'
import { useI18n } from '../context/I18nContext'

export default function SearchBox({ className = '', autoFocus = false }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const dq = useDebounced(q, 150)
  const { data } = useCatalog()
  const nav = useNavigate()
  const { t } = useI18n()
  const ref = useRef(null)
  const list = data ? suggestions(dq, data) : []

  useEffect(() => { const h = (e) => !ref.current?.contains(e.target) && setOpen(false); document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h) }, [])
  const submit = (e) => { e.preventDefault(); setOpen(false); nav(`/explore?q=${encodeURIComponent(q.trim())}`) }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <form onSubmit={submit} role="search">
        <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/45" />
        <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} autoFocus={autoFocus} aria-label="Search crafts"
          placeholder={t('search_placeholder')} className="w-full rounded-full border border-sand-300 bg-white/80 py-2.5 pl-10 pr-4 text-sm placeholder:text-ink/40 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30" />
      </form>
      {open && list.length > 0 && (
        <ul className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-sand bg-white shadow-lift" role="listbox">
          {list.map((s, i) => (
            <li key={i}><button className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm hover:bg-sand-50" onClick={() => { setOpen(false); setQ(''); nav(s.to) }}>
              <span>{s.label}</span><span className="text-xs text-ink/45">{s.type}</span></button></li>
          ))}
        </ul>
      )}
    </div>
  )
}
