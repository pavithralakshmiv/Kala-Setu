import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts'
import { AlertTriangle, BadgeCheck, Download, Eye, IndianRupee, MapPin, Package, Pencil, Plus, ShoppingBag, Star, Trash2, TrendingUp, Upload, Inbox, FileCheck2, Clock } from 'lucide-react'
import { Avatar, ProductImage } from '../../components/Art'
import { Badge, Empty, ErrorState, Field, ImagePicker, PageHeader, Skeleton, Stat, StateOptions, StatusBadge, Table, Tabs, VerifiedBadge, Spinner, Stars } from '../../components/ui'
import { useStudio } from './StudioContext'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { useUI } from '../../context/UIContext'
import { db } from '../../lib/db'
import { createPost, documentUrl, replyToReview, respondCollab, saveArtisanProfile, saveProduct, setOrderStatus, submitVerification } from '../../services/api'
import { artisanProfileSchema, productSchema, DOC_TYPES } from '../../lib/validation'
import { dateFmt, dateTimeFmt, downloadCSV, inr, monthKey, NEXT_STATUS, orderNo, timeAgo } from '../../lib/format'
import { loadCatalog, invalidateCatalog } from '../../services/api'

const COLORS = ['#783D2D', '#C18A4A', '#344B3A', '#B2705A', '#CBA77A', '#5B7A63']

function useStudioData() {
  const { artisan } = useStudio()
  return useAsync(async () => {
    const [products, orders, reviews] = await Promise.all([db.list('products', { eq: { artisan_id: artisan.id }, order: '-created_at' }), db.list('orders', { eq: { artisan_id: artisan.id }, order: '-created_at' }), db.list('reviews', { eq: { artisan_id: artisan.id }, order: '-created_at' })])
    const items = orders.length ? await db.list('order_items', { in: { order_id: orders.map((o) => o.id) } }) : []
    const images = products.length ? await db.list('product_images', { in: { product_id: products.map((p) => p.id) }, order: 'sort_order' }) : []
    const cats = await db.list('categories', { order: 'sort_order' })
    const withImg = products.map((p) => ({ ...p, images: images.filter((i) => i.product_id === p.id).map((i) => i.url), category: cats.find((c) => c.id === p.category_id) }))
    return { products: withImg, orders, items, reviews, cats }
  }, [artisan.id])
}

/* ---------- Onboarding / profile ---------- */
export function StudioProfile({ onboarding = false }) {
  const { artisan, reload } = useStudio(); const { user } = useAuth(); const { toast } = useUI(); const nav = useNavigate()
  const [files, setFiles] = useState([]); const [geo, setGeo] = useState(artisan ? { latitude: artisan.latitude, longitude: artisan.longitude } : {})
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(artisanProfileSchema), values: { display_name: artisan?.display_name || '', craft: artisan?.craft || '', location_city: artisan?.location_city || '', state: artisan?.state || '', years_experience: artisan?.years_experience ?? 0, bio: artisan?.bio || '', story: artisan?.story || '' } })
  const locate = () => navigator.geolocation?.getCurrentPosition((p) => { setGeo({ latitude: +p.coords.latitude.toFixed(4), longitude: +p.coords.longitude.toFixed(4) }); toast.success('Location captured') }, () => toast.error('Could not get your location'), { timeout: 8000 })
  return (
    <div>
      <PageHeader title={onboarding ? 'Create your artisan profile' : 'Storefront profile'} subtitle={onboarding ? 'Tell customers who you are. Next you will submit documents so we can verify you.' : 'This is what customers see on your storefront.'} />
      <form noValidate className="card-solid space-y-5 p-5 sm:p-7" onSubmit={handleSubmit(async (v) => {
        try { await saveArtisanProfile(user.id, { ...v, story: v.story || '', ...geo }, files[0]); toast.success('Profile saved'); await reload(); if (onboarding) nav('/studio/verification') } catch (e) { toast.error(e) } })}>
        <div className="flex items-center gap-4"><Avatar name={artisan?.display_name || 'A'} url={artisan?.avatar_url} size={80} arch /><div><p className="mb-1 text-sm font-medium">Profile picture</p><ImagePicker files={files} setFiles={setFiles} label="Upload" maxMB={2} /></div></div>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Name or studio name" error={errors.display_name} {...register('display_name')} /><Field label="Your traditional craft" hint="e.g. Blue pottery, Bandhani, Dokra casting" error={errors.craft} {...register('craft')} />
          <Field label="City or village" error={errors.location_city} {...register('location_city')} /><Field as="select" label="State" error={errors.state} {...register('state')}><StateOptions /></Field>
          <Field type="number" min="0" label="Years of experience" error={errors.years_experience} {...register('years_experience')} /></div>
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-sand/40 p-3 text-sm"><MapPin size={16} className="text-terracotta" /><span>{geo.latitude ? `Map location set (${geo.latitude}, ${geo.longitude})` : 'Add a map location so customers can find crafts near them (optional)'}</span><button type="button" className="btn-outline btn-sm" onClick={locate}>Use my location</button></div>
        <Field as="textarea" label="About you" error={errors.bio} {...register('bio')} />
        <Field as="textarea" label="Your craft story" hint="The tradition, your family, how a piece is made. Only write what is true." error={errors.story} {...register('story')} />
        <div className="flex justify-end"><button className="btn-primary" disabled={isSubmitting}>{isSubmitting ? <Spinner /> : onboarding ? 'Save and continue' : 'Save changes'}</button></div>
      </form>
    </div>
  )
}

