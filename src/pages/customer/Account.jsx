import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Bell, Calendar, CheckCheck, MapPin, Pencil, Plus, Trash2, Star } from 'lucide-react'
import { Avatar, CraftArt } from '../../components/Art'
import { Badge, Empty, ErrorState, Field, ImagePicker, Modal, PageHeader, Skeleton, StateOptions, Tabs } from '../../components/ui'
import { AddressForm } from './Shopping'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { useUI } from '../../context/UIContext'
import { db } from '../../lib/db'
import { markNotificationsRead, registerForEvent, uploadFile } from '../../services/api'
import { profileSchema } from '../../lib/validation'
import { dateFmt, dateTimeFmt, inr, timeAgo } from '../../lib/format'

export function Account() {
  const { user, profile, updateProfile, role } = useAuth(); const { toast, confirm } = useUI()
  const [tab, setTab] = useState('profile'); const [files, setFiles] = useState([]); const [edit, setEdit] = useState(null)
  const addrs = useAsync(() => db.list('addresses', { eq: { user_id: user.id } }), [user.id])
  const follows = useAsync(async () => {
    const f = await db.list('artisan_followers', { eq: { follower_id: user.id } })
    return f.length ? db.list('artisan_profiles', { in: { id: f.map((x) => x.artisan_id) } }) : []
  }, [user.id])
  const { register, handleSubmit, formState: { errors, isSubmitting, isDirty } } = useForm({ resolver: zodResolver(profileSchema), values: { full_name: profile?.full_name || '', phone: profile?.phone || '', city: profile?.city || '', state: profile?.state || '' } })

  const save = async (v) => {
    try {
      const patch = { ...v, phone: v.phone || null }
      if (files[0]) patch.avatar_url = (await uploadFile('avatars', files[0], user.id)).url
      await updateProfile(patch); setFiles([]); toast.success('Profile updated')
    } catch (e) { toast.error(e) }
  }
  const del = async (a) => { if (await confirm({ title: 'Delete this address?', confirmText: 'Delete', danger: true })) { await db.remove('addresses', a.id); addrs.reload() } }
  const makeDefault = async (a) => { for (const x of addrs.data) if (x.is_default && x.id !== a.id) await db.update('addresses', x.id, { is_default: false }); await db.update('addresses', a.id, { is_default: true }); addrs.reload() }

  return (
    <div className="container-x max-w-4xl py-6 md:py-10">
      <PageHeader title="My account" subtitle={`${profile?.email || user.email} · ${role}`} />
      <Tabs value={tab} onChange={setTab} className="mb-6" tabs={[{ value: 'profile', label: 'Profile' }, { value: 'addresses', label: 'Addresses' }, { value: 'following', label: 'Following' }]} />
      {tab === 'profile' && (
        <form onSubmit={handleSubmit(save)} className="card-solid space-y-5 p-5 sm:p-7" noValidate>
          <div className="flex items-center gap-4"><Avatar name={profile?.full_name || 'U'} url={profile?.avatar_url} size={72} /><div><p className="mb-1 text-sm font-medium">Profile photo</p><ImagePicker files={files} setFiles={setFiles} label="Upload" maxMB={2} /></div></div>
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Full name" error={errors.full_name} {...register('full_name')} /><Field label="Mobile number" inputMode="numeric" maxLength={10} error={errors.phone} {...register('phone')} /><Field label="City" error={errors.city} {...register('city')} /><Field as="select" label="State" error={errors.state} {...register('state')}><StateOptions /></Field></div>
          <div className="flex justify-end"><button className="btn-primary" disabled={isSubmitting || (!isDirty && !files.length)}>Save changes</button></div>
        </form>)}
      {tab === 'addresses' && (
        addrs.loading ? <Skeleton className="h-32" /> : <div className="space-y-3">
          {(addrs.data || []).length === 0 && <Empty icon={MapPin} title="No saved addresses" text="Add an address to check out faster." />}
          {(addrs.data || []).map((a) => (
            <div key={a.id} className="card-solid flex items-start justify-between gap-3 p-4 text-sm"><div><p className="flex items-center gap-2 font-semibold">{a.label}{a.is_default && <Badge tone="green">Default</Badge>}</p><p className="mt-1 text-ink/70">{a.full_name}, {a.line1}{a.line2 ? ', ' + a.line2 : ''}, {a.city}, {a.state} - {a.pincode} · {a.phone}</p></div>
              <div className="flex shrink-0 gap-1">{!a.is_default && <button className="btn-ghost btn-sm" onClick={() => makeDefault(a)}>Make default</button>}<button aria-label="Delete address" className="grid h-9 w-9 place-items-center rounded-full text-red-700 hover:bg-red-50" onClick={() => del(a)}><Trash2 size={16} /></button></div></div>))}
          <button className="btn-outline" onClick={() => setEdit(true)}><Plus size={16} />Add address</button>
          <Modal open={!!edit} onClose={() => setEdit(null)} title="New address" wide><AddressForm onCancel={() => setEdit(null)} onSaved={() => { setEdit(null); addrs.reload() }} /></Modal>
        </div>)}
      {tab === 'following' && (follows.loading ? <Skeleton className="h-32" /> : (follows.data || []).length === 0 ? <Empty icon={Star} title="You are not following anyone yet" text="Follow artisans to keep up with their work." action={<Link to="/artisans" className="btn-primary">Find artisans</Link>} /> :
        <ul className="grid gap-3 sm:grid-cols-2">{follows.data.map((a) => <li key={a.id}><Link to={`/artisans/${a.id}`} className="card-solid flex items-center gap-3 p-4 hover:shadow-lift"><Avatar name={a.display_name} url={a.avatar_url} size={48} arch /><div><p className="font-serif text-xl font-semibold text-terracotta">{a.display_name}</p><p className="text-xs text-ink/55">{a.craft}</p></div></Link></li>)}</ul>)}
    </div>
  )
}

