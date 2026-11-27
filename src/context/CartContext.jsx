import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { db } from '../lib/db'
import { useAuth } from './AuthContext'
import { useUI } from './UIContext'

const Ctx = createContext(null)
export const useCart = () => useContext(Ctx)

const GUEST_CART = 'kalasetu_guest_cart'
const GUEST_WISH = 'kalasetu_guest_wish'
const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]') } catch { return [] } }

/** Cart + wishlist. Guests keep them in localStorage; on sign-in they are merged into the database. */
export function CartProvider({ children }) {
  const { user } = useAuth()
  const { toast } = useUI()
  const [items, setItems] = useState([]) // { id, product_id, quantity }
  const [wish, setWish] = useState([]) // { id, product_id }
  const [cartId, setCartId] = useState(null)
  const [wishId, setWishId] = useState(null)

  const load = useCallback(async () => {
    if (!user) { setItems(read(GUEST_CART)); setWish(read(GUEST_WISH)); setCartId(null); setWishId(null); return }
    try {
      let [cart] = await db.list('carts', { eq: { user_id: user.id } })
      if (!cart) cart = await db.insert('carts', { user_id: user.id })
      let [wl] = await db.list('wishlists', { eq: { user_id: user.id } })
      if (!wl) wl = await db.insert('wishlists', { user_id: user.id })
      // merge guest data once
      const gc = read(GUEST_CART), gw = read(GUEST_WISH)
      const existing = await db.list('cart_items', { eq: { cart_id: cart.id } })
      const existingW = await db.list('wishlist_items', { eq: { wishlist_id: wl.id } })
      for (const g of gc) if (!existing.some((e) => e.product_id === g.product_id)) await db.insert('cart_items', { cart_id: cart.id, product_id: g.product_id, quantity: g.quantity })
      for (const g of gw) if (!existingW.some((e) => e.product_id === g.product_id)) await db.insert('wishlist_items', { wishlist_id: wl.id, product_id: g.product_id })
      if (gc.length || gw.length) { localStorage.removeItem(GUEST_CART); localStorage.removeItem(GUEST_WISH) }
      setCartId(cart.id); setWishId(wl.id)
      setItems(await db.list('cart_items', { eq: { cart_id: cart.id } }))
      setWish(await db.list('wishlist_items', { eq: { wishlist_id: wl.id } }))
    } catch (e) { console.error(e) }
  }, [user])

  useEffect(() => { load() }, [load])

  const persistGuest = (c, w) => { localStorage.setItem(GUEST_CART, JSON.stringify(c)); localStorage.setItem(GUEST_WISH, JSON.stringify(w)) }

  const add = async (product, qty = 1) => {
    if (product.stock <= 0) return toast.error('This item is out of stock')
    const cur = items.find((i) => i.product_id === product.id)
    const next = Math.min((cur?.quantity || 0) + qty, product.stock, 20)
    if (cur && next === cur.quantity) return toast.info('You already have the maximum available quantity')
    try {
      if (!user) {
        const l = cur ? items.map((i) => (i.id === cur.id ? { ...i, quantity: next } : i)) : [...items, { id: 'g-' + product.id, product_id: product.id, quantity: next }]
        setItems(l); persistGuest(l, wish)
      } else if (cur) { await db.update('cart_items', cur.id, { quantity: next }); setItems((l) => l.map((i) => (i.id === cur.id ? { ...i, quantity: next } : i))) }
      else { const row = await db.insert('cart_items', { cart_id: cartId, product_id: product.id, quantity: next }); setItems((l) => [...l, row]) }
      toast.success('Added to cart')
    } catch (e) { toast.error(e) }
  }

  const setQty = async (id, quantity, max = 20) => {
    const q = Math.max(1, Math.min(quantity, max, 20))
    try {
      if (!user) { const l = items.map((i) => (i.id === id ? { ...i, quantity: q } : i)); setItems(l); persistGuest(l, wish) }
      else { await db.update('cart_items', id, { quantity: q }); setItems((l) => l.map((i) => (i.id === id ? { ...i, quantity: q } : i))) }
    } catch (e) { toast.error(e) }
  }

  const remove = async (id) => {
    try {
      if (!user) { const l = items.filter((i) => i.id !== id); setItems(l); persistGuest(l, wish) }
      else { await db.remove('cart_items', id); setItems((l) => l.filter((i) => i.id !== id)) }
    } catch (e) { toast.error(e) }
  }

  const toggleWish = async (product) => {
    const cur = wish.find((w) => w.product_id === product.id)
    try {
      if (!user) {
        const l = cur ? wish.filter((w) => w.id !== cur.id) : [...wish, { id: 'g-' + product.id, product_id: product.id }]
        setWish(l); persistGuest(items, l)
      } else if (cur) { await db.remove('wishlist_items', cur.id); setWish((l) => l.filter((w) => w.id !== cur.id)) }
      else { const row = await db.insert('wishlist_items', { wishlist_id: wishId, product_id: product.id }); setWish((l) => [...l, row]) }
      toast.success(cur ? 'Removed from wishlist' : 'Saved to wishlist')
    } catch (e) { toast.error(e) }
  }

  const value = useMemo(() => ({
    items, wish, count: items.reduce((s, i) => s + i.quantity, 0), add, setQty, remove, toggleWish, reload: load,
    isWished: (pid) => wish.some((w) => w.product_id === pid),
  }), [items, wish, user, cartId, wishId]) // eslint-disable-line
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
