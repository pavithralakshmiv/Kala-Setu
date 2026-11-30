import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams, Navigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { motion, AnimatePresence } from 'framer-motion'
import { ShoppingBag, Hammer, HeartHandshake, Mail, ArrowRight, ArrowLeft, ShieldCheck, Check } from 'lucide-react'
import { Logo, Lotus } from '../../components/Logo'
import { CraftArt } from '../../components/Art'
import { Field, Spinner, StateOptions } from '../../components/ui'
import { useAuth, homeFor } from '../../context/AuthContext'
import { useUI } from '../../context/UIContext'
import { loginSchema, registerSchema, resetSchema, profileSchema } from '../../lib/validation'
import { isLive } from '../../lib/supabase'
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../../lib/demoData'

/* ---------- Splash (shown once per session) ---------- */
export function Splash({ onDone }) {
 useEffect(() => {
  const t = setTimeout(onDone, 2500)
  return () => clearTimeout(t)
}, [onDone])
  return (
    <motion.div className="fixed inset-0 z-[100] grid place-items-center bg-terracotta bg-pattern-dark text-ivory" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
      <div className="text-center">
        <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.7 }}><Lotus size={96} className="mx-auto text-gold" /></motion.div>
        <motion.h1 initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="mt-3 font-serif text-6xl font-semibold">KalaSetu</motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-2 text-sm text-ivory/80">Connecting Artisans, Preserving Traditions.</motion.p>
      </div>
    </motion.div>
  )
}

/* ---------- Onboarding ---------- */
const SLIDES = [
  { art: 'pot', title: 'Meet the hands behind every piece', text: 'Browse authentic handmade crafts and read the story of the artisan who made each one.' },
  { art: 'dupatta', title: 'Discover crafts across India', text: 'Travel the map from Rajasthan’s blue pottery to Gujarat’s Bandhani and learn what makes each craft special.' },
  { art: 'lamp', title: 'Shop with purpose', text: 'Your purchase goes straight to the artisan and helps keep traditions alive for the next generation.' },
]
export function Onboarding() {
  const [i, setI] = useState(0); const nav = useNavigate()
  const finish = () => { localStorage.setItem('kalasetu_onboarded', '1'); nav('/welcome') }
  const s = SLIDES[i]
  return (
    <div className="flex min-h-screen flex-col bg-ivory bg-pattern safe-top safe-bottom">
      <div className="flex justify-between px-5 pt-5"><Logo size="sm" /><button className="text-sm font-semibold text-terracotta" onClick={finish}>Skip</button></div>
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="max-w-sm">
            <div className="mx-auto h-72 w-60 overflow-hidden rounded-arch shadow-lift"><CraftArt kind={s.art} seed={'onb' + i} className="h-full w-full" /></div>
            <h1 className="mt-8 font-serif text-4xl font-semibold text-terracotta">{s.title}</h1>
            <p className="mt-3 text-ink/65">{s.text}</p>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="px-6 pb-8">
        <div className="mb-5 flex justify-center gap-2">{SLIDES.map((_, k) => <span key={k} className={`h-2 rounded-full transition-all ${k === i ? 'w-8 bg-terracotta' : 'w-2 bg-sand-300'}`} />)}</div>
        <button className="btn-primary w-full !py-3.5" onClick={() => (i < SLIDES.length - 1 ? setI(i + 1) : finish())}>{i < SLIDES.length - 1 ? 'Next' : 'Get started'}<ArrowRight size={16} /></button>
      </div>
    </div>
  )
}

/* ---------- Welcome ---------- */
export function Welcome() {
  return (
    <div className="grid min-h-screen place-items-center bg-terracotta bg-pattern-dark px-6 py-10 text-ivory safe-top safe-bottom">
      <div className="w-full max-w-sm text-center">
        <Lotus size={72} className="mx-auto text-gold" />
        <h1 className="mt-2 font-serif text-6xl font-semibold">KalaSetu</h1>
        <p className="mt-2 text-ivory/80">Connecting Artisans, Preserving Traditions.</p>
        <div className="mt-10 space-y-3">
          <Link to="/login" className="btn-gold w-full !py-3.5">Sign in</Link>
          <Link to="/register" className="btn w-full !py-3.5 border border-ivory/40 text-ivory hover:bg-ivory/10">Create an account</Link>
          <Link to="/home" className="block pt-2 text-sm text-ivory/70 underline underline-offset-4">Continue as guest</Link>
        </div>
      </div>
    </div>
  )
}