export function Notifications() {
  const { user } = useAuth()
  const res = useAsync(() => db.list('notifications', { eq: { user_id: user.id }, order: '-created_at' }), [user.id])
  const unread = (res.data || []).filter((n) => !n.is_read)
  return (
    <div className="container-x max-w-3xl py-6 md:py-10">
      <PageHeader title="Notifications" actions={unread.length > 0 && <button className="btn-outline btn-sm" onClick={async () => { await markNotificationsRead(res.data); res.reload() }}><CheckCheck size={15} />Mark all read</button>} />
      {res.error ? <ErrorState error={res.error} retry={res.reload} /> : res.loading ? <Skeleton className="h-40" /> : (res.data || []).length === 0 ? <Empty icon={Bell} title="You are all caught up" text="Order updates and announcements will appear here." /> :
        <ul className="space-y-2">{res.data.map((n) => {
          const body = <><div className="flex items-start justify-between gap-3"><p className="font-semibold">{n.title}</p><span className="shrink-0 text-xs text-ink/45">{timeAgo(n.created_at)}</span></div><p className="mt-0.5 text-sm text-ink/70">{n.body}</p></>
          const cls = `block rounded-2xl border p-4 transition ${n.is_read ? 'border-sand bg-white/60' : 'border-gold/50 bg-gold-50'}`
          const click = async () => { if (!n.is_read) { await db.update('notifications', n.id, { is_read: true }); res.reload() } }
          return <li key={n.id}>{n.link ? <Link to={n.link} onClick={click} className={cls}>{body}</Link> : <button className={`${cls} w-full text-left`} onClick={click}>{body}</button>}</li> })}</ul>}
    </div>
  )
}

