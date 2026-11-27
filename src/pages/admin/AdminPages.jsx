import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts'
import { Download, Eye, EyeOff, FileText, IndianRupee, Megaphone, Pin, Plus, ShieldCheck, ShoppingBag, Store, Trash2, Users, Package, Handshake, MessageSquareWarning, CheckCircle2, XCircle } from 'lucide-react'
import { Avatar, ProductImage } from '../../components/Art'
import { Badge, Empty, ErrorState, Field, Modal, PageHeader, Skeleton, Stat, StatusBadge, Table, Tabs } from '../../components/ui'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { useUI } from '../../context/UIContext'
import { db } from '../../lib/db'
import { isLive } from '../../lib/supabase'
import { decideVerification, documentUrl, getSettings, moderateProduct, saveSettings, setOrderStatus, setReviewStatus, invalidateCatalog } from '../../services/api'
import { dateFmt, dateTimeFmt, downloadCSV, groupBy, inr, monthKey, NEXT_STATUS, ORDER_STATUSES, orderNo, slugify, timeAgo } from '../../lib/format'

const COLORS = ['#783D2D', '#C18A4A', '#344B3A', '#B2705A', '#CBA77A', '#5B7A63']

function useAdminData() {
  return useAsync(async () => {
    const [profiles, roles, artisans, ngos, products, orders, reviews, complaints, verA, verN] = await Promise.all([
      db.list('profiles', {}), db.list('user_roles', {}), db.list('artisan_profiles', {}), db.list('ngo_profiles', {}), db.list('products', {}),
      db.list('orders', { order: '-created_at' }), db.list('reviews', { order: '-created_at' }), db.list('complaints', { order: '-created_at' }),
      db.list('artisan_verifications', { order: '-created_at' }), db.list('ngo_verifications', { order: '-created_at' })])
    return { profiles, roles, artisans, ngos, products, orders, reviews, complaints, verA, verN }
  }, [])
}
const roleOf = (roles, id) => ['admin', 'ngo', 'artisan', 'customer'].find((r) => roles.some((x) => x.user_id === id && x.role === r)) || 'customer'

/* ---------- Dashboard ---------- */
export function AdminHome() {
  const res = useAdminData(); const d = res.data
  if (res.error) return <ErrorState error={res.error} retry={res.reload} />
  if (!d) return <Skeleton className="h-64" />
  const pendingVer = d.verA.filter((v) => v.status === 'pending').length + d.verN.filter((v) => v.status === 'pending').length
  const pendingProd = d.products.filter((p) => p.status === 'pending').length
  const sales = d.orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total), 0)
  const byMonth = {}; d.orders.filter((o) => o.status !== 'cancelled').forEach((o) => { const k = monthKey(o.created_at); byMonth[k] = (byMonth[k] || 0) + Number(o.total) })
  const chart = Object.entries(byMonth).map(([name, sales]) => ({ name, sales }))
  return (
    <div className="space-y-6">
      <PageHeader title="Admin dashboard" subtitle="Platform activity at a glance." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Users} label="Users" value={d.profiles.length} sub={`${d.artisans.length} artisans · ${d.ngos.length} NGOs`} /><Stat icon={ShoppingBag} label="Orders" value={d.orders.length} tone="gold" /><Stat icon={IndianRupee} label="Gross sales" value={inr(sales)} tone="forest" /><Stat icon={Package} label="Products" value={d.products.length} />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {[[ShieldCheck, 'Pending verifications', pendingVer, '/admin/verifications'], [Package, 'Products awaiting review', pendingProd, '/admin/products'], [MessageSquareWarning, 'Open complaints', d.complaints.filter((c) => c.status !== 'resolved').length, '/admin/complaints']].map(([I, l, n, to]) => (
          <Link key={l} to={to} className="card-solid flex items-center justify-between p-5 transition hover:shadow-lift"><div><p className="text-sm text-ink/60">{l}</p><p className="font-serif text-4xl font-semibold text-terracotta">{n}</p></div><I className={n > 0 ? 'text-gold-700' : 'text-ink/30'} size={30} /></Link>))}
      </div>
      <section className="card-solid p-5"><h2 className="mb-3 font-serif text-2xl font-semibold text-terracotta">Sales overview</h2>{chart.length ? <div className="h-64"><ResponsiveContainer><LineChart data={chart}><CartesianGrid strokeDasharray="3 3" stroke="#E9D8BE" /><XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} tickFormatter={(v) => '₹' + v} /><Tooltip formatter={(v) => inr(v)} /><Line type="monotone" dataKey="sales" stroke="#783D2D" strokeWidth={3} dot={{ r: 4 }} /></LineChart></ResponsiveContainer></div> : <p className="text-sm text-ink/55">No sales yet.</p>}</section>
    </div>
  )
}