/* ---------- shared shell ---------- */
function AuthShell({ title, subtitle, children, art = 'pot', footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-terracotta bg-pattern-dark lg:block">
        <div className="absolute inset-0 grid place-items-center p-12">
          <div>
            <div className="mx-auto h-[26rem] w-80 overflow-hidden rounded-arch border-4 border-gold/60 shadow-lift"><CraftArt kind={art} seed="auth" className="h-full w-full" /></div>
            <p className="mt-8 text-center font-serif text-3xl text-ivory">Every craft has a story.</p>
          </div>
        </div>
      </div>
      <div className="flex flex-col bg-ivory bg-pattern safe-top safe-bottom">
        <div className="px-6 pt-6"><Logo size="sm" /></div>
        <div className="flex flex-1 items-center justify-center px-6 py-8">
          <div className="w-full max-w-md">
            <h1 className="font-serif text-4xl font-semibold text-terracotta">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-ink/65">{subtitle}</p>}
            <div className="mt-6">{children}</div>
            {footer && <div className="mt-6 text-center text-sm text-ink/65">{footer}</div>}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------- Login ---------- */
export function Login() {
  const { signIn, user, role } = useAuth(); const { toast } = useUI()
  const loc = useLocation(); const nav = useNavigate()
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(loginSchema) })
  const [err, setErr] = useState('')
  useEffect(() => { if (user && role) nav(loc.state?.from && !loc.state.from.startsWith('/admin') ? loc.state.from : homeFor(role), { replace: true }) }, [user, role]) // eslint-disable-line
  const onSubmit = async (v) => { setErr(''); try { await signIn(v) } catch (e) { setErr(e.message) } }
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to continue your craft journey." footer={<>New to KalaSetu? <Link to="/register" className="link">Create an account</Link></>}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Email" type="email" autoComplete="email" error={errors.email} {...register('email')} />
        <Field label="Password" type="password" autoComplete="current-password" error={errors.password} {...register('password')} />
        <div className="text-right"><Link to="/forgot-password" className="link text-sm">Forgot password?</Link></div>
        {err && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{err}</p>}
        <button className="btn-primary w-full !py-3" disabled={isSubmitting}>{isSubmitting ? <Spinner /> : 'Sign in'}</button>
      </form>
      {!isLive && (
        <div className="mt-6 rounded-2xl border border-gold/40 bg-gold-50 p-4">
          <p className="text-sm font-semibold text-terracotta">Demo accounts <span className="font-normal text-ink/60">(password {DEMO_PASSWORD})</span></p>
          <div className="mt-2 flex flex-wrap gap-2">{DEMO_ACCOUNTS.map((a) => <button key={a.role} type="button" className="chip" onClick={() => { setValue('email', a.email); setValue('password', DEMO_PASSWORD) }}>{a.label}</button>)}</div>
        </div>
      )}
    </AuthShell>
  )
}

