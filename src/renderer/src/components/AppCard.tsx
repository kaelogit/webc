import { useState } from 'react'
import type { AppRecord } from '../env'
import { useAppStore } from '../store/appStore'
import { useSpaceStore } from '../store/spaceStore'
import { getWindowPresetLabel } from '@shared/windowPresets'
import { appHasCatalogUpdate } from '@shared/catalogUpdates'
import AppContextMenu, { type AppMenuAction } from './AppContextMenu'
import AssignSpaceModal from './AssignSpaceModal'
import UninstallAppModal from './UninstallAppModal'
import AppIcon from './AppIcon'

interface AppCardProps {
  app: AppRecord
  onOpenSettings: (app: AppRecord) => void
  onConfigureLock: (app: AppRecord) => void
  onViewDetails: (app: AppRecord) => void
  onEdit: (app: AppRecord) => void
  onChangeDisplay: (app: AppRecord) => void
  showSpacePicker?: boolean
}

export default function AppCard({
  app,
  onOpenSettings,
  onConfigureLock,
  onViewDetails,
  onEdit,
  onChangeDisplay
}: AppCardProps) {
  const { requestOpen, updateFromCatalog, cloneApp, reinstallApp, createDesktopShortcut } =
    useAppStore()
  const { spaces } = useSpaceStore()
  const [updating, setUpdating] = useState(false)
  const [msg, setMsg] = useState('')
  const [showAssignSpace, setShowAssignSpace] = useState(false)
  const [showUninstall, setShowUninstall] = useState(false)

  const assignedSpace = spaces.find((s) => s.id === app.space_id)
  const screenLabel = getWindowPresetLabel(app.window_preset)
  const isLocked = Boolean(app.lock_pin_hash)
  const hasUpdate = appHasCatalogUpdate(app)

  const handleOpen = () => requestOpen(app.id)

  const handleUpdate = async (e: React.MouseEvent) => {
    e.stopPropagation()
    setUpdating(true)
    setMsg('')
    try {
      await updateFromCatalog(app.id)
      setMsg('Updated — latest version applied')
      setTimeout(() => setMsg(''), 3000)
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Update failed')
    } finally {
      setUpdating(false)
    }
  }

  const handleMenu = async (action: AppMenuAction) => {
    setMsg('')
    try {
      switch (action) {
        case 'assign-space':
          setShowAssignSpace(true)
          break
        case 'clone':
          await cloneApp(app.id)
          setMsg('App cloned')
          break
        case 'details':
          onViewDetails(app)
          break
        case 'settings':
          onOpenSettings(app)
          break
        case 'display':
          onChangeDisplay(app)
          break
        case 'lock':
          onConfigureLock(app)
          break
        case 'edit':
          onEdit(app)
          break
        case 'reinstall':
          await reinstallApp(app.id)
          setMsg('Reinstalled')
          break
        case 'shortcut': {
          await createDesktopShortcut(app.id)
          setMsg('Shortcut created on desktop')
          break
        }
        case 'uninstall':
          setShowUninstall(true)
          break
      }
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Action failed')
    }
  }

  return (
    <>
      <div className="app-card group">
        <div className="flex items-start gap-3">
          <div className="relative w-12 h-12 rounded-xl bg-surface-hover ring-1 ring-border flex items-center justify-center shrink-0 overflow-hidden">
            <AppIcon appId={app.id} name={app.name} iconUrl={app.icon_url} />
            {isLocked && (
              <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-surface-card rounded-full flex items-center justify-center text-[9px] ring-1 ring-border">
                🔒
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-white font-semibold truncate">{app.name}</h3>
                <p className="text-[11px] text-muted mt-0.5">{screenLabel}</p>
              </div>
              <AppContextMenu app={app} onAction={handleMenu} />
            </div>
            {assignedSpace && (
              <button
                type="button"
                onClick={() => setShowAssignSpace(true)}
                className="mt-2 text-[10px] px-2 py-0.5 rounded-md bg-surface-hover text-muted border border-border hover:text-white transition"
              >
                {assignedSpace.icon} {assignedSpace.name}
              </button>
            )}
          </div>
        </div>

        {msg && <p className="text-[11px] text-accent-hover mt-2">{msg}</p>}

        <div className="flex gap-2 mt-3">
          <button onClick={handleOpen} className="flex-1 btn-primary py-2 text-xs">
            {isLocked ? 'Unlock & Open' : 'Open'}
          </button>
          {hasUpdate && (
            <button onClick={handleUpdate} disabled={updating} className="btn-secondary py-2 text-xs px-3 shrink-0">
              {updating ? '…' : 'Update'}
            </button>
          )}
        </div>
      </div>

      {showAssignSpace && <AssignSpaceModal app={app} onClose={() => setShowAssignSpace(false)} />}
      {showUninstall && <UninstallAppModal app={app} onClose={() => setShowUninstall(false)} />}
    </>
  )
}