/* ---------- Users ---------- */
export function AdminUsers() {
  const res = useAdminData(); const [role, setRole] = useState('all'); const [q, setQ] = useState('')
  if (res.error) return <ErrorState error={res.error} retry={res.reload} />
  if (!res.data) return <Skeleton className="h-64" />
  const d = res.data
  const rows = d.profiles.map((p) => ({ ...p, role: roleOf(d.roles, p.id), a: d.artisans.find((x) => x.id === p.id), n: d.ngos.find((x) => x.id === p.id), orders: d.orders.filter((o) => o.customer_id === p.id).length }))
    .filter((r) => (role === 'all' || r.role === role) && (!q || `${r.full_name} ${r.email}`.toLowerCase().includes(q.toLowerCase())))
  return (
    <div>
      <PageHeader title="User management" subtitle="Roles are assigned by the database and cannot be changed from the app. Promote administrators with SQL (see README)." actions={<button className="btn-outline" onClick={() => downloadCSV(rows.map((r) => ({ name: r.full_name, email: r.email, role: r.role, city: r.city, state: r.state, joined: (r.created_at || '').slice(0, 10) })), 'users.csv')}><Download size={15} />Export</button>} />
      <div className="mb-4 flex flex-wrap gap-3"><Tabs value={role} onChange={setRole} tabs={['all', 'customer', 'artisan', 'ngo', 'admin']} className="flex-1" /><input className="input !w-56" placeholder="Search name or email" aria-label="Search users" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <Table rows={rows} columns={[{ label: 'User', render: (r) => <div className="flex items-center gap-3"><Avatar name={r.full_name || '?'} size={34} /><div><p className="font-medium">{r.full_name || '(no name)'}</p><p className="text-xs text-ink/50">{r.email}</p></div></div> }, { label: 'Role', render: (r) => <Badge tone={r.role === 'admin' ? 'gold' : r.role === 'customer' ? 'gray' : 'terracotta'} className="capitalize">{r.role}</Badge> }, { label: 'Status', render: (r) => r.a ? <StatusBadge status={r.a.verification_status} /> : r.n ? <StatusBadge status={r.n.verification_status} /> : r.role === 'customer' ? `${r.orders} orders` : '–' }, { label: 'Location', render: (r) => [r.city, r.state].filter(Boolean).join(', ') || '–' }, { label: 'Joined', render: (r) => dateFmt(r.created_at) }]} />
    </div>
  )
}

