import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Heart, Minus, Plus, Trash2, ShoppingBag, MapPin, CheckCircle2, CreditCard, Banknote, FlaskConical, Lock, Plus as PlusIcon, Package, Truck, Circle, Clock, XCircle } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ProductImage } from '../../components/Art'
import { ProductCard } from '../../components/Cards'
import { Badge, Empty, ErrorState, Field, Modal, PageHeader, ProductGridSkeleton, Skeleton, StateOptions, StatusBadge, Tabs } from '../../components/ui'
import { useAsync, useCatalog } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { useUI } from '../../context/UIContext'
import { db } from '../../lib/db'
import { placeOrder, setOrderStatus, getSettings, fileComplaint } from '../../services/api'
import { addressSchema, complaintSchema } from '../../lib/validation'
import { inr, orderNo, dateFmt, dateTimeFmt, shippingFor, groupBy, CUSTOMER_CAN_CANCEL, ORDER_STATUSES } from '../../lib/format'

/* ---------------- Wishlist ---------------- */
export function Wishlist() {
  const { wish } = useCart(); const { data, loading } = useCatalog()
  const items = wish.map((w) => data?.products.find((p) => p.id === w.product_id)).filter(Boolean)
  return (
    <div className="container-x py-6 md:py-10">
      <PageHeader title="Wishlist" subtitle="Crafts you have saved for later." />
      {loading ? <ProductGridSkeleton n={4} /> : items.length === 0 ? <Empty icon={Heart} title="Nothing saved yet" text="Tap the heart on any product to keep it here." action={<Link to="/explore" className="btn-primary">Explore crafts</Link>} /> :
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>}
    </div>
  )
}

/* ---------------- Cart ---------------- */
export function useCartLines() {
  const { items } = useCart(); const { data, loading, error, reload } = useCatalog()
  const lines = useMemo(() => items.map((i) => ({ item: i, product: data?.products.find((p) => p.id === i.product_id) })), [items, data])
  const valid = lines.filter((l) => l.product && l.product.stock > 0)
  const groups = groupBy(valid, (l) => l.product.artisan_id)
  const subtotal = valid.reduce((s, l) => s + l.product.price * Math.min(l.item.quantity, l.product.stock), 0)
  const shipping = Object.values(groups).reduce((s, g) => s + shippingFor(g.reduce((x, l) => x + l.product.price * l.item.quantity, 0)), 0)
  return { lines, valid, groups, subtotal, shipping, total: subtotal + shipping, loading, error, reload }
}

export function Cart() {
  const { setQty, remove } = useCart(); const { user } = useAuth(); const nav = useNavigate(); const { confirm } = useUI()
  const { lines, subtotal, shipping, total, groups, loading, error, reload, valid } = useCartLines()
  if (error) return <div className="container-x py-10"><ErrorState error={error} retry={reload} /></div>
  return (
    <div className="container-x py-6 md:py-10">
      <PageHeader title="My cart" subtitle={lines.length ? `${lines.length} item${lines.length > 1 ? 's' : ''}` : undefined} />
      {loading ? <Skeleton className="h-40" /> : lines.length === 0 ? <Empty icon={ShoppingBag} title="Your cart is empty" text="Handmade pieces you add will wait for you here." action={<Link to="/explore" className="btn-primary">Start exploring</Link>} /> : (
        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <ul className="space-y-3">
            {lines.map(({ item, product }) => (
              <li key={item.id} className="card-solid flex gap-4 p-3 sm:p-4">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl sm:h-28 sm:w-28">{product ? <ProductImage product={product} /> : <div className="h-full w-full bg-sand" />}</div>
                <div className="flex min-w-0 flex-1 flex-col">
                  {product ? <Link to={`/product/${product.id}`} className="line-clamp-2 font-semibold hover:text-terracotta">{product.name}</Link> : <p className="font-semibold text-ink/60">This product is no longer available</p>}
                  {product && <p className="text-xs text-ink/55">by {product.artisan?.display_name}</p>}
                  {product && product.stock <= 0 && <Badge tone="red" className="mt-1 w-fit">Out of stock</Badge>}
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <div className="inline-flex items-center rounded-full border border-sand-300 bg-white">
                      <button aria-label="Decrease quantity" className="grid h-9 w-9 place-items-center" disabled={item.quantity <= 1} onClick={() => setQty(item.id, item.quantity - 1, product?.stock)}><Minus size={14} /></button>
                      <span className="w-7 text-center text-sm font-semibold tabular">{item.quantity}</span>
                      <button aria-label="Increase quantity" className="grid h-9 w-9 place-items-center" disabled={!product || item.quantity >= Math.min(product.stock, 20)} onClick={() => setQty(item.id, item.quantity + 1, product?.stock)}><Plus size={14} /></button>
                    </div>
                    <p className="tabular font-semibold text-terracotta">{product ? inr(product.price * item.quantity) : ''}</p>
                    <button aria-label="Remove item" className="grid h-9 w-9 place-items-center rounded-full text-red-700 hover:bg-red-50" onClick={async () => { if (await confirm({ title: 'Remove this item?', message: 'It will be removed from your cart.', confirmText: 'Remove', danger: true })) remove(item.id) }}><Trash2 size={16} /></button>
                  </div>
                </div>
              </li>))}
          </ul>
          <Summary subtotal={subtotal} shipping={shipping} total={total} parcels={Object.keys(groups).length}
            cta={<button className="btn-primary w-full !py-3.5" disabled={!valid.length} onClick={() => nav(user ? '/checkout' : '/login', { state: { from: '/checkout' } })}>{user ? 'Proceed to checkout' : 'Sign in to checkout'}</button>} />
        </div>)}
    </div>
  )
}

