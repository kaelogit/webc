import { useParams, useNavigate } from 'react-router-dom'
import { useSpaceStore } from '../../store/spaceStore'
import { useAppStore } from '../../store/appStore'
import AppCard from '../../components/AppCard'
import AppSettingsModal from '../../components/AppSettingsModal'
import AppLockModal from '../../components/AppLockModal'
import UnlockModal from '../../components/UnlockModal'
import DisplayModeModal from '../../components/DisplayModeModal'
import AppDetailsModal from '../../components/AppDetailsModal'
import AppEditModal from '../../components/AppEditModal'
import { useState } from 'react'
import type { AppRecord } from '../../env'
import { normalizeWindowPreset } from '@shared/windowPresets'

export default function SpaceView() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { spaces } = useSpaceStore()
  const {
    apps,
    pendingUnlockAppId,
    pendingLayoutAppId,
    clearPendingUnlock,
    clearPendingLayout,
    fetchApps,
    confirmLayoutAndOpen,
    setAppLayout,
    editApp
  } = useAppStore()
  const [settingsApp, setSettingsApp] = useState<AppRecord | null>(null)
  const [lockApp, setLockApp] = useState<AppRecord | null>(null)
  const [detailsApp, setDetailsApp] = useState<AppRecord | null>(null)
  const [editAppRecord, setEditAppRecord] = useState<AppRecord | null>(null)
  const [changeDisplayApp, setChangeDisplayApp] = useState<AppRecord | null>(null)

  const space = spaces.find((s) => s.id === id)
  const spaceApps = apps.filter((a) => a.space_id === id)
  const unlockApp = pendingUnlockAppId ? apps.find((a) => a.id === pendingUnlockAppId) : null
  const layoutApp = pendingLayoutAppId ? apps.find((a) => a.id === pendingLayoutAppId) : null

  if (!space) {
    return (
      <div className="flex-1 bg-surface flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted text-sm">Space not found</p>
          <button onClick={() => navigate('/spaces')} className="text-accent-hover text-sm mt-2 hover:underline">
            Back to Spaces
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 bg-surface overflow-auto">
      <div className="page-header flex items-center gap-4">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
          style={{ backgroundColor: `${space.color}22` }}
        >
          {space.icon}
        </div>
        <div>
          <h1 className="page-title">{space.name}</h1>
          <p className="page-subtitle">{spaceApps.length} apps in this space</p>
        </div>
      </div>

      <div className="p-8">
        {spaceApps.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted text-sm">No apps in this space yet.</p>
            <p className="text-muted-2 text-xs mt-1">Assign apps from All Apps using the space dropdown.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {spaceApps.map((app) => (
              <AppCard
                key={app.id}
                app={app}
                onOpenSettings={setSettingsApp}
                onConfigureLock={setLockApp}
                onViewDetails={setDetailsApp}
                onEdit={setEditAppRecord}
                onChangeDisplay={setChangeDisplayApp}
                showSpacePicker
              />
            ))}
          </div>
        )}
      </div>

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
      {lockApp && <AppLockModal app={lockApp} onClose={() => setLockApp(null)} onUpdated={() => fetchApps()} />}
      {unlockApp && <UnlockModal appId={unlockApp.id} appName={unlockApp.name} onClose={clearPendingUnlock} />}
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
          onSave={async (updates) => editApp(editAppRecord.id, updates)}
        />
      )}
    </div>
  )
}
