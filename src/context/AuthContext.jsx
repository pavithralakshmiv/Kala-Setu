import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase, isLive } from '../lib/supabase'
import { db, demo } from '../lib/db'
import { uid } from '../lib/format'

const AuthCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)

const SESSION = 'kalasetu_demo_session'
const ROLE_ORDER = ['admin', 'ngo', 'artisan', 'customer']
const pickRole = (rows) => ROLE_ORDER.find((r) => rows.some((x) => x.role === r)) || 'customer'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)

  // Role is ALWAYS read from the user_roles table (server-trusted), never from client-supplied metadata.
  const hydrate = useCallback(async (u) => {
    if (!u) { setUser(null); setProfile(null); setRole(null); return }
    try {
      const [p, roles] = await Promise.all([db.get('profiles', u.id), db.list('user_roles', { eq: { user_id: u.id } })])
      setUser({ id: u.id, email: u.email }); setProfile(p); setRole(pickRole(roles))
    } catch (e) { console.error('Failed to load profile', e); setUser({ id: u.id, email: u.email }); setProfile(null); setRole('customer') }
  }, [])

  useEffect(() => {
    let sub
    ;(async () => {
      if (isLive) {
        const { data } = await supabase.auth.getSession()
        await hydrate(data.session?.user)
        sub = supabase.auth.onAuthStateChange((_e, session) => { setTimeout(() => hydrate(session?.user), 0) }).data.subscription
      } else {
        try { const s = JSON.parse(localStorage.getItem(SESSION) || 'null'); await hydrate(s ? { id: s.id, email: s.email } : null) } catch { await hydrate(null) }
      }
      setLoading(false)
    })()
    return () => sub?.unsubscribe()
  }, [hydrate])

  const signUp = async ({ email, password, full_name, role: wanted }) => {
    const r = ['customer', 'artisan', 'ngo'].includes(wanted) ? wanted : 'customer' // 'admin' can never be chosen here
    if (isLive) {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name, role: r }, emailRedirectTo: window.location.origin + '/login' } })
      if (error) throw error
      if (!data.session) return { needsVerification: true }
      await hydrate(data.user); return { needsVerification: false }
    }
    if (demo.T('demo_users').some((u) => u.email.toLowerCase() === email.toLowerCase())) throw new Error('An account with this email already exists.')
    const id = uid()
    await db.insert('demo_users', { id, email, password })
    await db.insert('profiles', { id, email, full_name, phone: '', avatar_url: null, city: '', state: '', language: 'en' })
    await db.insert('user_roles', { user_id: id, role: r })
    localStorage.setItem(SESSION, JSON.stringify({ id, email }))
    await hydrate({ id, email })
    return { needsVerification: false }
  }

  const signIn = async ({ email, password }) => {
    if (isLive) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw new Error(/confirm/i.test(error.message) ? 'Please verify your email first. Check your inbox for the link.' : error.message)
      await hydrate(data.user); return data.user
    }
    const u = demo.T('demo_users').find((x) => x.email.toLowerCase() === email.toLowerCase() && x.password === password)
    if (!u) throw new Error('Incorrect email or password.')
    localStorage.setItem(SESSION, JSON.stringify({ id: u.id, email: u.email }))
    await hydrate({ id: u.id, email: u.email }); return u
  }

  const signOut = async () => {
    if (isLive) await supabase.auth.signOut(); else localStorage.removeItem(SESSION)
    await hydrate(null)
  }

  const resetPassword = async (email) => {
    if (isLive) { const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/reset-password' }); if (error) throw error }
  }

  const updatePassword = async (password, demoEmail) => {
    if (isLive) { const { error } = await supabase.auth.updateUser({ password }); if (error) throw error; return }
    const u = demo.T('demo_users').find((x) => x.email.toLowerCase() === (demoEmail || user?.email || '').toLowerCase())
    if (!u) throw new Error('No demo account found for that email.')
    u.password = password; demo.persist()
  }

  const resendVerification = async (email) => {
    if (isLive) { const { error } = await supabase.auth.resend({ type: 'signup', email }); if (error) throw error }
  }

  const updateProfile = async (patch) => { const p = await db.update('profiles', user.id, patch); setProfile(p); return p }
  const refresh = () => hydrate(user)

  const value = useMemo(() => ({ user, profile, role, loading, signUp, signIn, signOut, resetPassword, updatePassword, resendVerification, updateProfile, refresh }), [user, profile, role, loading]) // eslint-disable-line
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export const homeFor = (role) => ({ artisan: '/studio', ngo: '/ngo', admin: '/admin' }[role] || '/home')
