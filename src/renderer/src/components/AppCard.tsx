import { memo, useState } from 'react'
import type { AppRecord } from '../env'
import { useAppStore } from '../store/appStore'
import { useSpaceStore } from '../store/spaceStore'
import { useAppBadgeCount } from '../store/notificationBadgeStore'
import { getWindowPresetLabel } from '@shared/windowPresets'
import { appHasCatalogUpdate } from '@shared/catalogUpdates'
import { toast } from '../store/toastStore'
import { UI_COPY } from '@shared/uiCopy'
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
}

function AppCard({
  app,
  onOpenSettings,
  onConfigureLock,
  onViewDetails,
  onEdit,
  onChangeDisplay
}: AppCardProps) {
  const requestOpen = useAppStore((s) => s.requestOpen)
  const updateFromCatalog = useAppStore((s) => s.updateFromCatalog)
  const cloneApp = useAppStore((s) => s.cloneApp)
  const reinstallApp = useAppStore((s) => s.reinstallApp)
  const createDesktopShortcut = useAppStore((s) => s.createDesktopShortcut)
  const badgeCount = useAppBadgeCount(app.id)
  const spaces = useSpaceStore((s) => s.spaces)
  const [updating, setUpdating] = useState(false)
  const [showAssignSpace, setShowAssignSpace] = useState(false)
  const [showUninstall, setShowUninstall] = useState(false)

  const assignedSpace = spaces.find((s) => s.id === app.space_id)
  const screenLabel = getWindowPresetLabel(app.window_preset)
  const isLocked = Boolean(app.lock_pin_hash)
  const hasUpdate = appHasCatalogUpdate(app)
  const badgeLabel = badgeCount > 99 ? '99+' : String(badgeCount)

  const handleOpen = () => requestOpen(app.id)

  const keepScrollOnClick = (e: React.MouseEvent) => {
    e.preventDefault()
  }

  const handleUpdate = async (e: React.MouseEvent) => {
    e.stopPropagation()
    setUpdating(true)
    try {
      await updateFromCatalog(app.id)
      toast.success('Updated — reload the app window')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed')
    } finally {
      setUpdating(false)
    }
  }

  const handleMenu = async (action: AppMenuAction) => {
    try {
      switch (action) {
        case 'assign-space':
          setShowAssignSpace(true)
          break
        case 'clone':
          await cloneApp(app.id)
          toast.success('New instance added')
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
          toast.success(UI_COPY.resetSuccess)
          break
        case 'shortcut': {
          await createDesktopShortcut(app.id)
          toast.success(UI_COPY.shortcutSuccess)
          break
        }
        case 'uninstall':
          setShowUninstall(true)
          break
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed')
    }
  }

  return (
    <>
      <article className="app-card group">
        <div className="app-card-menu">
          <AppContextMenu app={app} onAction={handleMenu} />
        </div>

        <div className="app-card-icon-slot">
          <button
            type="button"
            onMouseDown={keepScrollOnClick}
            onClick={handleOpen}
            className="app-card-icon-wrap"
            title={`Open ${app.name}`}
          >
            <AppIcon
              appId={app.id}
              name={app.name}
              iconUrl={app.icon_url}
              className="w-full h-full object-cover rounded-[22%]"
            />
            {isLocked && (
              <span className="app-card-lock" title="PIN locked">
                🔒
              </span>
            )}
          </button>
          <span
            className={`app-card-badge${badgeCount > 0 ? '' : ' app-card-badge-empty'}`}
            title={badgeCount > 0 ? `${badgeCount} unread notification${badgeCount === 1 ? '' : 's'}` : undefined}
            aria-hidden={badgeCount === 0}
            aria-label={badgeCount > 0 ? `${badgeCount} unread` : undefined}
          >
            {badgeLabel}
          </span>
        </div>

        <div className="app-card-body">
          <div className="app-card-title-row">
            <button
              type="button"
              onMouseDown={keepScrollOnClick}
              onClick={handleOpen}
              className="app-card-title"
              title={app.name}
            >
              {app.name}
            </button>
            <span
              className={`app-card-notify-pill${badgeCount > 0 ? '' : ' app-card-notify-pill-empty'}`}
              title={badgeCount > 0 ? `${badgeCount} unread` : undefined}
              aria-hidden={badgeCount === 0}
            >
              {badgeLabel}
            </span>
          </div>

          <p className="app-card-meta">
            {screenLabel}
            {isLocked ? ' · Locked' : ''}
          </p>

          {assignedSpace && (
            <button
              type="button"
              onClick={() => setShowAssignSpace(true)}
              className="app-card-space"
            >
              {assignedSpace.icon} {assignedSpace.name}
            </button>
          )}

          <div className="app-card-actions">
            <button
              type="button"
              onMouseDown={keepScrollOnClick}
              onClick={handleOpen}
              className="app-card-btn-open"
            >
              {isLocked ? 'Unlock & Open' : 'Open'}
            </button>
            {hasUpdate && (
              <button
                type="button"
                onClick={handleUpdate}
                disabled={updating}
                className="app-card-btn-update"
              >
                {updating ? '…' : 'Update'}
              </button>
            )}
          </div>
        </div>
      </article>

      {showAssignSpace && <AssignSpaceModal app={app} onClose={() => setShowAssignSpace(false)} />}
      {showUninstall && <UninstallAppModal app={app} onClose={() => setShowUninstall(false)} />}
    </>
  )
}

export default memo(AppCard)