/* ---------- Verification ---------- */
export function StudioVerification() {
  const { artisan, reload } = useStudio(); const { toast } = useUI()
  const [file, setFile] = useState([]); const [type, setType] = useState('Artisan ID card'); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false)
  const hist = useAsync(() => db.list('artisan_verifications', { eq: { artisan_id: artisan.id }, order: '-created_at' }), [artisan.id])
  const st = artisan.verification_status
  const submit = async () => {
    if (!file[0]) return toast.error('Please attach a document')
    setBusy(true); try { await submitVerification('artisan', artisan.id, { doc_type: type, file: file[0], note }); toast.success('Submitted for review'); setFile([]); setNote(''); hist.reload(); reload() } catch (e) { toast.error(e) } setBusy(false)
  }
  return (
    <div>
      <PageHeader title="Verification" subtitle="Verified artisans can publish products. Our team reviews documents manually." actions={<VerifiedBadge status={st} />} />
      {st === 'approved' ? <div className="card-solid flex items-center gap-4 p-6"><BadgeCheck className="text-forest" size={36} /><div><p className="font-serif text-2xl font-semibold text-terracotta">You are verified</p><p className="text-sm text-ink/65">You can add products and receive orders.</p></div><Link to="/studio/products/new" className="btn-primary ml-auto">Add a product</Link></div> : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card-solid space-y-4 p-5 sm:p-6">
            <h2 className="font-serif text-2xl font-semibold text-terracotta">{st === 'pending' ? 'Add another document' : 'Submit documents'}</h2>
            {st === 'pending' && <p className="rounded-xl bg-gold-50 p-3 text-sm text-gold-700"><Clock size={14} className="mr-1 inline" />Your request is under review. We will notify you.</p>}
            <Field as="select" label="Document type" value={type} onChange={(e) => setType(e.target.value)}>{['Artisan ID card', 'Aadhaar (masked copy)', 'Craft certificate / GI membership', 'Cooperative or society membership', 'Other proof of craft'].map((d) => <option key={d}>{d}</option>)}</Field>
            <p className="-mt-2 text-xs text-ink/50">Do not upload more than needed. If using an ID, hide all but the last 4 digits of the number.</p>
            <div><span className="label">Document (JPG, PNG, WebP or PDF, max 5 MB)</span><ImagePicker files={file} setFiles={setFile} label="Choose file" types={DOC_TYPES} accept={DOC_TYPES.join(',')} /></div>
            <Field as="textarea" label="Note for the reviewer (optional)" value={note} onChange={(e) => setNote(e.target.value)} className="" />
            <button className="btn-primary" disabled={busy} onClick={submit}><Upload size={16} />Submit for verification</button>
            <p className="text-xs text-ink/45">Documents are stored privately and are visible only to you and KalaSetu administrators.</p>
          </div>
          <div className="card-solid p-5 sm:p-6"><h2 className="font-serif text-2xl font-semibold text-terracotta">Submission history</h2>
            {hist.loading ? <Skeleton className="mt-4 h-20" /> : (hist.data || []).length === 0 ? <p className="mt-3 text-sm text-ink/55">No documents submitted yet.</p> : <ul className="mt-4 space-y-3">{hist.data.map((h) => <li key={h.id} className="rounded-xl border border-sand p-3 text-sm"><div className="flex items-center justify-between"><span className="font-medium">{h.doc_type}</span><StatusBadge status={h.status} /></div><p className="text-xs text-ink/50">{dateFmt(h.created_at)}</p>{h.admin_note && <p className="mt-1 text-ink/70">Reviewer note: {h.admin_note}</p>}</li>)}</ul>}</div>
        </div>)}
    </div>
  )
}

