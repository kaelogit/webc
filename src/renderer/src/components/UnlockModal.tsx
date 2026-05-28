import { useState } from 'react'
import { useAppStore } from '../store/appStore'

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-surface-card border border-white/10 rounded-2xl w-full max-w-sm shadow-2xl p-6">
        <div className="text-center mb-6">
          <div className="text-3xl mb-3">🔒</div>
          <h2 className="text-white font-semibold text-lg">{appName}</h2>
          <p className="text-gray-500 text-sm mt-1">Enter PIN to unlock</p>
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
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-center text-2xl tracking-[0.5em] focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={loading || pin.length < 4}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold disabled:opacity-50"
          >
            {loading ? 'Unlocking...' : 'Unlock'}
          </button>
          <button type="button" onClick={onClose} className="w-full text-gray-500 text-sm hover:text-gray-300">
            Cancel
          </button>
        </form>
      </div>
    </div>
  )
}