/* ---------- Verifications ---------- */
export function AdminVerifications() {
  const res = useAdminData(); const { toast } = useUI(); const [tab, setTab] = useState('artisan'); const [filter, setFilter] = useState('pending'); const [sel, setSel] = useState(null); const [note, setNote] = useState('')
  if (res.error) return <ErrorState error={res.error} retry={res.reload} />
  if (!res.data) return <Skeleton className="h-64" />
  const d = res.data
  const list = (tab === 'artisan' ? d.verA : d.verN).filter((v) => filter === 'all' || v.status === filter)
  const owner = (v) => tab === 'artisan' ? d.artisans.find((a) => a.id === v.artisan_id) : d.ngos.find((n) => n.id === v.ngo_id)
  const open = async (v) => { try { const url = await documentUrl(v.document_path); if (url) window.open(url, '_blank', 'noopener'); else toast.info('Sample document (no file in demo mode)') } catch (e) { toast.error(e) } }
  const decide = async (status) => { try { await decideVerification(tab, sel, status, note); toast.success(`Marked ${status}`); setSel(null); setNote(''); res.reload() } catch (e) { toast.error(e) } }
  return (
    <div>
      <PageHeader title="Verification requests" subtitle="Review identity and registration documents before approving." />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'artisan', label: `Artisans (${d.verA.filter((v) => v.status === 'pending').length})` }, { value: 'ngo', label: `NGOs (${d.verN.filter((v) => v.status === 'pending').length})` }]} />
      <div className="my-4 flex gap-2">{['pending', 'approved', 'rejected', 'all'].map((f) => <button key={f} onClick={() => setFilter(f)} className={`chip capitalize ${filter === f ? 'chip-active' : ''}`}>{f}</button>)}</div>
      {list.length === 0 ? <Empty icon={CheckCircle2} title="Nothing to review" /> : <Table rows={list} columns={[
        { label: tab === 'artisan' ? 'Artisan' : 'Organisation', render: (v) => { const o = owner(v); return <div><p className="font-medium">{o?.display_name || o?.org_name || 'Unknown'}</p><p className="text-xs text-ink/50">{o?.craft || o?.registration_number} · {o?.state}</p></div> } },
        { label: 'Document', render: (v) => <button className="link inline-flex items-center gap-1 text-sm" onClick={() => open(v)}><FileText size={14} />{v.doc_type}</button> }, { label: 'Note', render: (v) => v.note || '–' },
        { label: 'Submitted', render: (v) => timeAgo(v.created_at) }, { label: 'Status', render: (v) => <StatusBadge status={v.status} /> },
        { label: '', render: (v) => v.status === 'pending' ? <button className="btn-primary btn-sm" onClick={() => { setSel(v); setNote('') }}>Review</button> : <span className="text-xs text-ink/45">{v.admin_note}</span> }]} />}
      <Modal open={!!sel} onClose={() => setSel(null)} title="Review verification">
        <p className="mb-3 text-sm text-ink/65">Check the document matches the applicant. Add a note (required when rejecting).</p>
        <textarea className="input min-h-[90px]" aria-label="Reviewer note" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="mt-4 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setSel(null)}>Cancel</button><button className="btn-danger" onClick={() => note.trim() ? decide('rejected') : toast.error('Add a note explaining the rejection')}><XCircle size={15} />Reject</button><button className="btn-forest" onClick={() => decide('approved')}><CheckCircle2 size={15} />Approve</button></div>
      </Modal>
    </div>
  )
}