/* ---------- Dashboard ---------- */
export function StudioHome() {
  const { artisan } = useStudio(); const { toast } = useUI()
  const res = useStudioData()
  const extra = useAsync(async () => {
    const [collabs, ngos, inq] = await Promise.all([db.list('collaboration_requests', { eq: { artisan_id: artisan.id }, order: '-created_at' }), db.list('ngo_profiles', {}), db.list('artisan_inquiries', { eq: { artisan_id: artisan.id }, order: '-created_at', limit: 5 }).catch(() => [])])
    return { collabs, ngoMap: Object.fromEntries(ngos.map((n) => [n.id, n])), inq }
  }, [artisan.id])
  if (res.error) return <ErrorState error={res.error} retry={res.reload} />
  const d = res.data
  const pending = d?.orders.filter((o) => ['pending', 'confirmed', 'processing'].includes(o.status)).length || 0
  const revenue = d?.orders.filter((o) => o.status === 'delivered').reduce((s, o) => s + Number(o.subtotal), 0) || 0
  const low = d?.products.filter((p) => p.status === 'approved' && p.stock <= 5) || []
  const awaiting = d?.products.filter((p) => p.status === 'pending').length || 0
  return (
    <div className="space-y-6">
      <PageHeader title={`Namaste, ${artisan.display_name.split(' ')[0]}`} subtitle="Here is how your storefront is doing." actions={<Link to="/studio/products/new" className="btn-primary"><Plus size={16} />Add product</Link>} />
      {artisan.verification_status !== 'approved' && <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gold/50 bg-gold-50 p-4 text-sm"><AlertTriangle className="text-gold-700" size={18} /><p className="flex-1 text-terracotta-800">{artisan.verification_status === 'pending' ? 'Your verification is under review. You can add products once approved.' : 'Complete verification to start selling.'}</p>{artisan.verification_status !== 'pending' && <Link to="/studio/verification" className="btn-primary btn-sm">Verify now</Link>}</div>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={IndianRupee} label="Delivered sales" value={inr(revenue)} tone="forest" /><Stat icon={ShoppingBag} label="Orders in progress" value={pending} /><Stat icon={Package} label="Products" value={d?.products.length ?? '–'} sub={awaiting ? `${awaiting} awaiting review` : undefined} tone="gold" /><Stat icon={Star} label="Rating" value={artisan.rating_count ? artisan.rating_avg.toFixed(1) : 'New'} sub={`${artisan.follower_count} followers`} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card-solid p-5"><div className="mb-3 flex items-center justify-between"><h2 className="font-serif text-2xl font-semibold text-terracotta">Recent orders</h2><Link to="/studio/orders" className="link text-sm">All orders</Link></div>
          {!d ? <Skeleton className="h-32" /> : d.orders.length === 0 ? <p className="text-sm text-ink/55">No orders yet. Share your storefront to get started.</p> : <ul className="divide-y divide-sand/60">{d.orders.slice(0, 5).map((o) => <li key={o.id} className="flex items-center justify-between py-2.5 text-sm"><span><span className="font-medium">{orderNo(o.id)}</span><span className="block text-xs text-ink/50">{dateFmt(o.created_at)}</span></span><span className="flex items-center gap-3"><span className="tabular">{inr(o.total)}</span><StatusBadge status={o.status} /></span></li>)}</ul>}</section>
        <section className="card-solid p-5"><h2 className="mb-3 font-serif text-2xl font-semibold text-terracotta">Needs attention</h2>
          {low.length === 0 && !(extra.data?.collabs || []).some((c) => c.status === 'pending') ? <p className="text-sm text-ink/55">Nothing urgent. Nice work.</p> : <ul className="space-y-2 text-sm">
            {low.map((p) => <li key={p.id} className="flex items-center justify-between rounded-xl bg-red-50 px-3 py-2"><span>{p.name}</span><Badge tone="red">{p.stock} left</Badge></li>)}
            {(extra.data?.collabs || []).filter((c) => c.status === 'pending').map((c) => <li key={c.id} className="rounded-xl bg-sand/50 p-3"><p className="font-medium">{extra.data.ngoMap[c.ngo_id]?.org_name} wants to collaborate</p><p className="text-ink/65">{c.message}</p><div className="mt-2 flex gap-2"><button className="btn-forest btn-sm" onClick={async () => { await respondCollab(c, 'accepted', 'Happy to collaborate.'); toast.success('Accepted'); extra.reload() }}>Accept</button><button className="btn-ghost btn-sm" onClick={async () => { await respondCollab(c, 'declined'); extra.reload() }}>Decline</button></div></li>)}</ul>}</section>
      </div>
      {(extra.data?.inq || []).length > 0 && <section className="card-solid p-5"><h2 className="mb-3 font-serif text-2xl font-semibold text-terracotta">Customer inquiries</h2><ul className="space-y-2 text-sm">{extra.data.inq.map((i) => <li key={i.id} className="rounded-xl bg-sand/40 p-3"><p>{i.message}</p><p className="mt-1 text-xs text-ink/45">{i.sender_name || 'Customer'} · {timeAgo(i.created_at)}</p></li>)}</ul></section>}
    </div>
  )
}

/* ---------- Products / inventory ---------- */
export function StudioProducts() {
  const { artisan } = useStudio(); const { toast, confirm } = useUI(); const res = useStudioData()
  if (res.error) return <ErrorState error={res.error} retry={res.reload} />
  const setStock = async (p, stock) => { if (stock < 0) return; try { await db.update('products', p.id, { stock }); invalidateCatalog(); res.reload() } catch (e) { toast.error(e) } }
  const toggle = async (p) => { await db.update('products', p.id, { is_active: !p.is_active }); invalidateCatalog(); res.reload() }
  const del = async (p) => { if (await confirm({ title: `Delete “${p.name}”?`, message: 'This removes the product permanently. Past orders keep their record.', confirmText: 'Delete', danger: true })) { try { await db.remove('products', p.id); invalidateCatalog(); toast.success('Product deleted'); res.reload() } catch (e) { toast.error(e) } } }
  return (
    <div>
      <PageHeader title="Products & inventory" subtitle="Manage listings and stock." actions={<Link to="/studio/products/new" className="btn-primary"><Plus size={16} />Add product</Link>} />
      {!res.data ? <Skeleton className="h-48" /> : <Table empty="You have not added any products yet." rows={res.data.products} columns={[
        { label: 'Product', render: (p) => <div className="flex items-center gap-3"><div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-sand"><ProductImage product={p} /></div><div><p className="font-medium">{p.name}</p><p className="text-xs text-ink/50">{p.category?.name}</p></div></div> },
        { label: 'Price', render: (p) => <span className="tabular">{inr(p.price)}</span> },
        { label: 'Stock', render: (p) => <div className="inline-flex items-center rounded-full border border-sand-300"><button aria-label="Decrease stock" className="h-8 w-8" onClick={() => setStock(p, p.stock - 1)}>−</button><span className={`w-10 text-center text-sm tabular ${p.stock <= 5 ? 'font-bold text-red-700' : ''}`}>{p.stock}</span><button aria-label="Increase stock" className="h-8 w-8" onClick={() => setStock(p, p.stock + 1)}>+</button></div> },
        { label: 'Status', render: (p) => <div className="space-y-1"><StatusBadge status={p.status} />{p.moderation_note && <p className="max-w-[180px] text-xs text-ink/55">{p.moderation_note}</p>}</div> },
        { label: 'Listed', render: (p) => <label className="inline-flex cursor-pointer items-center gap-2 text-xs"><input type="checkbox" checked={p.is_active} onChange={() => toggle(p)} className="accent-terracotta" />{p.is_active ? 'Visible' : 'Hidden'}</label> },
        { label: '', render: (p) => <div className="flex gap-1"><Link aria-label={`Edit ${p.name}`} to={`/studio/products/${p.id}/edit`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-sand/70"><Pencil size={16} /></Link><button aria-label={`Delete ${p.name}`} onClick={() => del(p)} className="grid h-9 w-9 place-items-center rounded-full text-red-700 hover:bg-red-50"><Trash2 size={16} /></button></div> },
      ]} />}
    </div>
  )
}

export function ProductForm() {
  const { id } = useParams(); const { artisan } = useStudio(); const { toast } = useUI(); const nav = useNavigate()
  const [files, setFiles] = useState([]); const [removed, setRemoved] = useState([])
  const res = useAsync(async () => {
    const cats = await db.list('categories', { order: 'sort_order' })
    if (!id) return { cats, product: null, images: [] }
    const product = await db.get('products', id)
    if (!product || product.artisan_id !== artisan.id) return { cats, product: null, images: [], missing: true }
    return { cats, product, images: await db.list('product_images', { eq: { product_id: id }, order: 'sort_order' }) }
  }, [id])
  const p = res.data?.product
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(productSchema), values: p ? { name: p.name, category_id: p.category_id || '', description: p.description, price: p.price, original_price: p.original_price ?? '', stock: p.stock, craft_origin: p.craft_origin || '', state: p.state || '', material: p.material || '' } : { name: '', category_id: '', description: '', price: '', original_price: '', stock: 1, craft_origin: '', state: artisan.state || '', material: '' } })
  if (res.loading) return <Skeleton className="h-64" />
  if (res.data?.missing) return <Empty title="Product not found" action={<Link className="btn-primary" to="/studio/products">Back to products</Link>} />
  const blocked = !id && artisan.verification_status !== 'approved'
  if (blocked) return <Empty icon={AlertTriangle} title="Verification required" text="You can add products once your artisan account is verified by our team." action={<Link className="btn-primary" to="/studio/verification">Go to verification</Link>} />
  const existing = res.data.images.filter((i) => !removed.includes(i.id))
  return (
    <div>
      <PageHeader title={id ? 'Edit product' : 'Add a product'} back="/studio/products" subtitle="New products and changes to the name or description are reviewed before going live." />
      <form noValidate className="card-solid space-y-5 p-5 sm:p-7" onSubmit={handleSubmit(async (v) => { try { await saveProduct({ id, artisanId: artisan.id, values: v, files, removeImageIds: removed }); toast.success(id ? 'Product updated' : 'Product submitted for review'); nav('/studio/products') } catch (e) { toast.error(e) } })}>
        <div><span className="label">Photos (up to 6, JPG/PNG/WebP, max 5 MB each)</span><ImagePicker multiple max={6} files={files} setFiles={setFiles} existing={existing} onRemoveExisting={(e) => setRemoved([...removed, e.id])} /><p className="mt-1 text-xs text-ink/50">Use real photos of your work. Without a photo, an illustration is shown.</p></div>
        <div className="grid gap-4 sm:grid-cols-2"><Field className="sm:col-span-2" label="Product name" error={errors.name} {...register('name')} />
          <Field as="select" label="Category" error={errors.category_id} {...register('category_id')}><option value="">Choose a category</option>{res.data.cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Field>
          <Field label="Material" error={errors.material} {...register('material')} />
          <Field type="number" step="1" min="1" label="Price (₹)" error={errors.price} {...register('price')} /><Field type="number" step="1" min="1" label="Original price (₹, optional)" hint="Shows a discount if higher than the price" error={errors.original_price} {...register('original_price')} />
          <Field type="number" min="0" label="Stock quantity" error={errors.stock} {...register('stock')} /><Field as="select" label="Region (state)" error={errors.state} {...register('state')}><StateOptions /></Field>
          <Field className="sm:col-span-2" label="Craft origin" hint="e.g. Kutch, Gujarat" error={errors.craft_origin} {...register('craft_origin')} /></div>
        <Field as="textarea" label="Description" error={errors.description} {...register('description')} />
        <div className="flex justify-end gap-2"><Link to="/studio/products" className="btn-ghost">Cancel</Link><button className="btn-primary" disabled={isSubmitting}>{isSubmitting ? <Spinner /> : id ? 'Save changes' : 'Submit for review'}</button></div>
      </form>
    </div>
  )
}

/* ---------- Orders ---------- */
export function StudioOrders() {
  const { toast, confirm } = useUI(); const [tab, setTab] = useState('active'); const res = useStudioData()
  const addrOf = (o) => `${o.shipping_address.full_name}, ${o.shipping_address.line1}, ${o.shipping_address.city}, ${o.shipping_address.state} - ${o.shipping_address.pincode} · ${o.shipping_address.phone}`
  const act = async (o, status) => {
    const cancel = status === 'cancelled'
    if (cancel && !(await confirm({ title: 'Cancel this order?', message: 'The customer will be notified and stock will be restored.', confirmText: 'Cancel order', cancelText: 'Keep', danger: true }))) return
    try { await setOrderStatus(o.id, status, cancel ? 'Cancelled by artisan' : null); toast.success(`Order marked ${status}`); res.reload() } catch (e) { toast.error(e) }
  }
  if (res.error) return <ErrorState error={res.error} retry={res.reload} />
  const rows = (res.data?.orders || []).filter((o) => (tab === 'active' ? !['delivered', 'cancelled'].includes(o.status) : tab === 'all' || o.status === tab))
  return (
    <div>
      <PageHeader title="Orders" subtitle="Confirm, pack and ship. Customers are notified at every step." />
      <Tabs value={tab} onChange={setTab} className="mb-5" tabs={['active', 'delivered', 'cancelled', 'all']} />
      {!res.data ? <Skeleton className="h-40" /> : rows.length === 0 ? <Empty icon={Inbox} title="No orders in this view" /> : <ul className="space-y-4">{rows.map((o) => (
        <li key={o.id} className="card-solid p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold">{orderNo(o.id)}</p><p className="text-xs text-ink/50">{dateTimeFmt(o.created_at)} · {o.payment_method === 'cod' ? 'Cash on delivery' : 'Test payment'}</p></div><div className="flex items-center gap-3"><span className="tabular font-semibold text-terracotta">{inr(o.total)}</span><StatusBadge status={o.status} /></div></div>
          <ul className="mt-3 text-sm">{res.data.items.filter((i) => i.order_id === o.id).map((i) => <li key={i.id} className="flex justify-between py-0.5"><span>{i.product_name} × {i.quantity}</span><span className="tabular text-ink/60">{inr(i.unit_price * i.quantity)}</span></li>)}</ul>
          <p className="mt-2 text-xs text-ink/55"><MapPin size={12} className="mr-1 inline" />{addrOf(o)}</p>
          {NEXT_STATUS[o.status].length > 0 && <div className="mt-4 flex flex-wrap gap-2 border-t border-sand pt-3">{NEXT_STATUS[o.status].map((s) => <button key={s} onClick={() => act(o, s)} className={s === 'cancelled' ? 'btn-ghost btn-sm !text-red-700' : 'btn-primary btn-sm'}>{s === 'cancelled' ? 'Cancel order' : `Mark ${s}`}</button>)}</div>}
        </li>))}</ul>}
    </div>
  )
}

/* ---------- Analytics & earnings ---------- */
export function StudioAnalytics() {
  const res = useStudioData()
  const data = res.data
  const calc = useMemo(() => {
    if (!data) return null
    const valid = data.orders.filter((o) => o.status !== 'cancelled')
    const byMonth = {}; valid.forEach((o) => { const k = monthKey(o.created_at); byMonth[k] = (byMonth[k] || 0) + Number(o.subtotal) })
    const status = {}; data.orders.forEach((o) => (status[o.status] = (status[o.status] || 0) + 1))
    const units = {}; data.items.filter((i) => data.orders.find((o) => o.id === i.order_id && o.status !== 'cancelled')).forEach((i) => (units[i.product_name] = (units[i.product_name] || 0) + i.quantity))
    return {
      months: Object.entries(byMonth).map(([name, sales]) => ({ name, sales })), status: Object.entries(status).map(([name, value]) => ({ name, value })),
      top: Object.entries(units).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, units]) => ({ name: name.length > 22 ? name.slice(0, 21) + '…' : name, units })),
      earned: data.orders.filter((o) => o.status === 'delivered').reduce((s, o) => s + Number(o.subtotal), 0),
      inflight: data.orders.filter((o) => ['pending', 'confirmed', 'processing', 'shipped'].includes(o.status)).reduce((s, o) => s + Number(o.subtotal), 0),
      views: data.products.reduce((s, p) => s + p.view_count, 0), popular: [...data.products].sort((a, b) => b.view_count - a.view_count).slice(0, 5),
    }
  }, [data])
  if (res.error) return <ErrorState error={res.error} retry={res.reload} />
  if (!calc) return <Skeleton className="h-64" />
  const exportCsv = () => downloadCSV(data.orders.map((o) => ({ order: orderNo(o.id), date: o.created_at.slice(0, 10), status: o.status, subtotal: o.subtotal, shipping: o.shipping_fee, total: o.total, payment: o.payment_method })), 'kalasetu-sales-report.csv')
  return (
    <div className="space-y-6">
      <PageHeader title="Sales analytics & earnings" subtitle="Based on your orders. Earnings count the product subtotal of delivered orders; no platform fee is applied in this version." actions={<button className="btn-outline" onClick={exportCsv}><Download size={16} />Export CSV</button>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat icon={IndianRupee} label="Earned (delivered)" value={inr(calc.earned)} tone="forest" /><Stat icon={Clock} label="In progress" value={inr(calc.inflight)} tone="gold" /><Stat icon={ShoppingBag} label="Orders" value={data.orders.length} /><Stat icon={Eye} label="Product views" value={calc.views} /></div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card-solid p-5"><h2 className="mb-3 font-serif text-2xl font-semibold text-terracotta">Sales by month</h2>{calc.months.length ? <div className="h-64"><ResponsiveContainer><BarChart data={calc.months}><CartesianGrid strokeDasharray="3 3" stroke="#E9D8BE" /><XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} tickFormatter={(v) => '₹' + v} /><Tooltip formatter={(v) => inr(v)} /><Bar dataKey="sales" fill="#783D2D" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div> : <p className="text-sm text-ink/55">No sales yet.</p>}</section>
        <section className="card-solid p-5"><h2 className="mb-3 font-serif text-2xl font-semibold text-terracotta">Orders by status</h2>{calc.status.length ? <div className="h-64"><ResponsiveContainer><PieChart><Pie data={calc.status} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2}>{calc.status.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div> : <p className="text-sm text-ink/55">No orders yet.</p>}</section>
        <section className="card-solid p-5"><h2 className="mb-3 font-serif text-2xl font-semibold text-terracotta">Best sellers (units)</h2>{calc.top.length ? <div className="h-64"><ResponsiveContainer><BarChart data={calc.top} layout="vertical" margin={{ left: 20 }}><CartesianGrid strokeDasharray="3 3" stroke="#E9D8BE" /><XAxis type="number" fontSize={12} allowDecimals={false} /><YAxis type="category" dataKey="name" fontSize={11} width={130} /><Tooltip /><Bar dataKey="units" fill="#C18A4A" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></div> : <p className="text-sm text-ink/55">No sales yet.</p>}</section>
        <section className="card-solid p-5"><h2 className="mb-3 font-serif text-2xl font-semibold text-terracotta">Most viewed products</h2><ul className="space-y-2 text-sm">{calc.popular.map((p) => <li key={p.id} className="flex justify-between"><span>{p.name}</span><span className="tabular text-ink/60">{p.view_count} views</span></li>)}</ul></section>
      </div>
    </div>
  )
}

/* ---------- Reviews ---------- */
export function StudioReviews() {
  const { toast } = useUI(); const res = useStudioData(); const [open, setOpen] = useState(null); const [text, setText] = useState('')
  if (res.error) return <ErrorState error={res.error} retry={res.reload} />
  const send = async (r) => { try { await replyToReview(r.id, text); toast.success('Reply posted'); setOpen(null); setText(''); res.reload() } catch (e) { toast.error(e) } }
  return (
    <div>
      <PageHeader title="Customer reviews" subtitle="Reply publicly to thank customers or address concerns." />
      {!res.data ? <Skeleton className="h-40" /> : res.data.reviews.length === 0 ? <Empty icon={Star} title="No reviews yet" text="Reviews appear after customers receive their orders." /> : <ul className="space-y-4">{res.data.reviews.map((r) => { const p = res.data.products.find((x) => x.id === r.product_id); return (
        <li key={r.id} className="card-solid p-5"><div className="flex items-center justify-between"><div><p className="font-semibold">{r.reviewer_name}</p><p className="text-xs text-ink/50">on {p?.name} · {timeAgo(r.created_at)}</p></div><Stars value={r.rating} /></div><p className="mt-2 text-sm text-ink/80">{r.comment}</p>
          {r.artisan_reply ? <p className="mt-3 rounded-xl bg-sand/50 p-3 text-sm"><strong>Your reply:</strong> {r.artisan_reply}</p> : open === r.id ? <div className="mt-3 space-y-2"><textarea className="input min-h-[80px]" aria-label="Your reply" value={text} onChange={(e) => setText(e.target.value)} maxLength={600} /><div className="flex gap-2"><button className="btn-primary btn-sm" onClick={() => send(r)}>Post reply</button><button className="btn-ghost btn-sm" onClick={() => setOpen(null)}>Cancel</button></div></div> : <button className="btn-outline btn-sm mt-3" onClick={() => { setOpen(r.id); setText('') }}>Reply</button>}</li>) })}</ul>}
    </div>
  )
}

/* ---------- Stories ---------- */
export function StudioStories() {
  const { user, profile } = useAuth(); const { toast, confirm } = useUI(); const [files, setFiles] = useState([]); const [t, setT] = useState(''); const [b, setB] = useState(''); const [busy, setBusy] = useState(false)
  const res = useAsync(() => db.list('community_posts', { eq: { author_id: user.id, kind: 'story' }, order: '-created_at' }), [user.id])
  const publish = async () => {
    if (t.trim().length < 4 || b.trim().length < 30) return toast.error('Add a title and at least a few sentences (30+ characters)')
    setBusy(true); try { await createPost({ user, profile, role: 'artisan', kind: 'story', title: t.trim(), body: b, file: files[0] }); toast.success('Story published'); setT(''); setB(''); setFiles([]); res.reload() } catch (e) { toast.error(e) } setBusy(false)
  }
  return (
    <div className="space-y-6">
      <PageHeader title="Your stories" subtitle="Share the tradition behind your craft. Stories appear on the Stories page and in the community feed." />
      <div className="card-solid space-y-4 p-5 sm:p-6"><Field label="Title" value={t} onChange={(e) => setT(e.target.value)} maxLength={120} /><Field as="textarea" label="Your story" value={b} onChange={(e) => setB(e.target.value)} maxLength={2000} className="" /><ImagePicker files={files} setFiles={setFiles} label="Cover photo" /><button className="btn-primary" disabled={busy} onClick={publish}>Publish story</button></div>
      {res.loading ? <Skeleton className="h-24" /> : <ul className="space-y-3">{(res.data || []).map((s) => <li key={s.id} className="card-solid flex items-start justify-between gap-3 p-4"><div><Link to={`/stories/${s.id}`} className="font-serif text-xl font-semibold text-terracotta">{s.title}</Link><p className="text-xs text-ink/50">{timeAgo(s.created_at)} · {s.like_count} likes</p></div><button aria-label="Delete story" className="grid h-9 w-9 place-items-center rounded-full text-red-700 hover:bg-red-50" onClick={async () => { if (await confirm({ title: 'Delete this story?', danger: true, confirmText: 'Delete' })) { await db.remove('community_posts', s.id); res.reload() } }}><Trash2 size={16} /></button></li>)}</ul>}
    </div>
  )
}
