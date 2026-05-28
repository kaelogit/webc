import { useEffect } from 'react'
import { HashRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard/Dashboard'
import SettingsPage from './pages/Settings/Settings'
import ProfilePage from './pages/Profile/Profile'
import UpgradePage from './pages/Upgrade/Upgrade'
import CatalogPage from './pages/Catalog/Catalog'
import SpacesPage from './pages/Spaces/Spaces'
import SpaceView from './pages/Spaces/SpaceView'
import SecurityPage from './pages/Security/Security'
import ProxyStorePage from './pages/ProxyStore/ProxyStore'
import SmsStorePage from './pages/SmsStore/SmsStore'
import Login from './pages/Auth/Login'
import Register from './pages/Auth/Register'
import ForgotPassword from './pages/Auth/ForgotPassword'
import { useAppStore } from './store/appStore'
import { useSpaceStore } from './store/spaceStore'
import { useAuthStore } from './store/authStore'
import { useSubscriptionStore } from './store/subscriptionStore'
import AdminReportsPage from './pages/Admin/AdminReports'
import { getClientAdminEmails, isAdminEmail } from '@shared/admin'
import { useThemeStore } from './store/themeStore'

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore()
  if (!isAdminEmail(user?.email, getClientAdminEmails())) {
    return <Navigate to="/" replace />
  }
  return <>{children}</>
}

function MainShell() {
  const location = useLocation()
  const navigate = useNavigate()
  const fetchApps = useAppStore((s) => s.fetchApps)
  const fetchSpaces = useSpaceStore((s) => s.fetchSpaces)
  const syncWithCloud = useAppStore((s) => s.syncWithCloud)
  const { user } = useAuthStore()
  const { fetchSubscription, trialDaysRemaining, isPremium, isPaidPremium } = useSubscriptionStore()

  useEffect(() => {
    fetchApps()
    fetchSpaces()
  }, [fetchApps, fetchSpaces])

  useEffect(() => {
    if (!user) return
    void (async () => {
      await fetchSubscription()
      const prefs = await window.webcell.preferences.get()
      if (prefs.autoSync) await syncWithCloud()
    })()
  }, [user, fetchSubscription, syncWithCloud])

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        activePath={location.pathname}
        onNavigate={navigate}
        trialDays={trialDaysRemaining}
        isPremium={isPremium}
        isPaidPremium={isPaidPremium}
      />
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/spaces" element={<SpacesPage />} />
          <Route path="/space/:id" element={<SpaceView />} />
          <Route path="/security" element={<SecurityPage />} />
          <Route path="/proxies" element={<Navigate to="/proxy-store?tab=mine" replace />} />
          <Route path="/proxy-store" element={<ProxyStorePage />} />
          <Route path="/sms-store" element={<SmsStorePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/upgrade" element={<UpgradePage />} />
          <Route
            path="/admin/reports"
            element={
              <AdminRoute>
                <AdminReportsPage />
              </AdminRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

function AppRoutes() {
  const { user, initialized, isConfigured } = useAuthStore()

  if (!initialized) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <p className="text-gray-500 text-sm">Loading WebCell...</p>
      </div>
    )
  }

  if (!isConfigured || user) {
    return (
      <Routes>
        <Route path="/*" element={<MainShell />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default function App() {
  const init = useAuthStore((s) => s.init)
  const initTheme = useThemeStore((s) => s.init)

  useEffect(() => {
    initTheme()
    init()
  }, [init, initTheme])

  return (
    <HashRouter>
      <AppRoutes />
    </HashRouter>
  )
}
