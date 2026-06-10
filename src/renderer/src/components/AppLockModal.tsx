import { useState } from 'react'
import type { AppRecord } from '../env'
import { pushAppToCloud } from '../lib/sync'
import { toast } from '../store/toastStore'
import Modal from './Modal'

interface AppLockModalProps {
  app: AppRecord
  onClose: () => void
  onUpdated: () => void
}

export default function AppLockModal({ app, onClose, onUpdated }: AppLockModalProps) {
  const isLocked = Boolean(app.lock_pin_hash)
  const [pin, setPin] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSet = async (e: React.FormEvent) => {
    e.preventDefault()
    if (pin.length < 4) {
      setError('PIN must be 4–8 digits')
      return
    }
    if (pin !== confirm) {
      setError('PINs do not match')
      return
    }
    setLoading(true)
    setError('')
    try {
      const updated = await window.webcell.lock.set({ appId: app.id, pin })
      if (updated) await pushAppToCloud(updated)
      toast.success('App lock enabled')
      onUpdated()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set lock')
    } finally {
      setLoading(false)
    }
  }

  const handleRemove = async () => {
    setLoading(true)
    const updated = await window.webcell.lock.remove(app.id)
    if (updated) await pushAppToCloud(updated)
    toast.success('App lock removed')
    onUpdated()
    onClose()
  }

  return (
    <Modal title={`App Lock — ${app.name}`} onClose={onClose} size="sm" closeOnBackdrop={!loading}>
      {isLocked ? (
        <div className="space-y-4">
          <p className="text-sm text-muted">This app is PIN-protected. Remove the lock to open without a PIN.</p>
          <button
            onClick={() => void handleRemove()}
            disabled={loading}
            className="w-full py-3 rounded-xl bg-red-600/20 hover:bg-red-600/30 text-red-400 font-semibold text-sm border border-red-500/30"
          >
            Remove App Lock
          </button>
        </div>
      ) : (
        <form onSubmit={handleSet} className="space-y-4">
          <p className="text-sm text-muted">Set a 4–8 digit PIN. Required each time you open this app.</p>
          {error && <div className="alert-error">{error}</div>}
          <input
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
            placeholder="New PIN"
            className="input-field"
          />
          <input
            type="password"
            inputMode="numeric"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value.replace(/\D/g, '').slice(0, 8))}
            placeholder="Confirm PIN"
            className="input-field"
          />
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? 'Saving…' : 'Enable App Lock'}
          </button>
        </form>
      )}
    </Modal>
  )
}