/* ---------- Register (role selection + details) ---------- */
const ROLES = [
  { id: 'customer', icon: ShoppingBag, title: 'Customer', text: 'Discover and buy authentic handmade crafts.' },
  { id: 'artisan', icon: Hammer, title: 'Artisan', text: 'Showcase your craft and sell directly to customers.' },
  { id: 'ngo', icon: HeartHandshake, title: 'NGO', text: 'Support artisan communities with workshops and exhibitions.' },
]
export function Register() {
  const [sp] = useSearchParams(); const nav = useNavigate()
  const { signUp } = useAuth(); const { toast } = useUI()
  const [role, setRole] = useState(['customer', 'artisan', 'ngo'].includes(sp.get('role')) ? sp.get('role') : null)
  const [step, setStep] = useState(role ? 2 : 1)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(registerSchema) })
  const [err, setErr] = useState('')
  const onSubmit = async (v) => {
    setErr('')
    try {
      const r = await signUp({ email: v.email, password: v.password, full_name: v.full_name, role })
      if (r.needsVerification) return nav('/verify-email?email=' + encodeURIComponent(v.email))
      toast.success('Welcome to KalaSetu!')
      nav(role === 'artisan' ? '/studio/onboarding' : role === 'ngo' ? '/ngo/onboarding' : '/profile-setup')
    } catch (e) { setErr(e.message) }
  }
  return (
    <AuthShell art="dupatta" title={step === 1 ? 'How will you use KalaSetu?' : 'Create your account'} subtitle={step === 1 ? 'Choose the role that fits you. You can only hold one account type per email.' : `Signing up as ${ROLES.find((r) => r.id === role)?.title.toLowerCase()}.`}
      footer={<>Already have an account? <Link to="/login" className="link">Sign in</Link></>}>
      {step === 1 ? (
        <div className="space-y-3">
          {ROLES.map((r) => (
            <button key={r.id} onClick={() => { setRole(r.id); setStep(2) }} className={`flex w-full items-center gap-4 rounded-2xl border bg-white p-4 text-left transition hover:border-gold hover:shadow-soft ${role === r.id ? 'border-terracotta' : 'border-sand-300'}`}>
              <span className="grid h-12 w-12 place-items-center rounded-full bg-terracotta-50 text-terracotta"><r.icon size={22} /></span>
              <span><span className="block font-serif text-xl font-semibold text-terracotta">{r.title}</span><span className="text-sm text-ink/60">{r.text}</span></span>
            </button>
          ))}
          <p className="flex items-start gap-2 pt-2 text-xs text-ink/55"><ShieldCheck size={14} className="mt-0.5 shrink-0" />Artisan and NGO accounts are reviewed by our team before they can publish. Administrator accounts cannot be created here.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <button type="button" onClick={() => setStep(1)} className="inline-flex items-center gap-1 text-sm text-ink/60 hover:text-terracotta"><ArrowLeft size={14} />Change role</button>
          <Field label="Full name" autoComplete="name" error={errors.full_name} {...register('full_name')} />
          <Field label="Email" type="email" autoComplete="email" error={errors.email} {...register('email')} />
          <Field label="Password" type="password" autoComplete="new-password" hint="At least 8 characters with a letter and a number." error={errors.password} {...register('password')} />
          <Field label="Confirm password" type="password" autoComplete="new-password" error={errors.confirm} {...register('confirm')} />
          {err && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{err}</p>}
          <button className="btn-primary w-full !py-3" disabled={isSubmitting}>{isSubmitting ? <Spinner /> : 'Create account'}</button>
        </form>
      )}
    </AuthShell>
  )
}

/* ---------- Email verification ---------- */
export function VerifyEmail() {
  const [sp] = useSearchParams(); const email = sp.get('email') || ''
  const { resendVerification } = useAuth(); const { toast } = useUI(); const [busy, setBusy] = useState(false)
  return (
    <AuthShell title="Check your inbox" subtitle="We sent a verification link to confirm your email address." art="mirror">
      <div className="card-solid p-6 text-center">
        <Mail className="mx-auto text-terracotta" size={40} />
        <p className="mt-3 text-sm text-ink/70">Open the link we sent to <strong>{email || 'your email'}</strong>, then come back and sign in. Check spam if you do not see it.</p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button className="btn-outline" disabled={busy || !email} onClick={async () => { setBusy(true); try { await resendVerification(email); toast.success('Verification email sent again') } catch (e) { toast.error(e) } setBusy(false) }}>Resend email</button>
          <Link to="/login" className="btn-primary">I have verified, sign in</Link>
        </div>
      </div>
    </AuthShell>
  )
}

/* ---------- Forgot / reset password ---------- */
export function ForgotPassword() {
  const { resetPassword } = useAuth(); const [sent, setSent] = useState(''); const [err, setErr] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(loginSchema.pick({ email: true })) })
  return (
    <AuthShell title="Forgot your password?" subtitle="Enter your email and we will send a reset link." art="bottle" footer={<Link to="/login" className="link">Back to sign in</Link>}>
      {sent ? (
        <div className="card-solid p-6 text-center"><Check className="mx-auto text-forest" size={36} />
          <p className="mt-3 text-sm text-ink/70">{isLive ? `If an account exists for ${sent}, a reset link is on its way.` : 'Demo mode sends no email. Continue to choose a new password.'}</p>
          {!isLive && <Link to={`/reset-password?demo_email=${encodeURIComponent(sent)}`} className="btn-primary mt-4">Set a new password</Link>}</div>
      ) : (
        <form onSubmit={handleSubmit(async (v) => { setErr(''); try { await resetPassword(v.email); setSent(v.email) } catch (e) { setErr(e.message) } })} className="space-y-4" noValidate>
          <Field label="Email" type="email" error={errors.email} {...register('email')} />
          {err && <p className="text-sm text-red-700" role="alert">{err}</p>}
          <button className="btn-primary w-full !py-3" disabled={isSubmitting}>{isSubmitting ? <Spinner /> : 'Send reset link'}</button>
        </form>)}
    </AuthShell>
  )
}

