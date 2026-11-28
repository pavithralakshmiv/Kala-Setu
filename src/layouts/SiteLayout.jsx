npm install @capacitor/app
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bell, Heart, Home, Compass, ShoppingBag, Users, User,
  LogOut, LayoutDashboard, Menu, X, Globe, Mail,
  Instagram, Twitter, Facebook
} from 'lucide-react'

import { Logo } from '../components/Logo'
import SearchBox from '../components/SearchBox'
import CraftAssistant from '../components/CraftAssistant'
import { useAuth, homeFor } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useI18n } from '../context/I18nContext'
import { LANGS } from '../lib/i18n'
import { db, resetDemo } from '../lib/db'
import { isLive } from '../lib/supabase'
import { subscribeNewsletter } from '../services/api'


export function DemoBanner() {
  if (isLive) return null

  return (
    <div className="bg-gold-100 px-4 py-1.5 text-center text-xs text-terracotta-800">
      <strong>Demo mode:</strong> all artisans, products and reviews are sample data stored in this browser only.{' '}
      <button
        className="underline"
        onClick={() => {
          if (confirm('Reset all demo data in this browser?')) {
            resetDemo()
            location.href = '/'
          }
        }}
      >
        Reset demo data
      </button>
    </div>
  )
}


export function useUnread() {
  const { user } = useAuth()
  const loc = useLocation()
  const [n, setN] = useState(0)

  useEffect(() => {
    if (!user) return setN(0)

    let ok = true

    db.list('notifications', {
      eq: { user_id: user.id, is_read: false }
    })
      .then((r) => ok && setN(r.length))
      .catch(() => {})

    return () => {
      ok = false
    }
  }, [user, loc.pathname])

  return n
}


export function LangSwitch({ light }) {
  const { lang, setLang, t } = useI18n()

  return (
    <label className={`relative inline-flex items-center gap-1 text-sm ${light ? 'text-ivory' : 'text-ink/70'}`}>
      <Globe size={15} />
      <span className="sr-only">{t('language')}</span>

      <select
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        className="cursor-pointer appearance-none bg-transparent pr-1 text-sm font-medium focus:outline-none"
      >
        {LANGS.map((l) => (
          <option key={l.code} value={l.code} className="text-ink">
            {l.label}
          </option>
        ))}
      </select>
    </label>
  )
}


function IconLink({ to, label, children, badge }) {
  return (
    <Link
      to={to}
      aria-label={label}
      className="relative grid h-10 w-10 place-items-center rounded-full text-terracotta transition hover:bg-terracotta/10"
    >
      {children}

      {badge > 0 && (
        <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-terracotta-900">
          {badge > 9 ? '9+' : badge}
        </span>
      )}
    </Link>
  )
}


// ---------------- HEADER ----------------

