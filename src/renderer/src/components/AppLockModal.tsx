import { useState } from 'react'
import type { AppRecord } from '../env'
import { pushAppToCloud } from '../lib/sync'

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
    onUpdated()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-surface-card border border-white/10 rounded-2xl w-full max-w-sm shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
          <h2 className="text-white font-semibold">App Lock — {app.name}</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white">
            ✕
          </button>
        </div>

        <div className="p-6">
          {isLocked ? (
            <div className="space-y-4">
              <p className="text-sm text-gray-400">This app is PIN-protected. Remove the lock to open without a PIN.</p>
              <button
                onClick={handleRemove}
                disabled={loading}
                className="w-full py-3 rounded-xl bg-red-600/20 hover:bg-red-600/30 text-red-400 font-semibold text-sm border border-red-500/30"
              >
                Remove App Lock
              </button>
            </div>
          ) : (
            <form onSubmit={handleSet} className="space-y-4">
              <p className="text-sm text-gray-400">Set a 4–8 digit PIN. Required each time you open this app.</p>
              {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg p-3 text-sm">{error}</div>
              )}
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="New PIN"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500"
              />
              <input
                type="password"
                inputMode="numeric"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="Confirm PIN"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Enable App Lock'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