export function ResetPassword() {
  const { updatePassword } = useAuth(); const { toast } = useUI(); const nav = useNavigate(); const [sp] = useSearchParams(); const [err, setErr] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(resetSchema) })
  return (
    <AuthShell title="Choose a new password" subtitle="Use at least 8 characters with a letter and a number." art="bottle">
      <form onSubmit={handleSubmit(async (v) => { setErr(''); try { await updatePassword(v.password, sp.get('demo_email')); toast.success('Password updated. Please sign in.'); nav('/login') } catch (e) { setErr(e.message) } })} className="space-y-4" noValidate>
        <Field label="New password" type="password" autoComplete="new-password" error={errors.password} {...register('password')} />
        <Field label="Confirm password" type="password" autoComplete="new-password" error={errors.confirm} {...register('confirm')} />
        {err && <p className="text-sm text-red-700" role="alert">{err}</p>}
        <button className="btn-primary w-full !py-3" disabled={isSubmitting}>{isSubmitting ? <Spinner /> : 'Update password'}</button>
      </form>
    </AuthShell>
  )
}

/* ---------- Profile setup ---------- */
export function ProfileSetup() {
  const { profile, updateProfile } = useAuth(); const { toast } = useUI(); const nav = useNavigate()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(profileSchema), values: { full_name: profile?.full_name || '', phone: profile?.phone || '', city: profile?.city || '', state: profile?.state || '' } })
  return (
    <AuthShell title="Tell us about you" subtitle="This helps us show crafts near you and speeds up checkout. You can change it anytime." art="bag">
      <form onSubmit={handleSubmit(async (v) => { try { await updateProfile({ ...v, phone: v.phone || null }); toast.success('Profile saved'); nav('/home') } catch (e) { toast.error(e) } })} className="space-y-4" noValidate>
        <Field label="Full name" error={errors.full_name} {...register('full_name')} />
        <Field label="Mobile number" inputMode="numeric" maxLength={10} hint="10-digit Indian mobile number (optional)" error={errors.phone} {...register('phone')} />
        <div className="grid grid-cols-2 gap-3"><Field label="City" error={errors.city} {...register('city')} /><Field as="select" label="State" error={errors.state} {...register('state')}><StateOptions /></Field></div>
        <button className="btn-primary w-full !py-3" disabled={isSubmitting}>{isSubmitting ? <Spinner /> : 'Save and continue'}</button>
        <Link to="/home" className="block text-center text-sm text-ink/60 underline">Skip for now</Link>
      </form>
    </AuthShell>
  )
}

/* ---------- Admin login (separate entry point; role is verified from the database) ---------- */
export function AdminLogin() {
  const { signIn, signOut, user, role } = useAuth(); const nav = useNavigate(); const [err, setErr] = useState('')
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(loginSchema) })
  useEffect(() => { if (user && role === 'admin') nav('/admin', { replace: true }); else if (user && role && role !== 'admin') { setErr('This account does not have administrator access.'); signOut() } }, [user, role]) // eslint-disable-line
  return (
    <div className="grid min-h-screen place-items-center bg-ink bg-pattern-dark px-5 py-10 text-ivory">
      <div className="w-full max-w-sm">
        <div className="text-center"><Lotus size={52} className="mx-auto text-gold" /><h1 className="mt-2 font-serif text-4xl font-semibold">Admin sign in</h1><p className="mt-1 text-sm text-ivory/60">Authorised administrators only.</p></div>
        <form onSubmit={handleSubmit(async (v) => { setErr(''); try { await signIn(v) } catch (e) { setErr(e.message) } })} className="mt-8 space-y-4 rounded-3xl bg-ivory p-6 text-ink" noValidate>
          <Field label="Email" type="email" error={errors.email} {...register('email')} />
          <Field label="Password" type="password" error={errors.password} {...register('password')} />
          {err && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{err}</p>}
          <button className="btn-primary w-full !py-3" disabled={isSubmitting}>{isSubmitting ? <Spinner /> : 'Sign in'}</button>
          {!isLive && <button type="button" className="chip w-full justify-center" onClick={() => { setValue('email', 'admin@demo.kalasetu'); setValue('password', DEMO_PASSWORD) }}>Fill demo admin credentials</button>}
        </form>
        <p className="mt-4 text-center text-xs text-ivory/50"><Link to="/" className="underline">Back to KalaSetu</Link></p>
      </div>
    </div>
  )
}