function Header() {
  const { user, role, profile, signOut } = useAuth()
  const { count, wish } = useCart()
  const { t } = useI18n()
  const unread = useUnread()

  const [menu, setMenu] = useState(false)
  const [mob, setMob] = useState(false)

  const nav = useNavigate()

  const links = [
    ['/explore', t('nav_explore')],
    ['/artisans', t('nav_artisans')],
    ['/india', t('nav_india')],
    ['/community', t('nav_community')],
    ['/events', t('nav_events')],
    ['/stories', t('nav_stories')]
  ]

  const cls = ({ isActive }) =>
    `rounded-full px-3 py-1.5 text-sm font-medium transition ${
      isActive
        ? 'bg-terracotta text-ivory'
        : 'text-ink/75 hover:text-terracotta'
    }`


  // Prevent background scrolling while mobile menu is open
  useEffect(() => {
    if (!mob) return

    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setMob(false)
      }
    }

    window.addEventListener('keydown', handleEscape)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleEscape)
    }
  }, [mob])


  return (
    <>
      {/* DESKTOP AND MOBILE HEADER */}

      <header className="sticky top-0 z-40 border-b border-sand/70 bg-ivory/90 backdrop-blur-md safe-top">

        <div className="container-x flex h-16 items-center gap-4">

          {/* Mobile menu button */}

          <button
            className="md:hidden"
            aria-label="Open navigation menu"
            aria-expanded={mob}
            onClick={() => setMob(true)}
          >
            <Menu size={22} className="text-terracotta" />
          </button>


          <Logo size="sm" to="/home" />


          {/* Desktop navigation */}

          <nav
            className="ml-4 hidden items-center gap-0.5 lg:flex"
            aria-label="Main"
          >
            {links.map(([to, l]) => (
              <NavLink key={to} to={to} className={cls}>
                {l}
              </NavLink>
            ))}
          </nav>


          <SearchBox className="ml-auto hidden max-w-xs flex-1 md:block" />


          {/* Header actions */}

          <div className="ml-auto flex items-center gap-0.5 md:ml-0">

            <div className="mr-1 hidden md:block">
              <LangSwitch />
            </div>

            <IconLink to="/wishlist" label="Wishlist" badge={wish.length}>
              <Heart size={20} />
            </IconLink>

            <IconLink to="/cart" label="Cart" badge={count}>
              <ShoppingBag size={20} />
            </IconLink>

            {user && (
              <IconLink to="/notifications" label="Notifications" badge={unread}>
                <Bell size={20} />
              </IconLink>
            )}


            {user ? (
              <div className="relative">

                <button
                  onClick={() => setMenu(!menu)}
                  aria-label="Account menu"
                  aria-expanded={menu}
                  className="ml-1 grid h-9 w-9 place-items-center rounded-full bg-terracotta font-serif text-lg font-semibold text-ivory"
                >
                  {(profile?.full_name || 'U')[0]}
                </button>


                {menu && (
                  <div
                    className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-2xl border border-sand bg-white shadow-lift"
                    onMouseLeave={() => setMenu(false)}
                  >

                    <div className="border-b border-sand/60 px-4 py-3">
                      <p className="truncate text-sm font-semibold">
                        {profile?.full_name}
                      </p>

                      <p className="truncate text-xs capitalize text-ink/55">
                        {role}
                      </p>
                    </div>


                    {role !== 'customer' && (
                      <Link
                        to={homeFor(role)}
                        onClick={() => setMenu(false)}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-sand-50"
                      >
                        <LayoutDashboard size={15} />
                        My dashboard
                      </Link>
                    )}


                    <Link
                      to="/account"
                      onClick={() => setMenu(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-sand-50"
                    >
                      <User size={15} />
                      Profile & addresses
                    </Link>


                    <Link
                      to="/orders"
                      onClick={() => setMenu(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-sand-50"
                    >
                      <ShoppingBag size={15} />
                      My orders
                    </Link>


                    <button
                      onClick={async () => {
                        setMenu(false)
                        await signOut()
                        nav('/')
                      }}
                      className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-700 hover:bg-red-50"
                    >
                      <LogOut size={15} />
                      {t('sign_out')}
                    </button>

                  </div>
                )}

              </div>
            ) : (
              <Link to="/login" className="btn-primary btn-sm ml-2">
                {t('sign_in')}
              </Link>
            )}

          </div>

        </div>


        {/* Mobile search */}

        <div className="container-x pb-3 md:hidden">
          <SearchBox />
        </div>

      </header>


      {/* MOBILE NAVIGATION DRAWER
          IMPORTANT: This is outside the header now.
      */}

      <AnimatePresence>
        {mob && (
          <motion.div
            className="fixed inset-0 z-[100] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >

            {/* Dark background overlay */}

            <button
              type="button"
              aria-label="Close navigation menu"
              className="absolute inset-0 h-full w-full bg-black/50 backdrop-blur-[2px]"
              onClick={() => setMob(false)}
            />


            {/* Sidebar drawer */}

            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{
                type: 'spring',
                stiffness: 300,
                damping: 30
              }}
              className="absolute left-0 top-0 flex h-[100dvh] w-[min(85vw,320px)] max-w-full flex-col overflow-y-auto overscroll-contain bg-ivory px-5 pb-8 pt-[max(20px,env(safe-area-inset-top))] shadow-lift"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
            >

              {/* Logo and close button */}

              <div className="mb-8 flex shrink-0 items-center justify-between">

                <Logo size="sm" to="/home" />

                <button
                  aria-label="Close menu"
                  onClick={() => setMob(false)}
                  className="grid h-10 w-10 place-items-center rounded-full text-ink transition hover:bg-sand"
                >
                  <X size={25} />
                </button>

              </div>


              {/* Navigation links */}

              <nav className="flex flex-col gap-2" aria-label="Mobile main navigation">

                {[['/home', t('nav_home')], ...links].map(([to, l]) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={() => setMob(false)}
                    className={({ isActive }) =>
                      `block w-full rounded-xl px-4 py-3.5 text-base font-medium transition ${
                        isActive
                          ? 'bg-terracotta text-ivory'
                          : 'text-ink/80 hover:bg-sand-100 hover:text-terracotta'
                      }`
                    }
                  >
                    {l}
                  </NavLink>
                ))}

              </nav>


              {/* Language switch */}

              <div className="mt-8 border-t border-sand pt-5">
                <LangSwitch />
              </div>


            </motion.aside>

          </motion.div>
        )}
      </AnimatePresence>

    </>
  )
}


// ---------------- BOTTOM NAVIGATION ----------------

function BottomNav() {
  const { t } = useI18n()
  const { count } = useCart()
  const { user } = useAuth()

  const items = [
    ['/home', Home, t('nav_home')],
    ['/explore', Compass, t('nav_explore')],
    ['/cart', ShoppingBag, t('nav_cart'), count],
    ['/community', Users, t('nav_community')],
    [user ? '/account' : '/login', User, t('nav_profile')]
  ]

  return (
    <nav
      aria-label="Primary"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-sand bg-ivory/95 backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around px-1 pt-1.5">

        {items.map(([to, Icon, label, badge]) => (
          <li key={to} className="flex-1">

            <NavLink
              to={to}
              className={({ isActive }) =>
                `relative flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium ${
                  isActive ? 'text-terracotta' : 'text-ink/50'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="relative">

                    <Icon
                      size={21}
                      strokeWidth={isActive ? 2.4 : 1.8}
                    />

                    {badge > 0 && (
                      <span className="absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-terracotta-900">
                        {badge}
                      </span>
                    )}

                  </span>

                  {label}
                </>
              )}
            </NavLink>

          </li>
        ))}

      </ul>
    </nav>
  )
}


// ---------------- FOOTER ----------------

export function Footer() {
  const [email, setEmail] = useState('')
  const [done, setDone] = useState(false)

  return (
    <footer className="mt-20 bg-terracotta text-ivory bg-pattern-dark">

      <div className="container-x grid gap-10 py-14 md:grid-cols-5">

        <div className="md:col-span-2">

          <Logo light />

          <p className="mt-3 max-w-sm text-sm text-ivory/75">
            Connecting artisans, preserving traditions. A marketplace where every purchase supports a maker and keeps a craft alive.
          </p>

          <div className="mt-5 flex gap-3 text-ivory/70">
            <Instagram size={18} />
            <Twitter size={18} />
            <Facebook size={18} />
          </div>

        </div>


        {[
          [
            'Shop',
            [
              ['/explore', 'All handicrafts'],
              ['/artisans', 'Artisans'],
              ['/india', 'Explore India'],
              ['/wishlist', 'Wishlist']
            ]
          ],
          [
            'Community',
            [
              ['/community', 'Community feed'],
              ['/stories', 'Artisan stories'],
              ['/events', 'Workshops & exhibitions']
            ]
          ],
          [
            'Join us',
            [
              ['/register?role=artisan', 'Become an artisan'],
              ['/register?role=ngo', 'Register an NGO'],
              ['/login', 'Sign in']
            ]
          ]
        ].map(([h, ls]) => (

          <div key={h}>

            <h3 className="font-serif text-xl font-semibold text-gold">
              {h}
            </h3>

            <ul className="mt-3 space-y-2 text-sm text-ivory/80">

              {ls.map(([to, l]) => (
                <li key={to}>
                  <Link to={to} className="hover:text-gold">
                    {l}
                  </Link>
                </li>
              ))}

            </ul>

          </div>

        ))}

      </div>


      <div className="border-t border-ivory/15">

        <div className="container-x flex flex-wrap items-center justify-between gap-3 py-5 pb-24 text-xs text-ivory/60 md:pb-5">

          <span>
            © {new Date().getFullYear()} KalaSetu. Made with respect for Indian craft traditions.
          </span>


          {done ? (
            <span className="text-gold">
              Thanks for subscribing.
            </span>
          ) : (

            <form
              className="flex items-center gap-2"
              onSubmit={async (e) => {
                e.preventDefault()

                try {
                  await subscribeNewsletter(email)
                  setDone(true)
                } catch (er) {
                  alert(er.message)
                }
              }}
            >

              <Mail size={14} />

              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                placeholder="Newsletter email"
                aria-label="Newsletter email"
                className="w-44 rounded-full bg-ivory/10 px-3 py-1.5 text-ivory placeholder:text-ivory/50 focus:outline-none focus:ring-1 focus:ring-gold"
              />

              <button className="rounded-full bg-gold px-3 py-1.5 font-semibold text-terracotta-900">
                Join
              </button>

            </form>

          )}

        </div>

      </div>

    </footer>
  )
}


// ---------------- MAIN SITE LAYOUT ----------------

export default function SiteLayout() {
  const loc = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [loc.pathname])

  return (
    <div className="min-h-screen pb-20 md:pb-0">

      <DemoBanner />

      <Header />

      <motion.main
        key={loc.pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <Outlet />
      </motion.main>

      <Footer />

      <CraftAssistant />

      <BottomNav />

    </div>
  )
}
