import { Navigate, useLocation, Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth, homeFor } from '../context/AuthContext'
import { Spinner } from './ui'

export function FullLoader() { return <div className="grid min-h-[50vh] place-items-center text-terracotta"><Spinner size={28} /></div> }

/** Client-side route guard for UX only. Real enforcement is Row Level Security in the database. */
export function RequireAuth({ roles, children, loginPath = '/login' }) {
  const { user, role, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <FullLoader />
  if (!user) return <Navigate to={loginPath} state={{ from: loc.pathname + loc.search }} replace />
  if (roles && !roles.includes(role)) {
    return (
      <div className="container-x grid min-h-[60vh] place-items-center text-center">
        <div><ShieldAlert className="mx-auto text-terracotta" size={40} />
          <h1 className="mt-3 font-serif text-3xl font-semibold text-terracotta">This area is not available for your account</h1>
          <p className="mt-1 text-sm text-ink/60">You are signed in as {role}. This section is only for {roles.join(' / ')} accounts.</p>
          <Link to={homeFor(role)} className="btn-primary mt-5">Go to my home</Link></div>
      </div>
    )
  }
  return children
}