/* ---------- Product moderation ---------- */
export function AdminProducts() {
  const res = useAdminData(); const { toast } = useUI(); const [tab, setTab] = useState('pending'); const [sel, setSel] = useState(null); const [note, setNote] = useState('')
  if (res.error) return <ErrorState error={res.error} retry={res.reload} />
  if (!res.data) return <Skeleton className="h-64" />
  const d = res.data
  const rows = d.products.filter((p) => tab === 'all' || p.status === tab)
  const decide = async (status) => { try { await moderateProduct(sel, status, note); toast.success(`Product ${status}`); setSel(null); setNote(''); res.reload() } catch (e) { toast.error(e) } }
  return (
    <div>
      <PageHeader title="Product moderation" subtitle="Approve authentic, accurately described handmade products." />
      <Tabs value={tab} onChange={setTab} className="mb-4" tabs={[{ value: 'pending', label: `Pending (${d.products.filter((p) => p.status === 'pending').length})` }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }, { value: 'all', label: 'All' }]} />
      <Table empty="No products in this view." rows={rows} columns={[
        { label: 'Product', render: (p) => <div className="flex items-center gap-3"><div className="h-12 w-12 overflow-hidden rounded-lg bg-sand"><ProductImage product={{ ...p, images: [] }} /></div><div><p className="font-medium">{p.name}</p><p className="line-clamp-1 max-w-xs text-xs text-ink/50">{p.description}</p></div></div> },
        { label: 'Artisan', render: (p) => d.artisans.find((a) => a.id === p.artisan_id)?.display_name }, { label: 'Price', render: (p) => <span className="tabular">{inr(p.price)}</span> }, { label: 'Status', render: (p) => <StatusBadge status={p.status} /> },
        { label: '', render: (p) => <button className="btn-outline btn-sm" onClick={() => { setSel(p); setNote(p.moderation_note || '') }}>Review</button> }]} />
      <Modal open={!!sel} onClose={() => setSel(null)} title={sel?.name || ''} wide>
        {sel && <><p className="text-sm text-ink/75">{sel.description}</p><p className="mt-2 text-sm"><strong>{inr(sel.price)}</strong> · stock {sel.stock} · {sel.craft_origin || 'origin not stated'}</p>
          <textarea className="input mt-4 min-h-[80px]" aria-label="Moderation note" placeholder="Note to the artisan (required when rejecting)" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="mt-4 flex justify-end gap-2"><button className="btn-danger" onClick={() => note.trim() ? decide('rejected') : toast.error('Add a note explaining the rejection')}>Reject</button><button className="btn-forest" onClick={() => decide('approved')}>Approve</button></div></>}
      </Modal>
    </div>
  )
}

/* ---------- Orders ---------- */

