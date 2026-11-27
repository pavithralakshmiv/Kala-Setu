import { createContext, useContext, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Calendar, Download, Handshake, MapPin, Megaphone, Plus, Search, Trash2, Upload, Users, AlertTriangle, BadgeCheck, Clock } from 'lucide-react'
import { Avatar } from '../../components/Art'
import { Badge, Empty, ErrorState, Field, ImagePicker, Modal, PageHeader, Skeleton, Stat, StateOptions, StatusBadge, Table, Tabs, VerifiedBadge, Spinner } from '../../components/ui'
import { FullLoader } from '../../components/Guards'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { useUI } from '../../context/UIContext'
import { db } from '../../lib/db'
import { createCollab, saveNgoProfile, submitVerification } from '../../services/api'
import { ngoProfileSchema, eventSchema, DOC_TYPES } from '../../lib/validation'
import { dateFmt, dateTimeFmt, downloadCSV, INDIAN_STATES, timeAgo } from '../../lib/format'

const Ctx = createContext(null)
export const useNgo = () => useContext(Ctx)

export function NgoProvider({ children }) {
  const { user } = useAuth(); const loc = useLocation()
  const res = useAsync(() => db.get('ngo_profiles', user.id), [user.id])
  if (res.loading) return <FullLoader />
  if (res.error) return <div className="p-8"><ErrorState error={res.error} retry={res.reload} /></div>
  if (!res.data && loc.pathname !== '/ngo/onboarding') return <Navigate to="/ngo/onboarding" replace />
  return <Ctx.Provider value={{ ngo: res.data, reload: res.reload }}>{children}</Ctx.Provider>
}

function VerifyGate({ children }) {
  const { ngo } = useNgo()
  if (ngo.verification_status === 'approved') return children
  return <Empty icon={AlertTriangle} title="Verification required" text="Your NGO must be verified by our team before you can do this." action={<Link to="/ngo/verification" className="btn-primary">Go to verification</Link>} />
}

export function NgoProfile({ onboarding = false }) {
  const { ngo, reload } = useNgo(); const { user, profile } = useAuth(); const { toast } = useUI(); const nav = useNavigate(); const [files, setFiles] = useState([])
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(ngoProfileSchema), values: { org_name: ngo?.org_name || '', mission: ngo?.mission || '', registration_number: ngo?.registration_number || '', city: ngo?.city || '', state: ngo?.state || '', website: ngo?.website || '', contact_email: ngo?.contact_email || profile?.email || '' } })
  return (
    <div>
      <PageHeader title={onboarding ? 'Create your NGO profile' : 'Organisation profile'} subtitle="Tell artisans and customers who you are." />
      <form noValidate className="card-solid space-y-5 p-5 sm:p-7" onSubmit={handleSubmit(async (v) => { try { await saveNgoProfile(user.id, v, files[0]); toast.success('Profile saved'); await reload(); if (onboarding) nav('/ngo/verification') } catch (e) { toast.error(e) } })}>
        <div className="flex items-center gap-4"><Avatar name={ngo?.org_name || 'N'} url={ngo?.logo_url} size={72} /><div><p className="mb-1 text-sm font-medium">Logo</p><ImagePicker files={files} setFiles={setFiles} label="Upload" maxMB={2} /></div></div>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Organisation name" error={errors.org_name} {...register('org_name')} /><Field label="Registration number" hint="Society / trust / Section 8 registration" error={errors.registration_number} {...register('registration_number')} />
          <Field label="City" error={errors.city} {...register('city')} /><Field as="select" label="State" error={errors.state} {...register('state')}><StateOptions /></Field>
          <Field label="Website (optional)" placeholder="https://" error={errors.website} {...register('website')} /><Field type="email" label="Contact email" error={errors.contact_email} {...register('contact_email')} /></div>
        <Field as="textarea" label="Mission and work with artisans" error={errors.mission} {...register('mission')} />
        <div className="flex justify-end"><button className="btn-primary" disabled={isSubmitting}>{isSubmitting ? <Spinner /> : onboarding ? 'Save and continue' : 'Save changes'}</button></div>
      </form>
    </div>
  )
}