export function Summary({ subtotal, shipping, total, parcels, cta }) {
  return (
    <aside className="card-solid h-fit space-y-3 p-5 lg:sticky lg:top-24">
      <h2 className="font-serif text-2xl font-semibold text-terracotta">Order summary</h2>
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between"><dt className="text-ink/65">Subtotal</dt><dd className="tabular">{inr(subtotal)}</dd></div>
        <div className="flex justify-between"><dt className="text-ink/65">Shipping{parcels > 1 ? ` (${parcels} artisans)` : ''}</dt><dd className="tabular">{shipping ? inr(shipping) : 'Free'}</dd></div>
        <div className="flex justify-between border-t border-sand pt-3 text-base font-bold"><dt>Total</dt><dd className="tabular text-terracotta">{inr(total)}</dd></div>
      </dl>
      <p className="text-xs text-ink/50">Each artisan ships their own items, so your cart may become separate orders. Shipping is free on an artisan’s items above ₹5,000.</p>
      {cta}
    </aside>
  )
}

/* ---------------- Checkout + payment selection ---------------- */
function AddressForm({ onSaved, onCancel }) {
  const { user, profile } = useAuth(); const { toast } = useUI()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(addressSchema), defaultValues: { label: 'Home', full_name: profile?.full_name || '', phone: profile?.phone || '', state: profile?.state || '', city: profile?.city || '' } })
  return (
    <form className="space-y-3" noValidate onSubmit={handleSubmit(async (v) => { try { const first = !(await db.list('addresses', { eq: { user_id: user.id } })).length; onSaved(await db.insert('addresses', { ...v, line2: v.line2 || '', user_id: user.id, is_default: first })) } catch (e) { toast.error(e) } })}>
      <div className="grid gap-3 sm:grid-cols-2"><Field label="Label" error={errors.label} {...register('label')} /><Field label="Recipient name" error={errors.full_name} {...register('full_name')} /></div>
      <Field label="Mobile number" inputMode="numeric" maxLength={10} error={errors.phone} {...register('phone')} />
      <Field label="Address line 1" error={errors.line1} {...register('line1')} /><Field label="Address line 2 (optional)" error={errors.line2} {...register('line2')} />
      <div className="grid gap-3 sm:grid-cols-3"><Field label="City" error={errors.city} {...register('city')} /><Field as="select" label="State" error={errors.state} {...register('state')}><StateOptions /></Field><Field label="PIN code" inputMode="numeric" maxLength={6} error={errors.pincode} {...register('pincode')} /></div>
      <div className="flex justify-end gap-2 pt-2">{onCancel && <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>}<button className="btn-primary" disabled={isSubmitting}>Save address</button></div>
    </form>
  )
}
export { AddressForm }