/* ---------- Orders ---------- */
export function AdminOrders() {
  const res = useAdminData()
  const { toast, confirm } = useUI()
  const [tab, setTab] = useState('all')

  if (res.error) return <ErrorState error={res.error} retry={res.reload} />
  if (!res.data) return <Skeleton className="h-64" />

  const d = res.data
  const rows = d.orders.filter((o) => tab === 'all' || o.status === tab)

  const nextStatus = {
    pending: 'confirmed',
    confirmed: 'processing',
    processing: 'shipped',
    shipped: 'delivered',
  }

  const updateStatus = async (o, status) => {
    try {
      await setOrderStatus(o.id, status, `Updated by admin to ${status}`)
      toast.success(`Order ${status}`)
      res.reload()
    } catch (e) {
      toast.error(e)
    }
  }

  const cancel = async (o) => {
    if (await confirm({
      title: `Cancel ${orderNo(o.id)}?`,
      message: 'Stock is restored and the customer is notified.',
      confirmText: 'Cancel order',
      danger: true
    })) {
      try {
        await setOrderStatus(o.id, 'cancelled', 'Cancelled by admin')
        toast.success('Order cancelled')
        res.reload()
      } catch (e) {
        toast.error(e)
      }
    }
  }

  return (
    <div>
      <PageHeader
        title="Orders"
        actions={
          <button
            className="btn-outline"
            onClick={() => downloadCSV(
              d.orders.map((o) => ({
                order: orderNo(o.id),
                date: o.created_at.slice(0, 10),
                status: o.status,
                total: o.total,
                payment: o.payment_method,
                city: o.shipping_address?.city
              })),
              'orders.csv'
            )}
          >
            <Download size={15} />Export
          </button>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        className="mb-4"
        tabs={['all', ...ORDER_STATUSES]}
      />

      <Table
        rows={rows}
        columns={[
          {
            label: 'Order',
            render: (o) => (
              <div>
                <p className="font-medium">{orderNo(o.id)}</p>
                <p className="text-xs text-ink/50">
                  {dateTimeFmt(o.created_at)}
                </p>
              </div>
            )
          },
          {
            label: 'Customer',
            render: (o) =>
              d.profiles.find((p) => p.id === o.customer_id)?.full_name
          },
          {
            label: 'Artisan',
            render: (o) =>
              d.artisans.find((a) => a.id === o.artisan_id)?.display_name
          },
          {
            label: 'Total',
            render: (o) => (
              <span className="tabular">{inr(o.total)}</span>
            )
          },
          {
            label: 'Payment',
            render: (o) =>
              o.payment_method === 'cod' ? 'COD' : 'Test'
          },
          {
            label: 'Status',
            render: (o) => <StatusBadge status={o.status} />
          },
          {
            label: 'Actions',
            render: (o) => (
              <div className="flex flex-wrap gap-2">
                {nextStatus[o.status] && (
                  <button
                    className="btn-forest btn-sm"
                    onClick={() => updateStatus(o, nextStatus[o.status])}
                  >
                    Mark {nextStatus[o.status]}
                  </button>
                )}

                {!['delivered', 'cancelled'].includes(o.status) && (
                  <button
                    className="btn-ghost btn-sm !text-red-700"
                    onClick={() => cancel(o)}
                  >
                    Cancel
                  </button>
                )}
              </div>
            )
          }
        ]}
      />
    </div>
  )
}

/* ---------- Reviews ---------- */
export function AdminReviews() {
  const res = useAdminData(); const { toast } = useUI()
  if (res.error) return <ErrorState error={res.error} retry={res.reload} />
  if (!res.data) return <Skeleton className="h-64" />
  const d = res.data
  const toggle = async (r) => { try { await setReviewStatus(r, r.status === 'visible' ? 'hidden' : 'visible'); res.reload() } catch (e) { toast.error(e) } }
  return (
    <div><PageHeader title="Review moderation" subtitle="Hide reviews that are abusive, fake or off-topic." />
      <Table empty="No reviews yet." rows={d.reviews} columns={[{ label: 'Review', render: (r) => <div className="max-w-md"><p className="font-medium">{r.reviewer_name} · {'★'.repeat(r.rating)}</p><p className="text-sm text-ink/70">{r.comment}</p></div> }, { label: 'Product', render: (r) => d.products.find((p) => p.id === r.product_id)?.name }, { label: 'Status', render: (r) => <StatusBadge status={r.status} /> }, { label: '', render: (r) => <button className="btn-outline btn-sm" onClick={() => toggle(r)}>{r.status === 'visible' ? <><EyeOff size={14} />Hide</> : <><Eye size={14} />Show</>}</button> }]} /></div>
  )
}

/* ---------- Complaints ---------- */
export function AdminComplaints() {
  const res = useAdminData(); const { toast } = useUI(); const [sel, setSel] = useState(null); const [resp, setResp] = useState('')
  if (res.error) return <ErrorState error={res.error} retry={res.reload} />
  if (!res.data) return <Skeleton className="h-64" />
  const d = res.data
  const save = async (status) => { try { await db.update('complaints', sel.id, { status, admin_response: resp || null }); toast.success('Updated'); setSel(null); res.reload() } catch (e) { toast.error(e) } }
  return (
    <div><PageHeader title="Complaints" subtitle="Customer reports about orders and the platform." />
      <Table empty="No complaints." rows={d.complaints} columns={[{ label: 'Complaint', render: (c) => <div className="max-w-md"><p className="font-medium">{c.subject}</p><p className="text-sm text-ink/70">{c.body}</p></div> }, { label: 'From', render: (c) => d.profiles.find((p) => p.id === c.user_id)?.full_name }, { label: 'Order', render: (c) => c.order_id ? orderNo(c.order_id) : '–' }, { label: 'Status', render: (c) => <StatusBadge status={c.status} /> }, { label: '', render: (c) => <button className="btn-outline btn-sm" onClick={() => { setSel(c); setResp(c.admin_response || '') }}>Respond</button> }]} />
      <Modal open={!!sel} onClose={() => setSel(null)} title="Respond to complaint">{sel && <><p className="text-sm text-ink/75">{sel.body}</p><textarea className="input mt-3 min-h-[100px]" aria-label="Response" value={resp} onChange={(e) => setResp(e.target.value)} /><div className="mt-4 flex justify-end gap-2"><button className="btn-ghost" onClick={() => save('in_review')}>Mark in review</button><button className="btn-forest" onClick={() => save('resolved')}>Resolve</button></div></>}</Modal></div>
  )
}

/* ---------- Events ---------- */
export function AdminEvents() {
  const { toast, confirm } = useUI(); const [tab, setTab] = useState('workshops')
  const res = useAsync(async () => ({ list: await db.list(tab, { order: '-created_at' }), ngos: await db.list('ngo_profiles', {}) }), [tab])
  const set = async (e, status) => { await db.update(tab, e.id, { status }); res.reload() }
  const del = async (e) => { if (await confirm({ title: 'Delete this event?', danger: true, confirmText: 'Delete' })) { try { await db.remove(tab, e.id); res.reload() } catch (er) { toast.error(er) } } }
  return (
    <div><PageHeader title="Workshops & events" subtitle="Moderate events published by NGOs." />
      <Tabs value={tab} onChange={setTab} className="mb-4" tabs={[{ value: 'workshops', label: 'Workshops' }, { value: 'exhibitions', label: 'Exhibitions' }]} />
      {!res.data ? <Skeleton className="h-40" /> : <Table empty="No events." rows={res.data.list} columns={[{ label: 'Event', render: (e) => <div><p className="font-medium">{e.title}</p><p className="text-xs text-ink/50">{res.data.ngos.find((n) => n.id === e.ngo_id)?.org_name}</p></div> }, { label: 'When', render: (e) => dateFmt(e.starts_at || e.starts_on) }, { label: 'Status', render: (e) => <StatusBadge status={e.status} /> }, { label: '', render: (e) => <div className="flex gap-1"><button className="btn-ghost btn-sm" onClick={() => set(e, e.status === 'published' ? 'cancelled' : 'published')}>{e.status === 'published' ? 'Cancel' : 'Re-publish'}</button><button aria-label="Delete" className="h-8 w-8 rounded-full text-red-700 hover:bg-red-50" onClick={() => del(e)}><Trash2 size={15} className="mx-auto" /></button></div> }]} />}</div>
  )
}

/* ---------- Announcements ---------- */
export function AdminAnnouncements() {
  const { user } = useAuth(); const { toast, confirm } = useUI(); const [f, setF] = useState({ title: '', body: '', audience: 'all', is_pinned: false })
  const res = useAsync(() => db.list('announcements', { order: '-created_at' }), [])
  const post = async () => { if (f.title.trim().length < 4 || f.body.trim().length < 10) return toast.error('Add a title and message'); try { await db.insert('announcements', { ...f, author_id: user.id }); toast.success('Published'); setF({ title: '', body: '', audience: 'all', is_pinned: false }); res.reload() } catch (e) { toast.error(e) } }
  return (
    <div className="space-y-6"><PageHeader title="Announcements" subtitle="Platform-wide notices shown in the community feed." />
      <div className="card-solid space-y-3 p-5"><Field label="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /><Field as="textarea" label="Message" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} className="" />
        <div className="flex flex-wrap items-center gap-4"><select aria-label="Audience" className="input !w-auto" value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })}>{['all', 'customers', 'artisans', 'ngos'].map((a) => <option key={a}>{a}</option>)}</select><label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-terracotta" checked={f.is_pinned} onChange={(e) => setF({ ...f, is_pinned: e.target.checked })} />Pin to top</label><button className="btn-primary ml-auto" onClick={post}><Megaphone size={15} />Publish</button></div></div>
      <ul className="space-y-3">{(res.data || []).map((a) => <li key={a.id} className="card-solid flex justify-between gap-3 p-4"><div><p className="flex items-center gap-2 font-semibold">{a.is_pinned && <Pin size={13} />}{a.title}<Badge>{a.audience}</Badge></p><p className="text-sm text-ink/65">{a.body}</p><p className="text-xs text-ink/45">{timeAgo(a.created_at)}</p></div><button aria-label="Delete" className="h-9 w-9 shrink-0 rounded-full text-red-700 hover:bg-red-50" onClick={async () => { if (await confirm({ title: 'Delete announcement?', danger: true, confirmText: 'Delete' })) { await db.remove('announcements', a.id); res.reload() } }}><Trash2 size={15} className="mx-auto" /></button></li>)}</ul></div>
  )
}

