import { useState } from 'react'
import { useAppStore } from '../store/appStore'
import Modal from './Modal'

interface UnlockModalProps {
  appId: string
  appName: string
  onClose: () => void
}

export default function UnlockModal({ appId, appName, onClose }: UnlockModalProps) {
  const { unlockAndLaunch } = useAppStore()
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await unlockAndLaunch(appId, pin)
      onClose()
    } catch {
      setError('Incorrect PIN')
      setPin('')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal title={appName} onClose={onClose} size="sm" closeOnBackdrop={!loading}>
      <div className="text-center mb-4">
        <div className="text-3xl mb-2">🔒</div>
        <p className="text-muted text-sm">Enter PIN to unlock</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg p-3 text-sm text-center">
            {error}
          </div>
        )}
        <input
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={8}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
          placeholder="••••"
          autoFocus
          className="input-field text-center text-2xl tracking-[0.5em]"
        />
        <button type="submit" disabled={loading || pin.length < 4} className="btn-primary w-full py-3">
          {loading ? 'Unlocking…' : 'Unlock'}
        </button>
        <button type="button" onClick={onClose} className="w-full text-muted text-sm hover:text-white">
          Cancel
        </button>
      </form>
    </Modal>
  )
}
