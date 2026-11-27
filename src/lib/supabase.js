import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

/** True when real Supabase credentials are configured. Otherwise the app runs in browser-only DEMO mode. */
export const isLive = Boolean(url && key && !url.includes('your-project'))

export const supabase = isLive
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null