/* ---------- Analytics & reports ---------- */
export function AdminAnalytics() {
  const res = useAdminData(); const d = res.data
  const calc = useMemo(() => {
    if (!d) return null
    const live = d.orders.filter((o) => o.status !== 'cancelled'), m = {}, u = {}, st = {}, cat = {}
    live.forEach((o) => { const k = monthKey(o.created_at); m[k] = (m[k] || 0) + Number(o.total) })
    d.profiles.forEach((p) => { const k = monthKey(p.created_at || Date.now()); u[k] = (u[k] || 0) + 1 })
    live.forEach((o) => { const s = o.shipping_address?.state || 'Unknown'; st[s] = (st[s] || 0) + Number(o.total) })
    d.products.forEach((p) => { cat[p.category_id] = (cat[p.category_id] || 0) + p.sold_count })
    return { sales: Object.entries(m).map(([name, sales]) => ({ name, sales })), users: Object.entries(u).map(([name, users]) => ({ name, users })), states: Object.entries(st).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, sales]) => ({ name, sales })), status: Object.entries(groupBy(d.orders, (o) => o.status)).map(([name, v]) => ({ name, value: v.length })), top: [...d.products].sort((a, b) => b.sold_count - a.sold_count).slice(0, 5).map((p) => ({ name: p.name.length > 20 ? p.name.slice(0, 19) + '…' : p.name, units: p.sold_count })) }
  }, [d])
  if (res.error) return <ErrorState error={res.error} retry={res.reload} />
  if (!calc) return <Skeleton className="h-64" />
  const reports = [
    ['Orders', () => downloadCSV(d.orders.map((o) => ({ order: orderNo(o.id), date: o.created_at.slice(0, 10), status: o.status, subtotal: o.subtotal, shipping: o.shipping_fee, total: o.total, payment: o.payment_method })), 'report-orders.csv')],
    ['Products', () => downloadCSV(d.products.map((p) => ({ name: p.name, price: p.price, stock: p.stock, status: p.status, sold: p.sold_count, views: p.view_count, rating: p.rating_avg })), 'report-products.csv')],
    ['Artisans', () => downloadCSV(d.artisans.map((a) => ({ name: a.display_name, craft: a.craft, state: a.state, verification: a.verification_status, followers: a.follower_count, rating: a.rating_avg })), 'report-artisans.csv')],
    ['Users', () => downloadCSV(d.profiles.map((p) => ({ name: p.full_name, email: p.email, role: roleOf(d.roles, p.id), joined: (p.created_at || '').slice(0, 10) })), 'report-users.csv')],
  ]
  const Chart = ({ title, children }) => <section className="card-solid p-5"><h2 className="mb-3 font-serif text-2xl font-semibold text-terracotta">{title}</h2><div className="h-64">{children}</div></section>
  return (
    <div className="space-y-6"><PageHeader title="Analytics & reports" subtitle="Sales and user activity across the platform." actions={reports.map(([l, fn]) => <button key={l} className="btn-outline btn-sm" onClick={fn}><Download size={14} />{l}</button>)} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Chart title="Gross sales by month">{calc.sales.length ? <ResponsiveContainer><BarChart data={calc.sales}><CartesianGrid strokeDasharray="3 3" stroke="#E9D8BE" /><XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} tickFormatter={(v) => '₹' + v} /><Tooltip formatter={(v) => inr(v)} /><Bar dataKey="sales" fill="#783D2D" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer> : <p className="text-sm text-ink/55">No sales yet.</p>}</Chart>
        <Chart title="New users by month"><ResponsiveContainer><LineChart data={calc.users}><CartesianGrid strokeDasharray="3 3" stroke="#E9D8BE" /><XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} allowDecimals={false} /><Tooltip /><Line dataKey="users" stroke="#344B3A" strokeWidth={3} /></LineChart></ResponsiveContainer></Chart>
        <Chart title="Orders by status">{calc.status.length ? <ResponsiveContainer><PieChart><Pie data={calc.status} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85}>{calc.status.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer> : <p className="text-sm text-ink/55">No orders yet.</p>}</Chart>
        <Chart title="Sales by delivery state">{calc.states.length ? <ResponsiveContainer><BarChart data={calc.states} layout="vertical" margin={{ left: 20 }}><XAxis type="number" fontSize={12} tickFormatter={(v) => '₹' + v} /><YAxis type="category" dataKey="name" fontSize={11} width={100} /><Tooltip formatter={(v) => inr(v)} /><Bar dataKey="sales" fill="#C18A4A" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer> : <p className="text-sm text-ink/55">No data.</p>}</Chart>
        <Chart title="Most popular products (units sold)"><ResponsiveContainer><BarChart data={calc.top} layout="vertical" margin={{ left: 20 }}><XAxis type="number" fontSize={12} allowDecimals={false} /><YAxis type="category" dataKey="name" fontSize={11} width={140} /><Tooltip /><Bar dataKey="units" fill="#344B3A" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></Chart>
      </div>
    </div>
  )
}

