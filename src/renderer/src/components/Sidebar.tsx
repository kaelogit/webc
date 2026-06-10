import { useEffect, useMemo, useState } from 'react'
import { getClientAdminEmails, isAdminEmail } from '@shared/admin'
import { useSpaceStore } from '../store/spaceStore'
import { useAppStore } from '../store/appStore'
import { useAuthStore } from '../store/authStore'
import CreateSpaceModal from './CreateSpaceModal'
import LogoMark from './LogoMark'
import {
  formatTrialDaysLeft,
  getPlanBadgeTitle,
  getTrialPaySoonMessage,
  isActiveTrial,
  trialUrgencyTone
} from '@shared/planDisplay'

const NAV_ITEMS = [
  { icon: '◫', label: 'Apps', path: '/' },
  { icon: '⊞', label: 'Catalog', path: '/catalog' },
  { icon: '◈', label: 'Security', path: '/security' },
  { icon: '◉', label: 'Proxy Store', path: '/proxy-store' },
  { icon: '✉', label: 'SMS Store', path: '/sms-store' },
  { icon: '⚙', label: 'Settings', path: '/settings' }
] as const

interface SidebarProps {
  activePath: string
  onNavigate: (path: string) => void
  trialDays?: number | null
  isPaidPremium?: boolean
  isPremium?: boolean
}

