import { useState } from 'react'
import AppCard from '../../components/AppCard'
import CatalogModal from '../../components/CatalogModal'
import AppSettingsModal from '../../components/AppSettingsModal'
import AppLockModal from '../../components/AppLockModal'
import UnlockModal from '../../components/UnlockModal'
import DisplayModeModal from '../../components/DisplayModeModal'
import AppDetailsModal from '../../components/AppDetailsModal'
import AppEditModal from '../../components/AppEditModal'
import { useAppStore } from '../../store/appStore'
import type { AppRecord } from '../../env'
import { normalizeWindowPreset } from '@shared/windowPresets'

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
    editApp
  } = useAppStore()
  const [showCatalog, setShowCatalog] = useState(false)
  const [settingsApp, setSettingsApp] = useState<AppRecord | null>(null)
  const [lockApp, setLockApp] = useState<AppRecord | null>(null)
  const [detailsApp, setDetailsApp] = useState<AppRecord | null>(null)
  const [editAppRecord, setEditAppRecord] = useState<AppRecord | null>(null)
  const [changeDisplayApp, setChangeDisplayApp] = useState<AppRecord | null>(null)
  const [search, setSearch] = useState('')

  const filtered = apps.filter((a) => a.name.toLowerCase().includes(search.toLowerCase()))
  const atLimit = !isPremium && apps.length >= appLimit
  const unlockApp = pendingUnlockAppId ? apps.find((a) => a.id === pendingUnlockAppId) : null
  const layoutApp = pendingLayoutAppId ? apps.find((a) => a.id === pendingLayoutAppId) : null

  return (
    <div className="flex-1 bg-surface overflow-auto">
      <div className="page-header flex items-center justify-between">
        <div>
          <h1 className="page-title">Your Apps</h1>
          <p className="page-subtitle">
            {apps.length} installed
            {!isPremium && apps.length < appLimit && ` · ${appLimit - apps.length} slots left`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            className="input-field w-56"
            placeholder="Search apps…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            onClick={() => !atLimit && setShowCatalog(true)}
            disabled={atLimit}
            className="btn-primary disabled:opacity-40"
          >
            + Install App
          </button>
        </div>
      </div>

      <div className="p-8">
        {atLimit && (
          <div className="mb-6 p-4 rounded-xl border border-accent/25 bg-accent/5">
            <p className="text-white text-sm font-medium">You&apos;ve reached the free app limit</p>
            <p className="text-muted text-xs mt-1">Upgrade to Premium for unlimited apps and cloud sync.</p>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center h-48">
            <p className="text-muted text-sm">Loading apps…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[420px] text-center">
            <div className="w-20 h-20 rounded-2xl bg-surface-card border border-border flex items-center justify-center text-3xl text-muted mb-6">
              ⊞
            </div>
            <h2 className="text-white text-xl font-bold">No apps yet</h2>
            <p className="text-muted text-sm mt-2 max-w-sm leading-relaxed">
              Install Instagram, Gmail, Slack and more — each with its own isolated session.
            </p>
            <button onClick={() => setShowCatalog(true)} className="btn-primary mt-6">
              Browse Catalog
            </button>
          </div>
        ) : (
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