/* ---------- Settings & categories ---------- */
export function AdminSettings() {
  const { toast, confirm } = useUI()
  const set = useAsync(getSettings, []); const cats = useAsync(() => db.list('categories', { order: 'sort_order' }), [])
  const [name, setName] = useState('')
  const flip = async (k) => { const v = { ...set.data, [k]: !set.data[k] }; try { await saveSettings(v); set.setData(v); toast.success('Setting saved') } catch (e) { toast.error(e) } }
  const addCat = async () => { if (name.trim().length < 3) return toast.error('Enter a category name'); try { await db.insert('categories', { name: name.trim(), slug: slugify(name), description: '', sort_order: (cats.data?.length || 0) + 1, is_active: true }); setName(''); invalidateCatalog(); cats.reload() } catch (e) { toast.error(e) } }
  const toggleCat = async (c) => { await db.update('categories', c.id, { is_active: !c.is_active }); invalidateCatalog(); cats.reload() }
  const T = ({ k, label, text }) => <label className="flex cursor-pointer items-start justify-between gap-4 py-3"><span><span className="block font-medium">{label}</span><span className="text-sm text-ink/60">{text}</span></span><input type="checkbox" className="mt-1 h-5 w-5 accent-terracotta" checked={!!set.data?.[k]} onChange={() => flip(k)} /></label>
  return (
    <div className="space-y-6"><PageHeader title="Platform settings" />
      <section className="card-solid divide-y divide-sand/60 p-5"><h2 className="pb-2 font-serif text-2xl font-semibold text-terracotta">Payments</h2>{set.data && <><T k="cod_enabled" label="Cash on delivery" text="Let customers pay on delivery." /><T k="test_payments_enabled" label="Test (sandbox) payments" text="Clearly labelled; no money moves. Turn off for production." /></>}<p className="pt-3 text-xs text-ink/50">Shipping is ₹99 per artisan order, free above ₹5,000 (defined in the place_order database function).</p></section>
      <section className="card-solid p-5"><h2 className="mb-3 font-serif text-2xl font-semibold text-terracotta">Product categories</h2>
        <div className="mb-4 flex gap-2"><input className="input" aria-label="New category name" placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} /><button className="btn-primary" onClick={addCat}><Plus size={15} />Add</button></div>
        <ul className="divide-y divide-sand/60">{(cats.data || []).map((c) => <li key={c.id} className="flex items-center justify-between py-2.5 text-sm"><span className={c.is_active ? '' : 'text-ink/40 line-through'}>{c.name}</span><button className="btn-ghost btn-sm" onClick={() => toggleCat(c)}>{c.is_active ? 'Disable' : 'Enable'}</button></li>)}</ul></section>
      {!isLive && <p className="text-xs text-ink/50">Demo mode: changes are stored in this browser only.</p>}
    </div>
  )
}
