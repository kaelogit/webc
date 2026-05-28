import { useEffect, useState } from 'react'
import type { AppRecord } from '../env'
import { useAppStore } from '../store/appStore'

interface UninstallAppModalProps {
  app: AppRecord
  onClose: () => void
}

export default function UninstallAppModal({ app, onClose }: UninstallAppModalProps) {
  const { deleteApp } = useAppStore()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [loading, onClose])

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
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
      onMouseDown={() => !loading && onClose()}
    >
      <div
        className="glass-panel w-full max-w-sm shadow-2xl animate-fade-in"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-labelledby="uninstall-title"
        aria-modal="true"
      >
        <div className="px-6 pt-6 pb-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-surface-hover ring-1 ring-border flex items-center justify-center shrink-0 overflow-hidden">
              {app.icon_url ? (
                <img src={app.icon_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-lg font-bold text-accent">{app.name.charAt(0)}</span>
              )}
            </div>
            <div className="min-w-0">
              <h2 id="uninstall-title" className="text-white font-semibold truncate">
                Uninstall {app.name}?
              </h2>
              <p className="text-muted text-xs mt-0.5">This action cannot be undone</p>
            </div>
          </div>

          <p className="text-sm text-muted leading-relaxed">
            The app will be removed from your library. Your local session data, proxy settings, and app lock
            configuration for this app will also be deleted.
          </p>

          {error && <p className="alert-error mt-4">{error}</p>}
        </div>

        <div className="flex gap-3 px-6 py-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="btn-secondary flex-1 py-2.5 text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleUninstall}
            disabled={loading}
            className="flex-1 py-2.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 text-red-400 font-semibold text-sm border border-red-500/30 transition disabled:opacity-50"
          >
            {loading ? 'Uninstalling…' : 'Uninstall'}
          </button>
        </div>
      </div>
    </div>
  )
}
