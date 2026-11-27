import { createContext, useContext } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../context/AuthContext'
import { db } from '../../lib/db'
import { FullLoader } from '../../components/Guards'
import { ErrorState } from '../../components/ui'

const Ctx = createContext(null)
export const useStudio = () => useContext(Ctx)

/** Loads the signed-in artisan's profile and sends brand-new artisans to onboarding. */
export function StudioProvider({ children }) {
  const { user } = useAuth(); const loc = useLocation()
  const res = useAsync(() => db.get('artisan_profiles', user.id), [user.id])
  if (res.loading) return <FullLoader />
  if (res.error) return <div className="p-8"><ErrorState error={res.error} retry={res.reload} /></div>
  if (!res.data && loc.pathname !== '/studio/onboarding') return <Navigate to="/studio/onboarding" replace />
  return <Ctx.Provider value={{ artisan: res.data, reload: res.reload }}>{children}</Ctx.Provider>
}
