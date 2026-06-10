import { useEffect, useState } from 'react'
import Modal from './Modal'
import { MS_STORE_UPDATE_URL } from '@shared/storeProduct'
import { isMicrosoftStoreBuild } from '@shared/storeBuild'

interface UpdateState {
  phase: string
  channel: 'direct' | 'store'
  currentVersion: string
  latestVersion?: string
  percent?: number
  error?: string
}

export default function UpdateAvailableModal() {
  const [state, setState] = useState<UpdateState | null>(null)
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null)

  useEffect(() => {
    void window.webcell.updates.getState().then(setState)

    const stop = window.webcell.updates.onState((next) => setState(next))
    return stop
  }, [])

  const latest = state?.latestVersion
  const show =
    state &&
    (state.phase === 'available' || state.phase === 'ready' || state.phase === 'downloading') &&
    latest &&
    dismissedVersion !== latest

  if (!show || !state) return null

  const isStore = state.channel === 'store' || isMicrosoftStoreBuild()

  const handleOpenStore = () => {
    void window.webcell.shell.openExternal(MS_STORE_UPDATE_URL)
    setDismissedVersion(latest!)
  }

  const handleDownload = async () => {
    await window.webcell.updates.download()
  }

  const handleInstall = () => {
    window.webcell.updates.install()
  }

  return (
    <Modal
      title={state.phase === 'ready' ? 'Update ready' : 'Update available'}
      onClose={() => setDismissedVersion(latest!)}
      size="md"
      footer={
        <div className="flex flex-wrap gap-2 justify-end">
          <button type="button" onClick={() => setDismissedVersion(latest!)} className="btn-secondary text-sm">
            Later
          </button>
          {isStore ? (
            <button type="button" onClick={handleOpenStore} className="btn-primary text-sm">
              Open Microsoft Store
            </button>
          ) : state.phase === 'ready' ? (
            <button type="button" onClick={handleInstall} className="btn-primary text-sm">
              Restart to update
            </button>
          ) : state.phase === 'downloading' ? (
            <button type="button" disabled className="btn-primary text-sm opacity-60">
              Downloading… {Math.round(state.percent ?? 0)}%
            </button>
          ) : (
            <button type="button" onClick={() => void handleDownload()} className="btn-primary text-sm">
              Download update
            </button>
          )}
        </div>
      }
    >
      <p className="text-sm text-white">
        WebCell <span className="font-semibold">v{latest}</span> is available
        {state.currentVersion && (
          <span className="text-muted"> (you have v{state.currentVersion})</span>
        )}
        .
      </p>
      {isStore ? (
        <p className="text-sm text-muted mt-3">
          Store builds update through the Microsoft Store. Open the Store page to get the latest version — Windows may
          also prompt you automatically after we publish.
        </p>
      ) : state.phase === 'downloading' ? (
        <div className="mt-4 h-1.5 rounded-full bg-surface-hover overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-all"
            style={{ width: `${state.percent ?? 0}%` }}
          />
        </div>
      ) : (
        <p className="text-sm text-muted mt-3">Download the update now and restart when ready.</p>
      )}
    </Modal>
  )
}