export function NgoVerification() {
  const { ngo, reload } = useNgo(); const { toast } = useUI()
  const [file, setFile] = useState([]); const [type, setType] = useState('Registration certificate'); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false)
  const hist = useAsync(() => db.list('ngo_verifications', { eq: { ngo_id: ngo.id }, order: '-created_at' }), [ngo.id])
  const st = ngo.verification_status
  const submit = async () => {
    if (!file[0]) return toast.error('Please attach a document')
    setBusy(true); try { await submitVerification('ngo', ngo.id, { doc_type: type, file: file[0], note }); toast.success('Submitted for review'); setFile([]); setNote(''); hist.reload(); reload() } catch (e) { toast.error(e) } setBusy(false)
  }
  return (
    <div>
      <PageHeader title="NGO verification" subtitle="Verified NGOs can contact artisans and publish events." actions={<VerifiedBadge status={st} />} />
      {st === 'approved' ? <div className="card-solid flex items-center gap-4 p-6"><BadgeCheck className="text-forest" size={36} /><div><p className="font-serif text-2xl font-semibold text-terracotta">Your NGO is verified</p><p className="text-sm text-ink/65">You can discover artisans and publish events.</p></div><Link to="/ngo/artisans" className="btn-primary ml-auto">Discover artisans</Link></div> : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card-solid space-y-4 p-5 sm:p-6"><h2 className="font-serif text-2xl font-semibold text-terracotta">Submit documents</h2>
            {st === 'pending' && <p className="rounded-xl bg-gold-50 p-3 text-sm text-gold-700"><Clock size={14} className="mr-1 inline" />Your request is under review.</p>}
            <Field as="select" label="Document type" value={type} onChange={(e) => setType(e.target.value)}>{['Registration certificate', '12A / 80G certificate', 'PAN of organisation', 'Annual report', 'Other proof'].map((d) => <option key={d}>{d}</option>)}</Field>
            <div><span className="label">Document (JPG, PNG, WebP or PDF, max 5 MB)</span><ImagePicker files={file} setFiles={setFile} label="Choose file" types={DOC_TYPES} accept={DOC_TYPES.join(',')} /></div>
            <Field as="textarea" label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} className="" />
            <button className="btn-primary" disabled={busy} onClick={submit}><Upload size={16} />Submit for verification</button></div>
          <div className="card-solid p-5 sm:p-6"><h2 className="font-serif text-2xl font-semibold text-terracotta">History</h2>{hist.loading ? <Skeleton className="mt-3 h-16" /> : (hist.data || []).length === 0 ? <p className="mt-3 text-sm text-ink/55">Nothing submitted yet.</p> : <ul className="mt-4 space-y-3">{hist.data.map((h) => <li key={h.id} className="rounded-xl border border-sand p-3 text-sm"><div className="flex justify-between"><span className="font-medium">{h.doc_type}</span><StatusBadge status={h.status} /></div><p className="text-xs text-ink/50">{dateFmt(h.created_at)}</p>{h.admin_note && <p className="mt-1 text-ink/70">Reviewer note: {h.admin_note}</p>}</li>)}</ul>}</div>
        </div>)}
    </div>
  )
}

