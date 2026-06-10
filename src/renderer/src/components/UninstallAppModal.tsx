import { useState } from 'react'
import type { AppRecord } from '../env'
import { useAppStore } from '../store/appStore'
import { UI_COPY } from '@shared/uiCopy'
import Modal from './Modal'

interface UninstallAppModalProps {
  app: AppRecord
  onClose: () => void
}

export default function UninstallAppModal({ app, onClose }: UninstallAppModalProps) {
  const { deleteApp } = useAppStore()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleUninstall = async () => {
    setLoading(true)
    setError('')
    try {
      await deleteApp(app.id)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to uninstall app')
      setLoading(false)
    }
  }

  return (
    <Modal
      title={UI_COPY.removeAppTitle(app.name)}
      onClose={onClose}
      size="sm"
      closeOnBackdrop={!loading}
      footer={
        <div className="flex gap-3">
          <button type="button" onClick={onClose} disabled={loading} className="btn-secondary flex-1 py-2.5 text-sm">
            Cancel
          </button>
          <button
            type="button"
            onClick={handleUninstall}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 text-red-400 font-semibold text-sm border border-red-500/30 transition disabled:opacity-50"
          >
            {loading ? UI_COPY.removingApp : UI_COPY.removeApp}
          </button>
        </div>
      }
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-xl bg-surface-hover ring-1 ring-border flex items-center justify-center shrink-0 overflow-hidden">
          {app.icon_url ? (
            <img src={app.icon_url} alt="" className="w-full h-full object-cover rounded-xl" />
          ) : (
            <span className="text-lg font-bold text-accent">{app.name.charAt(0)}</span>
          )}
        </div>
        <p className="text-muted text-xs">This action cannot be undone</p>
      </div>
      <p className="text-sm text-muted leading-relaxed">
        The app will be removed from your library. Your local session data, proxy settings, and app lock
        configuration for this app will also be deleted.
      </p>
      {error && <p className="alert-error mt-4">{error}</p>}
    </Modal>
  )
}