export default function Sidebar({
  activePath,
  onNavigate,
  trialDays,
  isPaidPremium: paidPremiumProp,
  isPremium: premiumProp
}: SidebarProps) {
  const { spaces } = useSpaceStore()
  const { apps, appLimit, isPremium: storePremium } = useAppStore()
  const { user, isConfigured } = useAuthStore()
  const isPremium = premiumProp ?? storePremium
  const isPaidPremium = paidPremiumProp ?? false
  const onTrial = isActiveTrial(trialDays)
  const trialUrgency = onTrial && trialDays != null ? trialUrgencyTone(trialDays) : 'calm'
  const [showCreateSpace, setShowCreateSpace] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    void window.webcell.preferences.get().then((prefs) => setCollapsed(prefs.sidebarCollapsed))
  }, [])

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev
      void window.webcell.preferences.update({ sidebarCollapsed: next })
      return next
    })
  }

  const isAdmin = useMemo(
    () => isAdminEmail(user?.email, getClientAdminEmails()),
    [user?.email]
  )

  const isActive = (path: string) => {
    if (path === '/') return activePath === '/'
    if (path === '/proxy-store' || path === '/sms-store') return activePath === path
    return activePath === path || activePath.startsWith(`${path}/`)
  }

  return (
    <>
      <aside
        className={`h-screen bg-surface-raised border-r border-border flex flex-col transition-all duration-200 ${
          collapsed ? 'w-[72px] min-w-[72px]' : 'w-[240px] min-w-[240px]'
        }`}
      >
        <div className={`px-4 py-5 flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
          <LogoMark size={collapsed ? 'sm' : 'sm'} />
          {!collapsed && (
            <div className="min-w-0">
              <span className="text-white font-bold text-base tracking-tight">WebCell</span>
              <p className="text-[10px] text-muted uppercase tracking-widest">Desktop Apps</p>
            </div>
          )}
        </div>

        {!collapsed && (
          <div className="mx-4 mb-5">
            {isPaidPremium || isAdmin ? (
              <div className="rounded-xl px-3 py-2.5 bg-gradient-to-r from-accent/15 to-accent/5 border border-accent/20">
                <span className="text-accent-hover text-xs font-semibold">
                  {getPlanBadgeTitle({ isAdmin, isPaidPremium })}
                </span>
              </div>
            ) : onTrial && trialDays != null ? (
              <div
                className={`rounded-xl px-3 py-2.5 border ${
                  trialUrgency === 'urgent'
                    ? 'bg-amber-500/10 border-amber-500/30'
                    : trialUrgency === 'soon'
                      ? 'bg-accent/10 border-accent/30'
                      : 'bg-gradient-to-r from-accent/15 to-accent/5 border-accent/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-accent-hover text-xs font-semibold">Premium trial</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      trialUrgency === 'urgent'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-accent/20 text-accent-hover'
                    }`}
                  >
                    {formatTrialDaysLeft(trialDays)}
                  </span>
                </div>
                <p
                  className={`text-[11px] mt-2 leading-relaxed ${
                    trialUrgency === 'urgent' ? 'text-amber-200' : 'text-muted'
                  }`}
                >
                  {getTrialPaySoonMessage(trialDays)}
                </p>
                <button
                  type="button"
                  className="text-[11px] text-accent-hover font-semibold hover:text-white mt-2 transition"
                  onClick={() => onNavigate('/upgrade')}
                >
                  Subscribe to keep Premium →
                </button>
              </div>
            ) : (
              <div className="rounded-xl px-3 py-2.5 bg-surface-card border border-border">
                <div className="flex items-center justify-between">
                  <span className="text-muted text-xs font-medium">Free plan</span>
                  <button
                    className="text-xs text-accent-hover font-semibold hover:text-white transition"
                    onClick={() => onNavigate('/upgrade')}
                  >
                    Upgrade
                  </button>
                </div>
                <div className="mt-2 h-1 rounded-full bg-surface-hover overflow-hidden">
                  <div
                    className="h-full bg-accent rounded-full transition-all"
                    style={{ width: `${Math.min(100, (apps.length / appLimit) * 100)}%` }}
                  />
                </div>
                <p className="text-[11px] text-muted mt-1.5">
                  {apps.length} / {appLimit} apps
                </p>
              </div>
            )}
          </div>
        )}

        <nav className="px-2 space-y-0.5">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.path}
              onClick={() => onNavigate(item.path)}
              title={collapsed ? item.label : undefined}
              className={`nav-item ${collapsed ? 'justify-center px-2' : ''} ${
                isActive(item.path) ? 'nav-item-active' : 'nav-item-inactive'
              }`}
            >
              <span className={`${collapsed ? '' : 'w-5'} text-center text-base opacity-80`}>
                {item.icon}
              </span>
              {!collapsed && <span>{item.label}</span>}
            </button>
          ))}
          {isAdmin && (
            <button
              onClick={() => onNavigate('/admin')}
              title={collapsed ? 'Admin Dashboard' : undefined}
              className={`nav-item ${collapsed ? 'justify-center px-2' : ''} ${
                isActive('/admin') ? 'nav-item-active' : 'nav-item-inactive'
              }`}
            >
              <span className={`${collapsed ? '' : 'w-5'} text-center text-base opacity-80`}>🛡</span>
              {!collapsed && <span>Admin Dashboard</span>}
            </button>
          )}
        </nav>

        {!collapsed && (
          <div className="mt-6 px-4 flex-1 overflow-auto">
            <div className="flex items-center justify-between mb-2 px-1">
              <button
                onClick={() => onNavigate('/spaces')}
                className={`text-[11px] uppercase tracking-wider font-semibold ${
                  activePath.startsWith('/space') ? 'text-accent-hover' : 'text-muted hover:text-white'
                }`}
              >
                Spaces
              </button>
              <button
                onClick={() => setShowCreateSpace(true)}
                className="w-6 h-6 flex items-center justify-center rounded-md text-muted hover:text-white hover:bg-surface-hover transition text-sm"
                title="New space"
              >
                +
              </button>
            </div>
            <div className="space-y-0.5">
              {spaces.length === 0 ? (
                <button
                  type="button"
                  onClick={() => setShowCreateSpace(true)}
                  className="w-full text-left text-xs text-muted hover:text-accent-hover px-3 py-2 rounded-lg hover:bg-surface-hover transition"
                >
                  + Create your first space
                </button>
              ) : (
                spaces.map((space) => (
                  <button
                    key={space.id}
                    onClick={() => onNavigate(`/space/${space.id}`)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition ${
                      activePath === `/space/${space.id}`
                        ? 'bg-accent/10 text-accent-hover border border-accent/20'
                        : 'text-muted hover:bg-surface-hover hover:text-white border border-transparent'
                    }`}
                  >
                    <span>{space.icon}</span>
                    <span className="truncate">{space.name}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        <div className="p-3 border-t border-border space-y-2">
          <button
            type="button"
            onClick={toggleCollapsed}
            className={`w-full btn-secondary py-2 text-xs ${collapsed ? 'px-2' : ''}`}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? '»' : '« Collapse'}
          </button>
          {user ? (
            <button
              type="button"
              onClick={() => onNavigate('/profile')}
              title={collapsed ? 'Profile' : undefined}
              className={`w-full flex items-center gap-2.5 px-2 py-2 rounded-xl transition ${
                activePath === '/profile'
                  ? 'bg-accent/10 border border-accent/20'
                  : 'hover:bg-surface-hover border border-transparent'
              } ${collapsed ? 'justify-center' : ''}`}
            >
              <div className="w-8 h-8 bg-gradient-to-br from-accent/80 to-accent-muted rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
                {user.email?.[0]?.toUpperCase()}
              </div>
              {!collapsed && <span className="text-white text-sm font-medium">Profile</span>}
            </button>
          ) : (
            !collapsed && (
              <p className="text-xs text-muted px-2">{isConfigured ? 'Not signed in' : 'Local only'}</p>
            )
          )}
        </div>
      </aside>

      {showCreateSpace && (
        <CreateSpaceModal
          onClose={() => setShowCreateSpace(false)}
          onCreated={(id) => onNavigate(`/space/${id}`)}
        />
      )}
    </>
  )
}
