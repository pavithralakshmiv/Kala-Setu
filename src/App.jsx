import { Suspense, lazy, useState } from 'react'
import { Link, Navigate, Route, Routes } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { LayoutDashboard, Package, ShoppingBag, BarChart3, Star, BookOpen, User, ShieldCheck, Plus, Search, Handshake, Calendar, Megaphone, Users, MessageSquareWarning, Settings, FileBarChart, PackageCheck } from 'lucide-react'
import SiteLayout from './layouts/SiteLayout'
import DashboardLayout from './layouts/DashboardLayout'
import { RequireAuth, FullLoader } from './components/Guards'
import { Splash, Onboarding, Welcome, Login, Register, VerifyEmail, ForgotPassword, ResetPassword, ProfileSetup, AdminLogin } from './pages/auth/AuthPages'
import { useAuth } from './context/AuthContext'
import { Empty } from './components/ui'

// Public / customer pages load lazily to keep the first paint fast
const Landing = lazy(() => import('./pages/public/Landing'))
const Home = lazy(() => import('./pages/customer/Home'))
const Explore = lazy(() => import('./pages/customer/Explore'))
const Categories = lazy(() => import('./pages/customer/Explore').then((m) => ({ default: m.Categories })))
const ProductDetail = lazy(() => import('./pages/customer/ProductDetail'))
const ArtisanProfile = lazy(() => import('./pages/customer/ArtisanPages').then((m) => ({ default: m.ArtisanProfile })))
const ArtisansDirectory = lazy(() => import('./pages/customer/ArtisanPages').then((m) => ({ default: m.ArtisansDirectory })))
const S = (name) => lazy(() => import('./pages/customer/Shopping').then((m) => ({ default: m[name] })))
const Wishlist = S('Wishlist'), Cart = S('Cart'), Checkout = S('Checkout'), OrderConfirmation = S('OrderConfirmation'), Orders = S('Orders'), OrderDetail = S('OrderDetail')
const A = (name) => lazy(() => import('./pages/customer/Account').then((m) => ({ default: m[name] })))
const Account = A('Account'), Notifications = A('Notifications'), Events = A('Events')
const H = (name) => lazy(() => import('./pages/heritage/Heritage').then((m) => ({ default: m[name] })))
const ExploreIndia = H('ExploreIndia'), StatePage = H('StatePage'), Stories = H('Stories'), StoryDetail = H('StoryDetail')
const Community = lazy(() => import('./pages/community/Community'))

// Role modules
import { StudioProvider } from './pages/artisan/StudioContext'
const ST = (name) => lazy(() => import('./pages/artisan/StudioPages').then((m) => ({ default: m[name] })))
const StudioHome = ST('StudioHome'), StudioProfile = ST('StudioProfile'), StudioVerification = ST('StudioVerification'), StudioProducts = ST('StudioProducts'), ProductForm = ST('ProductForm'), StudioOrders = ST('StudioOrders'), StudioAnalytics = ST('StudioAnalytics'), StudioReviews = ST('StudioReviews'), StudioStories = ST('StudioStories')
const StudioOnboarding = lazy(() => import('./pages/artisan/StudioPages').then((m) => ({ default: () => <m.StudioProfile onboarding /> })))
import { NgoProvider } from './pages/ngo/NgoPages'
const N = (name) => lazy(() => import('./pages/ngo/NgoPages').then((m) => ({ default: m[name] })))
const NgoHome = N('NgoHome'), NgoProfile = N('NgoProfile'), NgoVerification = N('NgoVerification'), DiscoverArtisans = N('DiscoverArtisans'), Collaborations = N('Collaborations'), CreateEvent = N('CreateEvent'), ManageEvents = N('ManageEvents'), Registrations = N('Registrations'), NgoAnnouncements = N('NgoAnnouncements')
const NgoOnboarding = lazy(() => import('./pages/ngo/NgoPages').then((m) => ({ default: () => <m.NgoProfile onboarding /> })))
const AD = (name) => lazy(() => import('./pages/admin/AdminPages').then((m) => ({ default: m[name] })))
const AdminHome = AD('AdminHome'), AdminUsers = AD('AdminUsers'), AdminVerifications = AD('AdminVerifications'), AdminProducts = AD('AdminProducts'), AdminOrders = AD('AdminOrders'), AdminReviews = AD('AdminReviews'), AdminComplaints = AD('AdminComplaints'), AdminEvents = AD('AdminEvents'), AdminAnnouncements = AD('AdminAnnouncements'), AdminAnalytics = AD('AdminAnalytics'), AdminSettings = AD('AdminSettings')

