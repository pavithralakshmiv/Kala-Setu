import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Bell, LogOut, Menu, X, ExternalLink } from 'lucide-react'
import { Logo } from '../components/Logo'
import { useAuth } from '../context/AuthContext'
import { DemoBanner, useUnread, LangSwitch } from './SiteLayout'

export default function DashboardLayout({ items, title, accent = 'terracotta', storefront }) {
  const { profile, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const loc = useLocation(); const nav = useNavigate(); const unread = useUnread()
  useEffect(() => { setOpen(false); window.scrollTo({ top: 0 }) }, [loc.pathname])
  const bg = accent === 'forest' ? 'bg-forest' : accent === 'ink' ? 'bg-ink' : 'bg-terracotta'

  const Side = (
    <div className={`flex h-full flex-col ${bg} text-ivory bg-pattern-dark`}>
      <div className="flex items-center justify-between px-5 pb-4 pt-5"><Logo light size="sm" to="/" />{open && <button aria-label="Close" onClick={() => setOpen(false)}><X /></button>}</div>
      <p className="px-5 pb-2 text-xs font-semibold text-gold">{title}</p>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4" aria-label={title}>
        {items.map(({ to, icon: Icon, label, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-ivory text-terracotta-800 shadow-soft' : 'text-ivory/80 hover:bg-ivory/10'}`}><Icon size={17} />{label}</NavLink>
        ))}
      </nav>
      <div className="space-y-1 border-t border-ivory/15 p-3">
        {storefront && <Link to={storefront} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ivory/80 hover:bg-ivory/10"><ExternalLink size={17} />View my storefront</Link>}
        <Link to="/home" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ivory/80 hover:bg-ivory/10"><ExternalLink size={17} />Visit marketplace</Link>
        <button onClick={async () => { await signOut(); nav('/') }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ivory/80 hover:bg-ivory/10"><LogOut size={17} />Sign out</button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-ivory">
      <DemoBanner />
      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block">{Side}</aside>
        {open && <div className="fixed inset-0 z-50 bg-ink/50 lg:hidden" onClick={() => setOpen(false)}><motion.div initial={{ x: -280 }} animate={{ x: 0 }} className="h-full w-72" onClick={(e) => e.stopPropagation()}>{Side}</motion.div></div>}
        <div className="min-w-0 flex-1">
          <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-sand/70 bg-ivory/90 px-4 backdrop-blur-md safe-top lg:px-8">
            <button className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu className="text-terracotta" /></button>
            <span className="hidden text-sm text-ink/55 lg:block">Signed in as <strong className="text-ink">{profile?.full_name}</strong></span>
            <div className="flex items-center gap-2"><LangSwitch /><Link to="/notifications" aria-label="Notifications" className="relative grid h-10 w-10 place-items-center rounded-full text-terracotta hover:bg-terracotta/10"><Bell size={19} />{unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold">{unread}</span>}</Link></div>
          </div>
          <motion.main key={loc.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-6xl px-4 py-6 pb-16 lg:px-8"><Outlet /></motion.main>
        </div>
      </div>
    </div>
  )
}