export function NgoHome() {
  const { ngo } = useNgo(); const { toast } = useUI()
  const res = useAsync(async () => {
    const [w, x, c] = await Promise.all([db.list('workshops', { eq: { ngo_id: ngo.id } }), db.list('exhibitions', { eq: { ngo_id: ngo.id } }), db.list('collaboration_requests', { eq: { ngo_id: ngo.id } })])
    const rw = w.length ? await db.list('event_registrations', { in: { workshop_id: w.map((i) => i.id) } }) : []
    const rx = x.length ? await db.list('event_registrations', { in: { exhibition_id: x.map((i) => i.id) } }) : []
    return { w, x, c, regs: [...rw, ...rx].filter((r) => r.status === 'registered') }
  }, [ngo.id])
  const d = res.data
  return (
    <div className="space-y-6">
      <PageHeader title={ngo.org_name} subtitle="Support artisan communities through workshops, exhibitions and collaborations." actions={<Link to="/ngo/events/new" className="btn-primary"><Plus size={16} />Create event</Link>} />
      {ngo.verification_status !== 'approved' && <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gold/50 bg-gold-50 p-4 text-sm"><AlertTriangle className="text-gold-700" size={18} /><p className="flex-1 text-terracotta-800">{ngo.verification_status === 'pending' ? 'Verification is under review.' : 'Complete verification to publish events and contact artisans.'}</p>{ngo.verification_status !== 'pending' && <Link to="/ngo/verification" className="btn-primary btn-sm">Verify now</Link>}</div>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat icon={Calendar} label="Workshops" value={d?.w.length ?? '–'} /><Stat icon={MapPin} label="Exhibitions" value={d?.x.length ?? '–'} tone="gold" /><Stat icon={Users} label="Registrations" value={d?.regs.length ?? '–'} tone="forest" /><Stat icon={Handshake} label="Collaboration requests" value={d?.c.length ?? '–'} sub={d ? `${d.c.filter((c) => c.status === 'accepted').length} accepted` : undefined} /></div>
      <div className="grid gap-4 md:grid-cols-3">{[[Search, 'Discover artisans', 'Search by region and craft', '/ngo/artisans'], [Calendar, 'Manage events', 'Workshops, exhibitions and registrations', '/ngo/events'], [Megaphone, 'Announcements', 'Share news with the community', '/ngo/announcements']].map(([I, h, p, to]) => <Link key={to} to={to} className="card-solid p-5 transition hover:shadow-lift"><I className="text-terracotta" /><h2 className="mt-2 font-serif text-2xl font-semibold text-terracotta">{h}</h2><p className="text-sm text-ink/60">{p}</p></Link>)}</div>
    </div>
  )
}

export function DiscoverArtisans() {
  const { ngo } = useNgo(); const { toast } = useUI()
  const [q, setQ] = useState(''); const [state, setState] = useState(''); const [target, setTarget] = useState(null); const [msg, setMsg] = useState('')
  const res = useAsync(async () => {
    const [artisans, collabs] = await Promise.all([db.list('artisan_profiles', { eq: { verification_status: 'approved' } }), db.list('collaboration_requests', { eq: { ngo_id: ngo.id } })])
    return { artisans, collabs }
  }, [ngo.id])
  const list = (res.data?.artisans || []).filter((a) => (!state || a.state === state) && (!q || `${a.craft} ${a.display_name} ${a.location_city}`.toLowerCase().includes(q.toLowerCase())))
  const send = async () => {
    if (msg.trim().length < 10) return toast.error('Write at least 10 characters')
    try { await createCollab(ngo.id, target.id, msg); toast.success('Request sent'); setTarget(null); setMsg(''); res.reload() } catch (e) { toast.error(e) }
  }
  return (
    <div>
      <PageHeader title="Discover artisans" subtitle="Find verified artisans by region and traditional craft." />
      <VerifyGate>
        <div className="mb-5 grid gap-3 md:grid-cols-[1fr_220px]"><div className="relative"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" /><input className="input !pl-10" placeholder="Search by craft, name or city" aria-label="Search artisans" value={q} onChange={(e) => setQ(e.target.value)} /></div><select className="input" aria-label="Region" value={state} onChange={(e) => setState(e.target.value)}><option value="">All regions</option>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select></div>
        {res.loading ? <Skeleton className="h-40" /> : list.length === 0 ? <Empty title="No artisans match" text="Try a different craft or region." /> : <div className="grid gap-4 md:grid-cols-2">{list.map((a) => { const c = res.data.collabs.find((x) => x.artisan_id === a.id); return (
          <article key={a.id} className="card-solid flex gap-4 p-4"><Avatar name={a.display_name} url={a.avatar_url} size={64} arch /><div className="min-w-0 flex-1"><Link to={`/artisans/${a.id}`} className="font-serif text-2xl font-semibold text-terracotta">{a.display_name}</Link><p className="text-sm text-ink/65">{a.craft}</p><p className="text-xs text-ink/50"><MapPin size={11} className="mr-1 inline" />{a.location_city}, {a.state} · {a.years_experience} yrs</p>
            <div className="mt-3">{c ? <span className="inline-flex items-center gap-2 text-xs">Request <StatusBadge status={c.status} /></span> : <button className="btn-outline btn-sm" onClick={() => { setTarget(a); setMsg('') }}><Handshake size={14} />Request collaboration</button>}</div></div></article>) })}</div>}
      </VerifyGate>
      <Modal open={!!target} onClose={() => setTarget(null)} title={`Collaborate with ${target?.display_name || ''}`}>
        <p className="mb-3 text-sm text-ink/60">Describe the workshop, exhibition or initiative you have in mind.</p><textarea className="input min-h-[120px]" aria-label="Message" maxLength={1000} value={msg} onChange={(e) => setMsg(e.target.value)} />
        <div className="mt-4 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setTarget(null)}>Cancel</button><button className="btn-primary" onClick={send}>Send request</button></div>
      </Modal>
    </div>
  )
}

export function Collaborations() {
  const { ngo } = useNgo()
  const res = useAsync(async () => { const c = await db.list('collaboration_requests', { eq: { ngo_id: ngo.id }, order: '-created_at' }); const a = c.length ? await db.list('artisan_profiles', { in: { id: c.map((x) => x.artisan_id) } }) : []; return { c, a } }, [ngo.id])
  return (
    <div>
      <PageHeader title="Collaborations" subtitle="Requests you have sent to artisans." actions={<Link to="/ngo/artisans" className="btn-outline">Discover artisans</Link>} />
      {res.loading ? <Skeleton className="h-32" /> : res.data.c.length === 0 ? <Empty icon={Handshake} title="No requests yet" action={<Link to="/ngo/artisans" className="btn-primary">Find artisans</Link>} /> : <Table rows={res.data.c} columns={[{ label: 'Artisan', render: (c) => res.data.a.find((x) => x.id === c.artisan_id)?.display_name }, { label: 'Message', render: (c) => <span className="line-clamp-2 max-w-xs">{c.message}</span> }, { label: 'Status', render: (c) => <StatusBadge status={c.status} /> }, { label: 'Response', render: (c) => c.response || '–' }, { label: 'Sent', render: (c) => timeAgo(c.created_at) }]} />}
    </div>
  )
}

export function CreateEvent() {
  const { ngo } = useNgo(); const { toast } = useUI(); const nav = useNavigate()
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(eventSchema), defaultValues: { type: 'workshop', capacity: 20, fee: 0 } })
  const type = watch('type')
  return (
    <div>
      <PageHeader title="Create an event" back="/ngo/events" subtitle="Workshops, exhibitions and cultural events are published immediately." />
      <VerifyGate>
        <form noValidate className="card-solid space-y-4 p-5 sm:p-7" onSubmit={handleSubmit(async (v) => {
          try {
            if (v.type === 'workshop') await db.insert('workshops', { ngo_id: ngo.id, title: v.title, description: v.description, craft: v.craft || null, location: v.location, starts_at: new Date(v.starts_at).toISOString(), capacity: v.capacity || null, fee: v.fee || 0, image_url: null, status: 'published' })
            else await db.insert('exhibitions', { ngo_id: ngo.id, title: v.title, description: v.description, venue: v.location, city: ngo.city || v.location, starts_on: v.starts_at.slice(0, 10), ends_on: v.ends_on || null, image_url: null, status: 'published' })
            toast.success('Event published'); nav('/ngo/events')
          } catch (e) { toast.error(e) } })}>
          <div className="flex gap-2">{['workshop', 'exhibition'].map((t) => <label key={t} className={`chip cursor-pointer capitalize ${type === t ? 'chip-active' : ''}`}><input type="radio" className="sr-only" value={t} {...register('type')} />{t}</label>)}</div>
          <Field label="Title" error={errors.title} {...register('title')} /><Field as="textarea" label="Description" error={errors.description} {...register('description')} />
          <div className="grid gap-4 sm:grid-cols-2"><Field label={type === 'workshop' ? 'Location' : 'Venue and city'} error={errors.location} {...register('location')} />
            <Field type={type === 'workshop' ? 'datetime-local' : 'date'} label={type === 'workshop' ? 'Starts at' : 'Starts on'} error={errors.starts_at} {...register('starts_at')} />
            {type === 'workshop' ? <><Field label="Craft" error={errors.craft} {...register('craft')} /><Field type="number" min="1" label="Capacity" error={errors.capacity} {...register('capacity')} /><Field type="number" min="0" label="Fee (₹, 0 for free)" error={errors.fee} {...register('fee')} /></> : <Field type="date" label="Ends on" error={errors.ends_on} {...register('ends_on')} />}</div>
          <div className="flex justify-end gap-2"><Link to="/ngo/events" className="btn-ghost">Cancel</Link><button className="btn-primary" disabled={isSubmitting}>Publish event</button></div>
        </form>
      </VerifyGate>
    </div>
  )
}