const STUDIO_NAV = [
  { to: '/studio', icon: LayoutDashboard, label: 'Overview', end: true }, { to: '/studio/products', icon: Package, label: 'Products & inventory' }, { to: '/studio/products/new', icon: Plus, label: 'Add product' },
  { to: '/studio/orders', icon: ShoppingBag, label: 'Orders' }, { to: '/studio/analytics', icon: BarChart3, label: 'Analytics & earnings' }, { to: '/studio/reviews', icon: Star, label: 'Reviews' },
  { to: '/studio/stories', icon: BookOpen, label: 'Stories' }, { to: '/studio/profile', icon: User, label: 'Storefront profile' }, { to: '/studio/verification', icon: ShieldCheck, label: 'Verification' },
]
const NGO_NAV = [
  { to: '/ngo', icon: LayoutDashboard, label: 'Overview', end: true }, { to: '/ngo/artisans', icon: Search, label: 'Discover artisans' }, { to: '/ngo/collaborations', icon: Handshake, label: 'Collaborations' },
  { to: '/ngo/events', icon: Calendar, label: 'Events', end: true }, { to: '/ngo/events/new', icon: Plus, label: 'Create event' }, { to: '/ngo/announcements', icon: Megaphone, label: 'Announcements' },
  { to: '/ngo/profile', icon: User, label: 'Organisation profile' }, { to: '/ngo/verification', icon: ShieldCheck, label: 'Verification' },
]
const ADMIN_NAV = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true }, { to: '/admin/users', icon: Users, label: 'Users' }, { to: '/admin/verifications', icon: ShieldCheck, label: 'Verifications' },
  { to: '/admin/products', icon: PackageCheck, label: 'Product moderation' }, { to: '/admin/orders', icon: ShoppingBag, label: 'Orders' }, { to: '/admin/reviews', icon: Star, label: 'Reviews' },
  { to: '/admin/complaints', icon: MessageSquareWarning, label: 'Complaints' }, { to: '/admin/events', icon: Calendar, label: 'Events' }, { to: '/admin/announcements', icon: Megaphone, label: 'Announcements' },
  { to: '/admin/analytics', icon: FileBarChart, label: 'Analytics & reports' }, { to: '/admin/settings', icon: Settings, label: 'Settings' },
]

function NotFound() {
  return <div className="container-x py-20"><Empty title="Page not found" text="The page you are looking for does not exist." action={<Link to="/" className="btn-primary">Back to KalaSetu</Link>} /></div>
}

export default function App() {
  const { loading } = useAuth()
  const [splash, setSplash] = useState(() => !sessionStorage.getItem('kalasetu_splash'))
  const done = () => { sessionStorage.setItem('kalasetu_splash', '1'); setSplash(false) }
  return (
    <>
      <AnimatePresence>{splash && <Splash onDone={done} />}</AnimatePresence>
      {loading ? <FullLoader /> : (
        <Suspense fallback={<FullLoader />}>
          <Routes>
            {/* Entry flow & auth */}
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/welcome" element={<Welcome />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/profile-setup" element={<RequireAuth><ProfileSetup /></RequireAuth>} />

            {/* Marketplace (public browsing, auth where needed) */}
            <Route element={<SiteLayout />}>
              <Route path="/" element={<Landing />} />
              <Route path="/home" element={<Home />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/categories" element={<Categories />} />
              <Route path="/product/:id" element={<ProductDetail />} />
              <Route path="/artisans" element={<ArtisansDirectory />} />
              <Route path="/artisans/:id" element={<ArtisanProfile />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
              <Route path="/order-confirmation" element={<RequireAuth><OrderConfirmation /></RequireAuth>} />
              <Route path="/orders" element={<RequireAuth><Orders /></RequireAuth>} />
              <Route path="/orders/:id" element={<RequireAuth><OrderDetail /></RequireAuth>} />
              <Route path="/account" element={<RequireAuth><Account /></RequireAuth>} />
              <Route path="/notifications" element={<RequireAuth><Notifications /></RequireAuth>} />
              <Route path="/events" element={<Events />} />
              <Route path="/india" element={<ExploreIndia />} />
              <Route path="/india/:slug" element={<StatePage />} />
              <Route path="/stories" element={<Stories />} />
              <Route path="/stories/:id" element={<StoryDetail />} />
              <Route path="/community" element={<Community />} />
            </Route>

            {/* Artisan studio */}
            <Route path="/studio" element={<RequireAuth roles={['artisan']}><StudioProvider><DashboardLayout items={STUDIO_NAV} title="Artisan studio" /></StudioProvider></RequireAuth>}>
              <Route index element={<StudioHome />} />
              <Route path="onboarding" element={<StudioOnboarding />} />
              <Route path="profile" element={<StudioProfile />} />
              <Route path="verification" element={<StudioVerification />} />
              <Route path="products" element={<StudioProducts />} />
              <Route path="products/new" element={<ProductForm />} />
              <Route path="products/:id/edit" element={<ProductForm />} />
              <Route path="orders" element={<StudioOrders />} />
              <Route path="analytics" element={<StudioAnalytics />} />
              <Route path="reviews" element={<StudioReviews />} />
              <Route path="stories" element={<StudioStories />} />
            </Route>

            {/* NGO */}
            <Route path="/ngo" element={<RequireAuth roles={['ngo']}><NgoProvider><DashboardLayout items={NGO_NAV} title="NGO workspace" accent="forest" /></NgoProvider></RequireAuth>}>
              <Route index element={<NgoHome />} />
              <Route path="onboarding" element={<NgoOnboarding />} />
              <Route path="profile" element={<NgoProfile />} />
              <Route path="verification" element={<NgoVerification />} />
              <Route path="artisans" element={<DiscoverArtisans />} />
              <Route path="collaborations" element={<Collaborations />} />
              <Route path="events" element={<ManageEvents />} />
              <Route path="events/new" element={<CreateEvent />} />
              <Route path="events/:type/:id/registrations" element={<Registrations />} />
              <Route path="announcements" element={<NgoAnnouncements />} />
            </Route>

            {/* Admin (UI guard only; every query is protected by RLS using the database role) */}
            <Route path="/admin" element={<RequireAuth roles={['admin']} loginPath="/admin/login"><DashboardLayout items={ADMIN_NAV} title="Administration" accent="ink" /></RequireAuth>}>
              <Route index element={<AdminHome />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="verifications" element={<AdminVerifications />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="reviews" element={<AdminReviews />} />
              <Route path="complaints" element={<AdminComplaints />} />
              <Route path="events" element={<AdminEvents />} />
              <Route path="announcements" element={<AdminAnnouncements />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      )}
    </>
  )
}
