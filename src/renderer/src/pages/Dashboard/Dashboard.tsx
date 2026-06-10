import { useEffect, useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import AppCard from '../../components/AppCard'
import CatalogModal from '../../components/CatalogModal'
import AppSettingsModal from '../../components/AppSettingsModal'
import AppLockModal from '../../components/AppLockModal'
import UnlockModal from '../../components/UnlockModal'
import DisplayModeModal from '../../components/DisplayModeModal'
import AppDetailsModal from '../../components/AppDetailsModal'
import AppEditModal from '../../components/AppEditModal'
import AppIcon from '../../components/AppIcon'
import { useAppStore } from '../../store/appStore'
import type { AppRecord } from '../../env'
import { normalizeWindowPreset } from '@shared/windowPresets'
import { UI_COPY } from '@shared/uiCopy'

export default function Dashboard() {
  const {
    apps,
    appLimit,
    isPremium,
    loading,
    pendingUnlockAppId,
    pendingLayoutAppId,
    clearPendingUnlock,
    clearPendingLayout,
    fetchApps,
    confirmLayoutAndOpen,
    setAppLayout,
    editApp,
    requestOpen
  } = useAppStore(
    useShallow((s) => ({
      apps: s.apps,
      appLimit: s.appLimit,
      isPremium: s.isPremium,
      loading: s.loading,
      pendingUnlockAppId: s.pendingUnlockAppId,
      pendingLayoutAppId: s.pendingLayoutAppId,
      clearPendingUnlock: s.clearPendingUnlock,
      clearPendingLayout: s.clearPendingLayout,
      fetchApps: s.fetchApps,
      confirmLayoutAndOpen: s.confirmLayoutAndOpen,
      setAppLayout: s.setAppLayout,
      editApp: s.editApp,
      requestOpen: s.requestOpen
    }))
  )
  const [showCatalog, setShowCatalog] = useState(false)
  const [settingsApp, setSettingsApp] = useState<AppRecord | null>(null)
  const [lockApp, setLockApp] = useState<AppRecord | null>(null)
  const [detailsApp, setDetailsApp] = useState<AppRecord | null>(null)
  const [editAppRecord, setEditAppRecord] = useState<AppRecord | null>(null)
  const [changeDisplayApp, setChangeDisplayApp] = useState<AppRecord | null>(null)
  const [search, setSearch] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)

  const filtered = apps.filter((a) => a.name.toLowerCase().includes(search.toLowerCase()))
  const recentApps = useMemo(
    () =>
      [...apps]
        .filter((a) => a.last_opened)
        .sort((a, b) => (b.last_opened ?? '').localeCompare(a.last_opened ?? ''))
        .slice(0, 6),
    [apps]
  )
  const atLimit = !isPremium && apps.length >= appLimit
  const unlockApp = pendingUnlockAppId ? apps.find((a) => a.id === pendingUnlockAppId) : null
  const layoutApp = pendingLayoutAppId ? apps.find((a) => a.id === pendingLayoutAppId) : null
  const showRecent = !search.trim() && recentApps.length > 0

  useEffect(() => {
    const focus = () => searchRef.current?.focus()
    window.addEventListener('webcell:focus-search', focus)
    return () => window.removeEventListener('webcell:focus-search', focus)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return
      const num = Number.parseInt(e.key, 10)
      if (num >= 1 && num <= 9 && recentApps[num - 1]) {
        e.preventDefault()
        void requestOpen(recentApps[num - 1].id)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [recentApps, requestOpen])

  return (
    <div className="flex-1 bg-surface overflow-auto dashboard-scroll">
      <div className="page-header flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="page-title">{UI_COPY.yourApps}</h1>
          <p className="page-subtitle">
            {UI_COPY.appsInstalled(apps.length)}
            {!isPremium && apps.length < appLimit && ` · ${appLimit - apps.length} slots left`}
            <span className="hidden sm:inline text-muted-2"> · / search · Ctrl+K · Ctrl+1–9 recent</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            ref={searchRef}
            className="input-field w-56"
            placeholder="Search apps… ( / )"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            onClick={() => !atLimit && setShowCatalog(true)}
            disabled={atLimit}
            className="btn-primary disabled:opacity-40"
          >
            {UI_COPY.addAppButton}
          </button>
        </div>
      </div>

      <div className="p-8">
        {atLimit && (
          <div className="mb-6 p-4 rounded-xl border border-accent/25 bg-accent/5">
            <p className="text-white text-sm font-medium">You&apos;ve reached the free app limit</p>
            <p className="text-muted text-xs mt-1">{UI_COPY.appLimitHint}</p>
          </div>
        )}

        {loading && apps.length === 0 ? (
          <div className="flex items-center justify-center h-48">
            <p className="text-muted text-sm">Loading apps…</p>
          </div>
        ) : apps.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[420px] text-center">
            <div className="w-20 h-20 rounded-2xl bg-surface-card border border-border flex items-center justify-center text-3xl text-muted mb-6">
              ⊞
            </div>
            <h2 className="text-white text-xl font-bold">{UI_COPY.emptyTitle}</h2>
            <p className="text-muted text-sm mt-2 max-w-sm leading-relaxed">{UI_COPY.emptyBody}</p>
            <button onClick={() => setShowCatalog(true)} className="btn-primary mt-6">
              {UI_COPY.addFromCatalog}
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <p className="text-white font-medium">No apps match &ldquo;{search}&rdquo;</p>
            <button type="button" onClick={() => setSearch('')} className="text-sm text-accent-hover mt-3 hover:underline">
              Clear search
            </button>
          </div>
        ) : (
          <>
            {showRecent && (
              <section className="mb-8">
                <div className="flex items-center gap-2.5 mb-3">
                  <h2 className="installed-section-title text-base">Recently opened</h2>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {recentApps.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => void requestOpen(app.id)}
                      className="recent-app-chip shrink-0"
                      title={app.name}
                    >
                      <div className="w-10 h-10 rounded-xl overflow-hidden ring-1 ring-border">
                        <AppIcon appId={app.id} name={app.name} iconUrl={app.icon_url} />
                      </div>
                      <span className="text-xs font-medium truncate max-w-[88px]">{app.name}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <div className="flex items-center gap-2.5 mb-5">
              <h2 className="installed-section-title">{UI_COPY.installedSection}</h2>
              <span className="installed-count">{filtered.length}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filtered.map((app) => (
                <AppCard
                  key={app.id}
                  app={app}
                  onOpenSettings={setSettingsApp}
                  onConfigureLock={setLockApp}
                  onViewDetails={setDetailsApp}
                  onEdit={setEditAppRecord}
                  onChangeDisplay={setChangeDisplayApp}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {showCatalog && <CatalogModal onClose={() => setShowCatalog(false)} />}
      {settingsApp && (
        <AppSettingsModal
          app={settingsApp}
          onClose={() => setSettingsApp(null)}
          onChangeDisplay={(app) => {
            setSettingsApp(null)
            setChangeDisplayApp(app)
          }}
          onConfigureLock={(app) => {
            setSettingsApp(null)
            setLockApp(app)
          }}
        />
      )}
      {lockApp && (
        <AppLockModal app={lockApp} onClose={() => setLockApp(null)} onUpdated={() => fetchApps()} />
      )}
      {unlockApp && (
        <UnlockModal appId={unlockApp.id} appName={unlockApp.name} onClose={clearPendingUnlock} />
      )}
      {layoutApp && (
        <DisplayModeModal
          appName={layoutApp.name}
          icon={layoutApp.icon_url}
          currentPreset={normalizeWindowPreset(layoutApp.window_preset)}
          purpose="launch"
          onClose={clearPendingLayout}
          onConfirm={(config) => confirmLayoutAndOpen(layoutApp.id, config)}
        />
      )}
      {changeDisplayApp && (
        <DisplayModeModal
          appName={changeDisplayApp.name}
          icon={changeDisplayApp.icon_url}
          currentPreset={normalizeWindowPreset(changeDisplayApp.window_preset)}
          purpose="change"
          onClose={() => setChangeDisplayApp(null)}
          onConfirm={async (config) => {
            await setAppLayout(changeDisplayApp.id, config)
            setChangeDisplayApp(null)
          }}
        />
      )}
      {detailsApp && <AppDetailsModal app={detailsApp} onClose={() => setDetailsApp(null)} />}
      {editAppRecord && (
        <AppEditModal
          app={editAppRecord}
          onClose={() => setEditAppRecord(null)}
          onSave={async (updates) => {
            await editApp(editAppRecord.id, updates)
          }}
        />
      )}
    </div>
  )
}
