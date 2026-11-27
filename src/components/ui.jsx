import { forwardRef, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Star, Inbox, AlertTriangle, BadgeCheck, Clock, XCircle, Loader2, Upload, X, ChevronLeft } from 'lucide-react'
import { INDIAN_STATES } from '../lib/format'
import { isLive } from '../lib/supabase'
import { checkFile, IMAGE_TYPES } from '../lib/validation'

export const Spinner = ({ size = 18 }) => <Loader2 size={size} className="animate-spin" aria-label="Loading" />

export function Stars({ value = 0, size = 14, count }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Rated ${Number(value).toFixed(1)} out of 5`}>
      <span className="inline-flex">
        {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} className={i <= Math.round(value) ? 'fill-gold text-gold' : 'text-sand-300'} />)}
      </span>
      {count != null && <span className="text-xs text-ink/60">{Number(value).toFixed(1)} ({count})</span>}
    </span>
  )
}

export function StarInput({ value, onChange }) {
  return (
    <div className="inline-flex gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((i) => (
        <button type="button" key={i} role="radio" aria-checked={value === i} aria-label={`${i} star${i > 1 ? 's' : ''}`} onClick={() => onChange(i)} className="p-0.5">
          <Star size={26} className={i <= value ? 'fill-gold text-gold' : 'text-sand-300'} />
        </button>
      ))}
    </div>
  )
}

const BADGE = {
  green: 'bg-forest-50 text-forest border-forest/20', gold: 'bg-gold-50 text-gold-700 border-gold/30', red: 'bg-red-50 text-red-700 border-red-200',
  blue: 'bg-sky-50 text-sky-800 border-sky-200', gray: 'bg-sand-50 text-ink/70 border-sand-300', terracotta: 'bg-terracotta-50 text-terracotta border-terracotta/20',
}
export const Badge = ({ tone = 'gray', children, className = '' }) => <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${BADGE[tone]} ${className}`}>{children}</span>

const STATUS_TONE = { pending: 'gold', confirmed: 'blue', processing: 'blue', shipped: 'terracotta', delivered: 'green', cancelled: 'red', approved: 'green', rejected: 'red', visible: 'green', hidden: 'gray', open: 'gold', in_review: 'blue', resolved: 'green', registered: 'green', accepted: 'green', declined: 'red', unsubmitted: 'gray', published: 'green', draft: 'gray', paid: 'green', refunded: 'gray', failed: 'red', archived: 'gray' }
export const StatusBadge = ({ status }) => <Badge tone={STATUS_TONE[status] || 'gray'}>{String(status).replace('_', ' ').replace(/^./, (c) => c.toUpperCase())}</Badge>

export function VerifiedBadge({ status = 'approved', small }) {
  if (status === 'approved') return <Badge tone="green"><BadgeCheck size={small ? 12 : 14} />Verified</Badge>
  if (status === 'pending') return <Badge tone="gold"><Clock size={12} />Under review</Badge>
  if (status === 'rejected') return <Badge tone="red"><XCircle size={12} />Rejected</Badge>
  return <Badge tone="gray">Not verified</Badge>
}

export const DemoBadge = () => isLive ? null : <Badge tone="gold" className="!text-[10px]">Sample</Badge>

export function Skeleton({ className = '' }) { return <div className={`skeleton ${className}`} aria-hidden /> }
export const ProductGridSkeleton = ({ n = 8 }) => (
  <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4" aria-busy>
    {Array.from({ length: n }, (_, i) => <div key={i}><Skeleton className="aspect-square" /><Skeleton className="mt-3 h-4 w-3/4" /><Skeleton className="mt-2 h-4 w-1/3" /></div>)}
  </div>
)