export function ManageEvents() {
  const { ngo } = useNgo(); const { toast, confirm } = useUI(); const [tab, setTab] = useState('workshop')
  const res = useAsync(async () => {
    const [w, x] = await Promise.all([db.list('workshops', { eq: { ngo_id: ngo.id }, order: '-starts_at' }), db.list('exhibitions', { eq: { ngo_id: ngo.id }, order: '-starts_on' })])
    const key = tab === 'workshop' ? 'workshop_id' : 'exhibition_id', ids = (tab === 'workshop' ? w : x).map((e) => e.id)
    const regs = ids.length ? await db.list('event_registrations', { in: { [key]: ids } }) : []
    return { w, x, regs }
  }, [ngo.id, tab])
  const list = tab === 'workshop' ? res.data?.w : res.data?.x
  const del = async (e) => { if (await confirm({ title: `Delete “${e.title}”?`, message: 'Registrations will be removed too.', confirmText: 'Delete', danger: true })) { await db.remove(tab === 'workshop' ? 'workshops' : 'exhibitions', e.id); res.reload() } }
  const cancel = async (e) => { await db.update(tab === 'workshop' ? 'workshops' : 'exhibitions', e.id, { status: e.status === 'cancelled' ? 'published' : 'cancelled' }); res.reload() }
  return (
    <div>
      <PageHeader title="Manage events" actions={<Link to="/ngo/events/new" className="btn-primary"><Plus size={16} />Create event</Link>} />
      <Tabs value={tab} onChange={setTab} className="mb-5" tabs={[{ value: 'workshop', label: 'Workshops' }, { value: 'exhibition', label: 'Exhibitions' }]} />
      {res.error ? <ErrorState error={res.error} retry={res.reload} /> : !list ? <Skeleton className="h-32" /> : list.length === 0 ? <Empty icon={Calendar} title="No events yet" /> : <Table rows={list} columns={[
        { label: 'Event', render: (e) => <div><p className="font-medium">{e.title}</p><p className="text-xs text-ink/50">{tab === 'workshop' ? dateTimeFmt(e.starts_at) : dateFmt(e.starts_on)} · {e.location || e.venue}</p></div> },
        { label: 'Status', render: (e) => <StatusBadge status={e.status} /> },
        { label: 'Registrations', render: (e) => { const n = res.data.regs.filter((r) => r[tab === 'workshop' ? 'workshop_id' : 'exhibition_id'] === e.id && r.status === 'registered').length; return <span className="tabular">{n}{e.capacity ? ` / ${e.capacity}` : ''}</span> } },
        { label: '', render: (e) => <div className="flex flex-wrap gap-1"><Link className="btn-outline btn-sm" to={`/ngo/events/${tab}/${e.id}/registrations`}>Participants</Link><button className="btn-ghost btn-sm" onClick={() => cancel(e)}>{e.status === 'cancelled' ? 'Reopen' : 'Cancel'}</button><button aria-label="Delete event" className="grid h-8 w-8 place-items-center rounded-full text-red-700 hover:bg-red-50" onClick={() => del(e)}><Trash2 size={15} /></button></div> },
      ]} />}
    </div>
  )
}