/* Public events page: workshops & exhibitions, with registration */
export function Events() {
  const { user, profile } = useAuth(); const { toast } = useUI()
  const [tab, setTab] = useState('workshop'); const [target, setTarget] = useState(null)
  const res = useAsync(async () => {
    const [w, x, ngos, regs] = await Promise.all([db.list('workshops', { eq: { status: 'published' }, order: 'starts_at' }), db.list('exhibitions', { eq: { status: 'published' }, order: 'starts_on' }), db.list('ngo_profiles', {}), user ? db.list('event_registrations', { eq: { user_id: user.id, status: 'registered' } }) : Promise.resolve([])])
    return { w, x, ngoMap: Object.fromEntries(ngos.map((n) => [n.id, n])), regs }
  }, [user?.id])
  const [form, setForm] = useState({ name: '', phone: '' })
  const list = tab === 'workshop' ? res.data?.w : res.data?.x
  const reg = (e) => res.data.regs.some((r) => r[tab === 'workshop' ? 'workshop_id' : 'exhibition_id'] === e.id)
  const submit = async () => {
    if (form.name.trim().length < 2) return toast.error('Please enter your name')
    if (form.phone && !/^[6-9]\d{9}$/.test(form.phone)) return toast.error('Enter a valid 10-digit mobile number')
    try { await registerForEvent({ type: tab, event: target, user, name: form.name.trim(), phone: form.phone }); toast.success('You are registered. See you there!'); setTarget(null); res.reload() } catch (e) { toast.error(e) }
  }
  return (
    <div className="container-x py-6 md:py-10">
      <PageHeader title="Workshops & exhibitions" subtitle="Learn a craft hands-on or meet artisans in person. Hosted by verified NGOs." />
      <Tabs value={tab} onChange={setTab} className="mb-6" tabs={[{ value: 'workshop', label: 'Workshops' }, { value: 'exhibition', label: 'Exhibitions' }]} />
      {res.error ? <ErrorState error={res.error} retry={res.reload} /> : res.loading ? <Skeleton className="h-40" /> : (list || []).length === 0 ? <Empty icon={Calendar} title="Nothing scheduled right now" text="Check back soon for new events." /> :
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{list.map((e) => (
          <article key={e.id} className="card-solid overflow-hidden">
            <div className="h-36"><CraftArt kind={tab === 'workshop' ? 'pot' : 'cloth'} seed={e.id} className="h-full w-full" /></div>
            <div className="p-5"><p className="text-xs text-ink/50">{res.data.ngoMap[e.ngo_id]?.org_name}</p><h3 className="mt-0.5 font-serif text-2xl font-semibold leading-tight text-terracotta">{e.title}</h3>
              <p className="mt-2 line-clamp-3 text-sm text-ink/65">{e.description}</p>
              <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink/60"><span className="inline-flex items-center gap-1"><Calendar size={12} />{tab === 'workshop' ? dateTimeFmt(e.starts_at) : `${dateFmt(e.starts_on)}${e.ends_on ? ' – ' + dateFmt(e.ends_on) : ''}`}</span><span className="inline-flex items-center gap-1"><MapPin size={12} />{e.location || `${e.venue}, ${e.city}`}</span>{tab === 'workshop' && <span className="font-semibold text-forest">{e.fee > 0 ? inr(e.fee) : 'Free'}</span>}</p>
              <div className="mt-4">{reg(e) ? <Badge tone="green">You are registered</Badge> : <button className="btn-primary btn-sm" onClick={() => user ? (setTarget(e), setForm({ name: profile?.full_name || '', phone: profile?.phone || '' })) : toast.info('Please sign in to register')}>Register</button>}</div></div>
          </article>))}</div>}
      <Modal open={!!target} onClose={() => setTarget(null)} title={`Register: ${target?.title || ''}`}>
        <div className="space-y-3"><div><label className="label" htmlFor="rn">Your name</label><input id="rn" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div><div><label className="label" htmlFor="rp">Mobile (optional)</label><input id="rp" className="input" inputMode="numeric" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div></div>
        <div className="mt-5 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setTarget(null)}>Cancel</button><button className="btn-primary" onClick={submit}>Confirm registration</button></div>
      </Modal>
    </div>
  )
}