export function Empty({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-sand-300 bg-white/40 px-6 py-14 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-sand/70 text-terracotta"><Icon size={26} /></div>
      <h3 className="mt-4 text-2xl font-semibold text-terracotta">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-ink/60">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, retry }) {
  return (
    <div className="grid place-items-center rounded-2xl border border-red-200 bg-red-50/60 px-6 py-12 text-center" role="alert">
      <AlertTriangle className="text-red-700" />
      <h3 className="mt-3 text-xl font-semibold text-red-800">Something went wrong</h3>
      <p className="mt-1 max-w-md text-sm text-red-900/80">{error?.message || String(error)}</p>
      {retry && <button className="btn-outline btn-sm mt-4" onClick={retry}>Try again</button>}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions, back }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {back && <Link to={back} className="mb-1 inline-flex items-center gap-1 text-sm text-ink/60 hover:text-terracotta"><ChevronLeft size={16} />Back</Link>}
        <h1 className="font-serif text-3xl font-semibold text-terracotta sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-ink/65">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function SectionHead({ title, to, linkText = 'See all', sub }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div><h2 className="h-section">{title}</h2>{sub && <p className="mt-1 text-sm text-ink/60">{sub}</p>}</div>
      {to && <Link to={to} className="link shrink-0 text-sm">{linkText}</Link>}
    </div>
  )
}

/** Accessible form field wrapper that works with react-hook-form's register(). */
export const Field = forwardRef(function Field({ label, error, hint, as = 'input', children, className = '', ...rest }, ref) {
  const id = rest.id || rest.name
  const Tag = as
  return (
    <div className={className}>
      {label && <label htmlFor={id} className="label">{label}</label>}
      <Tag id={id} ref={ref} aria-invalid={!!error} aria-describedby={error ? id + '-err' : undefined} className={`input ${error ? 'input-error' : ''} ${as === 'textarea' ? 'min-h-[110px] resize-y' : ''}`} {...rest}>{children}</Tag>
      {hint && !error && <p className="mt-1 text-xs text-ink/50">{hint}</p>}
      {error && <p id={id + '-err'} className="field-error" role="alert">{error.message || error}</p>}
    </div>
  )
})

export const StateOptions = () => <><option value="">Select state</option>{INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}</>

export function Tabs({ tabs, value, onChange, className = '' }) {
  return (
    <div className={`no-scrollbar flex gap-1 overflow-x-auto border-b border-sand-300 ${className}`} role="tablist">
      {tabs.map((t) => {
        const key = t.value ?? t, label = t.label ?? t
        return (
          <button key={key} role="tab" aria-selected={value === key} onClick={() => onChange(key)}
            className={`relative shrink-0 px-4 py-2.5 text-sm font-semibold capitalize transition ${value === key ? 'text-terracotta' : 'text-ink/55 hover:text-ink'}`}>
            {label}
            {value === key && <motion.span layoutId={'tab-' + (tabs[0].value ?? tabs[0])} className="absolute inset-x-2 -bottom-px h-0.5 rounded bg-terracotta" />}
          </button>
        )
      })}
    </div>
  )
}

export function Modal({ open, onClose, title, children, wide }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey); document.body.style.overflow = 'hidden'
    ref.current?.focus()
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/50 p-0 md:items-center md:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <motion.div ref={ref} tabIndex={-1} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} onClick={(e) => e.stopPropagation()}
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-ivory p-5 shadow-lift outline-none md:rounded-3xl md:p-7 ${wide ? 'md:max-w-2xl' : 'md:max-w-lg'}`}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="font-serif text-2xl font-semibold text-terracotta">{title}</h2>
          <button aria-label="Close" onClick={onClose} className="rounded-full p-1.5 hover:bg-sand/70"><X size={20} /></button>
        </div>
        {children}
      </motion.div>
    </div>
  )
}

/** Image picker with client-side type/size validation and preview. */
export function ImagePicker({ files, setFiles, multiple = false, max = 5, existing = [], onRemoveExisting, label = 'Add photos', types = IMAGE_TYPES, maxMB = 5, accept }) {
  const [err, setErr] = useState('')
  const [previews, setPreviews] = useState([])
  useEffect(() => { const u = files.map((f) => (f.type.startsWith('image/') ? URL.createObjectURL(f) : null)); setPreviews(u); return () => u.forEach((x) => x && URL.revokeObjectURL(x)) }, [files])
  const onPick = (e) => {
    const picked = [...e.target.files]; e.target.value = ''
    for (const f of picked) { const m = checkFile(f, { types, maxMB }); if (m) return setErr(m) }
    if (existing.length + files.length + picked.length > max) return setErr(`You can add up to ${max} file${max > 1 ? 's' : ''}.`)
    setErr(''); setFiles(multiple ? [...files, ...picked] : picked.slice(0, 1))
  }
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {existing.map((e) => (
          <div key={e.id} className="relative h-24 w-24 overflow-hidden rounded-xl border border-sand-300">
            <img src={e.url} alt="" className="h-full w-full object-cover" />
            {onRemoveExisting && <button type="button" aria-label="Remove image" onClick={() => onRemoveExisting(e)} className="absolute right-1 top-1 rounded-full bg-ink/70 p-1 text-white"><X size={12} /></button>}
          </div>
        ))}
        {files.map((f, i) => (
          <div key={i} className="relative grid h-24 w-24 place-items-center overflow-hidden rounded-xl border border-sand-300 bg-white text-xs text-ink/60">
            {previews[i] ? <img src={previews[i]} alt="" className="h-full w-full object-cover" /> : <span className="px-2 text-center break-all">{f.name}</span>}
            <button type="button" aria-label="Remove" onClick={() => setFiles(files.filter((_, j) => j !== i))} className="absolute right-1 top-1 rounded-full bg-ink/70 p-1 text-white"><X size={12} /></button>
          </div>
        ))}
        {existing.length + files.length < max && (
          <label className="grid h-24 w-24 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-sand-300 text-center text-xs text-ink/60 transition hover:border-gold hover:text-terracotta">
            <span><Upload className="mx-auto mb-1" size={18} />{label}</span>
            <input type="file" className="sr-only" accept={accept || types.join(',')} multiple={multiple} onChange={onPick} />
          </label>
        )}
      </div>
      {err && <p className="field-error" role="alert">{err}</p>}
    </div>
  )
}

export function Stat({ icon: Icon, label, value, sub, tone = 'terracotta' }) {
  const t = { terracotta: 'bg-terracotta-50 text-terracotta', forest: 'bg-forest-50 text-forest', gold: 'bg-gold-50 text-gold-700' }[tone]
  return (
    <div className="card-solid p-4 sm:p-5">
      <div className="flex items-center justify-between"><span className="text-sm text-ink/60">{label}</span>{Icon && <span className={`grid h-9 w-9 place-items-center rounded-full ${t}`}><Icon size={18} /></span>}</div>
      <div className="tabular mt-2 font-serif text-3xl font-semibold text-ink">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-ink/55">{sub}</div>}
    </div>
  )
}

export function Table({ columns, rows, empty = 'Nothing here yet.' }) {
  if (!rows.length) return <div className="rounded-xl border border-dashed border-sand-300 p-8 text-center text-sm text-ink/55">{empty}</div>
  return (
    <div className="card-solid overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead><tr className="border-b border-sand/70 text-xs text-ink/55">{columns.map((c) => <th key={c.key || c.label} className="px-4 py-3 font-semibold">{c.label}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={r.id || i} className="border-b border-sand/40 last:border-0 align-top">{columns.map((c) => <td key={c.key || c.label} className="px-4 py-3">{c.render ? c.render(r) : r[c.key]}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}