export function Registrations() {
  const { type, id } = useParams(); const key = type === 'workshop' ? 'workshop_id' : 'exhibition_id'
  const res = useAsync(async () => ({ ev: await db.get(type === 'workshop' ? 'workshops' : 'exhibitions', id), regs: await db.list('event_registrations', { eq: { [key]: id }, order: '-created_at' }) }), [id])
  if (res.loading) return <Skeleton className="h-40" />
  if (!res.data.ev) return <Empty title="Event not found" />
  const { ev, regs } = res.data
  return (
    <div>
      <PageHeader title={ev.title} subtitle={`${regs.filter((r) => r.status === 'registered').length} registered${ev.capacity ? ` of ${ev.capacity}` : ''}`} back="/ngo/events" actions={regs.length > 0 && <button className="btn-outline" onClick={() => downloadCSV(regs.map((r) => ({ name: r.attendee_name, phone: r.attendee_phone || '', status: r.status, registered_on: r.created_at.slice(0, 10) })), 'participants.csv')}><Download size={15} />Export CSV</button>} />
      <Table empty="No registrations yet." rows={regs} columns={[{ label: 'Name', key: 'attendee_name' }, { label: 'Phone', render: (r) => r.attendee_phone || '–' }, { label: 'Status', render: (r) => <StatusBadge status={r.status} /> }, { label: 'Registered', render: (r) => dateTimeFmt(r.created_at) }]} />
    </div>
  )
}