export function Checkout() {
  const { user } = useAuth(); const { reload: reloadCart } = useCart(); const { toast } = useUI(); const nav = useNavigate()
  const cartData = useCartLines()
  const addrs = useAsync(() => db.list('addresses', { eq: { user_id: user.id } }), [user?.id])
  const settings = useAsync(getSettings, [])
  const [sel, setSel] = useState(null); const [addOpen, setAddOpen] = useState(false); const [method, setMethod] = useState(''); const [busy, setBusy] = useState(false)
  const list = addrs.data || []
  const address = list.find((a) => a.id === sel) || list.find((a) => a.is_default) || list[0]
  const s = settings.data
  const razorpay = !!import.meta.env.VITE_RAZORPAY_KEY_ID

  const place = async () => {
    if (!address) return toast.error('Please add a delivery address')
    if (!method) return toast.error('Please choose a payment method')
    setBusy(true)
    try {
      const { id, user_id, is_default, created_at, label, ...addr } = address
      const ids = await placeOrder({ items: cartData.valid.map((l) => ({ product_id: l.product.id, quantity: Math.min(l.item.quantity, l.product.stock) })), address: addr, method })
      await reloadCart()
      nav(`/order-confirmation?ids=${ids.join(',')}`, { replace: true })
    } catch (e) { toast.error(e); setBusy(false) }
  }

  if (cartData.loading || addrs.loading) return <div className="container-x py-10"><Skeleton className="h-64" /></div>
  if (!cartData.valid.length) return <div className="container-x py-10"><Empty icon={ShoppingBag} title="Your cart is empty" action={<Link to="/explore" className="btn-primary">Explore crafts</Link>} /></div>

  const Method = ({ id, icon: Icon, title, text, disabled, tag }) => (
    <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${method === id ? 'border-terracotta bg-terracotta-50' : 'border-sand-300 bg-white'} ${disabled ? 'cursor-not-allowed opacity-50' : 'hover:border-gold'}`}>
      <input type="radio" name="pay" className="mt-1 accent-terracotta" disabled={disabled} checked={method === id} onChange={() => setMethod(id)} />
      <Icon size={20} className="mt-0.5 text-terracotta" /><span className="flex-1"><span className="flex items-center gap-2 font-semibold">{title}{tag && <Badge tone="gold">{tag}</Badge>}</span><span className="text-sm text-ink/60">{text}</span></span>
    </label>)

  return (
    <div className="container-x py-6 md:py-10">
      <PageHeader title="Checkout" back="/cart" />
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section aria-labelledby="addr"><h2 id="addr" className="mb-3 font-serif text-2xl font-semibold text-terracotta">1. Delivery address</h2>
            {list.length === 0 ? <div className="card-solid p-5"><AddressForm onSaved={(a) => { setSel(a.id); addrs.reload() }} /></div> : (
              <div className="space-y-2">{list.map((a) => (
                <label key={a.id} className={`flex cursor-pointer gap-3 rounded-2xl border p-4 ${address?.id === a.id ? 'border-terracotta bg-terracotta-50' : 'border-sand-300 bg-white'}`}>
                  <input type="radio" name="addr" className="mt-1 accent-terracotta" checked={address?.id === a.id} onChange={() => setSel(a.id)} />
                  <span className="text-sm"><span className="flex items-center gap-2 font-semibold"><MapPin size={14} />{a.label}<span className="font-normal text-ink/60">· {a.full_name}</span></span><span className="block text-ink/70">{a.line1}{a.line2 ? ', ' + a.line2 : ''}, {a.city}, {a.state} - {a.pincode}</span><span className="text-ink/55">{a.phone}</span></span>
                </label>))}
                <button className="btn-ghost btn-sm" onClick={() => setAddOpen(true)}><PlusIcon size={14} />Add a new address</button></div>)}
          </section>
          <section aria-labelledby="pay"><h2 id="pay" className="mb-3 font-serif text-2xl font-semibold text-terracotta">2. Payment method</h2>
            <div className="space-y-2">
              {Method({ id: 'cod', icon: Banknote, title: 'Cash on delivery', text: 'Pay in cash when your order arrives.', disabled: s && !s.cod_enabled })}
              {Method({ id: 'test', icon: FlaskConical, title: 'Test payment (sandbox)', tag: 'No real money', text: 'Simulates a successful payment for demonstration. Nothing is charged.', disabled: s && !s.test_payments_enabled })}
              {Method({ id: 'razorpay', icon: CreditCard, title: 'UPI, cards & net banking', tag: razorpay ? 'Setup needed' : 'Coming soon', text: 'Secure online payments via Razorpay will be enabled once the payment gateway is connected and verified.', disabled: true })}
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-ink/50"><Lock size={12} />We never mark an order as paid without server-side verification.</p>
          </section>
        </div>
        <Summary subtotal={cartData.subtotal} shipping={cartData.shipping} total={cartData.total} parcels={Object.keys(cartData.groups).length}
          cta={<button className="btn-primary w-full !py-3.5" disabled={busy || !address || !method} onClick={place}>{busy ? 'Placing order…' : `Place order · ${inr(cartData.total)}`}</button>} />
      </div>
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New delivery address" wide><AddressForm onCancel={() => setAddOpen(false)} onSaved={(a) => { setAddOpen(false); setSel(a.id); addrs.reload() }} /></Modal>
    </div>
  )
}

export function OrderConfirmation() {
  const [sp] = useSearchParams(); const ids = (sp.get('ids') || '').split(',').filter(Boolean)
  const orders = useAsync(async () => (await db.list('orders', { in: { id: ids } })), [sp.get('ids')])
  return (
    <div className="container-x grid min-h-[60vh] place-items-center py-10">
      <div className="max-w-lg text-center">
        <CheckCircle2 size={64} className="mx-auto text-forest" />
        <h1 className="mt-4 font-serif text-5xl font-semibold text-terracotta">Order placed</h1>
        <p className="mt-2 text-ink/65">Thank you for supporting local artisans. Each artisan will confirm your order shortly.</p>
        <ul className="mt-6 space-y-2 text-left">{(orders.data || []).map((o) => <li key={o.id}><Link to={`/orders/${o.id}`} className="card-solid flex items-center justify-between p-4 hover:shadow-lift"><span className="font-semibold">{orderNo(o.id)}</span><span className="flex items-center gap-3"><span className="tabular">{inr(o.total)}</span><StatusBadge status={o.status} /></span></Link></li>)}</ul>
        <div className="mt-8 flex justify-center gap-3"><Link to="/orders" className="btn-primary">Track my orders</Link><Link to="/explore" className="btn-outline">Keep exploring</Link></div>
      </div>
    </div>
  )
}

/* ---------------- Orders ---------------- */
export function Orders() {
  const { user } = useAuth(); const [tab, setTab] = useState('all'); const { data: cat } = useCatalog()
  const res = useAsync(async () => {
    const orders = await db.list('orders', { eq: { customer_id: user.id }, order: '-created_at' })
    const items = orders.length ? await db.list('order_items', { in: { order_id: orders.map((o) => o.id) } }) : []
    return { orders, items }
  }, [user?.id])
  const rows = (res.data?.orders || []).filter((o) => tab === 'all' || (tab === 'processing' ? ['pending', 'confirmed', 'processing'].includes(o.status) : o.status === tab))
  return (
    <div className="container-x py-6 md:py-10">
      <PageHeader title="My orders" />
      <Tabs value={tab} onChange={setTab} tabs={['all', 'processing', 'shipped', 'delivered', 'cancelled']} className="mb-5" />
      {res.error ? <ErrorState error={res.error} retry={res.reload} /> : res.loading ? <Skeleton className="h-40" /> : rows.length === 0 ? <Empty icon={Package} title="No orders here" text="When you place an order it will appear in this list." action={<Link to="/explore" className="btn-primary">Browse crafts</Link>} /> : (
        <ul className="space-y-4">{rows.map((o) => {
          const its = res.data.items.filter((i) => i.order_id === o.id)
          return (
            <li key={o.id} className="card-solid p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold">{orderNo(o.id)}</p><p className="text-xs text-ink/50">{dateFmt(o.created_at)}</p></div><StatusBadge status={o.status} /></div>
              <div className="mt-3 space-y-3">{its.map((i) => { const p = cat?.products.find((x) => x.id === i.product_id); return (
                <div key={i.id} className="flex items-center gap-3"><div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-sand">{p && <ProductImage product={p} />}</div><div className="min-w-0 flex-1"><p className="line-clamp-1 text-sm font-medium">{i.product_name}</p><p className="text-xs text-ink/55">Qty {i.quantity}</p></div><p className="tabular text-sm font-semibold">{inr(i.unit_price * i.quantity)}</p></div>) })}</div>
              <div className="mt-4 flex items-center justify-between border-t border-sand pt-3"><p className="text-sm">Total <strong className="tabular text-terracotta">{inr(o.total)}</strong></p><Link to={`/orders/${o.id}`} className="btn-outline btn-sm">{['shipped', 'processing', 'confirmed', 'pending'].includes(o.status) ? 'Track order' : 'View details'}</Link></div>
            </li>) })}</ul>)}
    </div>
  )
}

const STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered']
export function OrderDetail() {
  const { id } = useParams(); const { user } = useAuth(); const { toast, confirm } = useUI(); const { data: cat } = useCatalog()
  const [cmp, setCmp] = useState(false)
  const res = useAsync(async () => {
    const o = await db.get('orders', id); if (!o) return null
    const [items, events, payments, artisan] = await Promise.all([db.list('order_items', { eq: { order_id: id } }), db.list('order_events', { eq: { order_id: id }, order: 'created_at' }), db.list('payments', { eq: { order_id: id } }), db.get('artisan_profiles', o.artisan_id)])
    return { o, items, events, pay: payments[0], artisan }
  }, [id])
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(complaintSchema) })
  if (res.loading) return <div className="container-x py-10"><Skeleton className="h-64" /></div>
  if (res.error) return <div className="container-x py-10"><ErrorState error={res.error} retry={res.reload} /></div>
  if (!res.data) return <div className="container-x py-10"><Empty title="Order not found" action={<Link to="/orders" className="btn-primary">My orders</Link>} /></div>
  const { o, items, events, pay, artisan } = res.data
  const idx = STEPS.indexOf(o.status), cancelled = o.status === 'cancelled'
  const canCancel = o.customer_id === user.id && CUSTOMER_CAN_CANCEL.includes(o.status)
  const cancel = async () => {
    if (!(await confirm({ title: 'Cancel this order?', message: 'Items go back into stock. Prepaid test payments are marked refunded.', confirmText: 'Cancel order', cancelText: 'Keep order', danger: true }))) return
    try { await setOrderStatus(o.id, 'cancelled', 'Cancelled by customer'); toast.success('Order cancelled'); res.reload() } catch (e) { toast.error(e) }
  }
  return (
    <div className="container-x py-6 md:py-10">
      <PageHeader title={orderNo(o.id)} subtitle={`Placed on ${dateTimeFmt(o.created_at)}`} back="/orders" actions={<StatusBadge status={o.status} />} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="card-solid p-5 sm:p-6" aria-label="Order tracking">
            <h2 className="mb-5 font-serif text-2xl font-semibold text-terracotta">Tracking</h2>
            {cancelled ? <p className="flex items-center gap-2 text-red-700"><XCircle size={18} />This order was cancelled.{o.cancel_reason ? ` Reason: ${o.cancel_reason}` : ''}</p> : (
              <ol className="grid grid-cols-5 gap-1">{STEPS.map((s, i) => (
                <li key={s} className="text-center"><div className="relative flex justify-center"><span className={`z-10 grid h-9 w-9 place-items-center rounded-full border-2 ${i <= idx ? 'border-forest bg-forest text-ivory' : 'border-sand-300 bg-white text-ink/30'}`}>{i <= idx ? <CheckCircle2 size={18} /> : <Circle size={14} />}</span>{i < STEPS.length - 1 && <span className={`absolute left-1/2 top-4 h-0.5 w-full ${i < idx ? 'bg-forest' : 'bg-sand-300'}`} />}</div><p className={`mt-2 text-[11px] capitalize sm:text-xs ${i <= idx ? 'font-semibold text-forest' : 'text-ink/45'}`}>{s}</p></li>))}</ol>)}
            <ul className="mt-6 space-y-2 border-t border-sand pt-4 text-sm">{[...events].reverse().map((e) => <li key={e.id} className="flex gap-3"><Clock size={14} className="mt-0.5 shrink-0 text-ink/40" /><span><span className="font-medium capitalize">{e.status}</span>{e.note ? ` · ${e.note}` : ''}<span className="block text-xs text-ink/45">{dateTimeFmt(e.created_at)}</span></span></li>)}</ul>
          </section>
          <section className="card-solid p-5 sm:p-6"><h2 className="mb-4 font-serif text-2xl font-semibold text-terracotta">Items</h2>
            <ul className="space-y-4">{items.map((i) => { const p = cat?.products.find((x) => x.id === i.product_id); return (
              <li key={i.id} className="flex items-center gap-3"><div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-sand">{p && <ProductImage product={p} />}</div><div className="flex-1"><p className="font-medium">{i.product_name}</p><p className="text-xs text-ink/55">{inr(i.unit_price)} × {i.quantity}</p>{o.status === 'delivered' && p && <Link to={`/product/${p.id}#reviews`} className="link text-xs">Write a review</Link>}</div><p className="tabular font-semibold">{inr(i.unit_price * i.quantity)}</p></li>) })}</ul></section>
        </div>
        <aside className="space-y-4">
          <div className="card-solid space-y-2 p-5 text-sm"><h3 className="font-serif text-xl font-semibold text-terracotta">Payment</h3>
            <div className="flex justify-between"><span className="text-ink/60">Subtotal</span><span className="tabular">{inr(o.subtotal)}</span></div><div className="flex justify-between"><span className="text-ink/60">Shipping</span><span className="tabular">{o.shipping_fee ? inr(o.shipping_fee) : 'Free'}</span></div><div className="flex justify-between border-t border-sand pt-2 font-bold"><span>Total</span><span className="tabular text-terracotta">{inr(o.total)}</span></div>
            {pay && <p className="flex flex-wrap items-center gap-2 pt-1 text-xs text-ink/60">{pay.provider === 'cod' ? 'Cash on delivery' : 'Test payment'}<StatusBadge status={pay.status} />{pay.is_test && <Badge tone="gold">Test</Badge>}</p>}</div>
          <div className="card-solid p-5 text-sm"><h3 className="font-serif text-xl font-semibold text-terracotta">Delivery address</h3><p className="mt-2 text-ink/75">{o.shipping_address.full_name}<br />{o.shipping_address.line1}{o.shipping_address.line2 ? ', ' + o.shipping_address.line2 : ''}<br />{o.shipping_address.city}, {o.shipping_address.state} - {o.shipping_address.pincode}<br />{o.shipping_address.phone}</p></div>
          {artisan && <div className="card-solid p-5 text-sm"><h3 className="font-serif text-xl font-semibold text-terracotta">Sold by</h3><Link className="link" to={`/artisans/${artisan.id}`}>{artisan.display_name}</Link><p className="text-ink/55">{artisan.location_city}, {artisan.state}</p></div>}
          <div className="flex flex-col gap-2">{canCancel && <button className="btn-danger" onClick={cancel}>Cancel order</button>}<button className="btn-outline" onClick={() => setCmp(true)}>Report a problem</button></div>
        </aside>
      </div>
      <Modal open={cmp} onClose={() => setCmp(false)} title="Report a problem">
        <form className="space-y-3" noValidate onSubmit={handleSubmit(async (v) => { try { await fileComplaint({ user, order_id: o.id, ...v }); toast.success('Your complaint was sent to our team'); reset(); setCmp(false) } catch (e) { toast.error(e) } })}>
          <Field label="Subject" error={errors.subject} {...register('subject')} /><Field as="textarea" label="What went wrong?" error={errors.body} {...register('body')} />
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setCmp(false)}>Cancel</button><button className="btn-primary" disabled={isSubmitting}>Send</button></div>
        </form>
      </Modal>
    </div>
  )
}