export function NgoAnnouncements() {
  const { user } = useAuth(); const { toast, confirm } = useUI(); const [t, setT] = useState(''); const [b, setB] = useState('')
  const res = useAsync(() => db.list('announcements', { eq: { author_id: user.id }, order: '-created_at' }), [user.id])
  const { ngo } = useNgo()
  const post = async () => { if (t.trim().length < 4 || b.trim().length < 10) return toast.error('Add a title and a short message'); try { await db.insert('announcements', { author_id: user.id, title: t.trim(), body: b.trim(), audience: 'all', is_pinned: false }); toast.success('Announcement published'); setT(''); setB(''); res.reload() } catch (e) { toast.error(e) } }
  return (
    <div className="space-y-6">
      <PageHeader title="Announcements" subtitle="Share news and community initiatives. They appear on the community page." />
      <VerifyGate><div className="card-solid space-y-3 p-5"><Field label="Title" value={t} onChange={(e) => setT(e.target.value)} maxLength={120} /><Field as="textarea" label="Message" value={b} onChange={(e) => setB(e.target.value)} className="" /><button className="btn-primary" onClick={post}><Megaphone size={15} />Publish</button></div></VerifyGate>
      <ul className="space-y-3">{(res.data || []).map((a) => <li key={a.id} className="card-solid flex justify-between gap-3 p-4"><div><p className="font-semibold">{a.title}</p><p className="text-sm text-ink/65">{a.body}</p><p className="text-xs text-ink/45">{timeAgo(a.created_at)}</p></div><button aria-label="Delete announcement" className="h-9 w-9 shrink-0 rounded-full text-red-700 hover:bg-red-50" onClick={async () => { if (await confirm({ title: 'Delete announcement?', danger: true, confirmText: 'Delete' })) { await db.remove('announcements', a.id); res.reload() } }}><Trash2 size={15} className="mx-auto" /></button></li>)}</ul>
    </div>
  )
}
