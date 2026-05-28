import { useState } from 'react'
import { PROXY_REPLACEMENT_HOURS } from '@shared/proxyStore'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../store/authStore'

interface ReportProxyModalProps {
  proxyId: string
  proxyLabel: string
  purchasedAt: string | null
  onClose: () => void
  onSubmitted: () => void
}

export default function ReportProxyModal({
  proxyId,
  proxyLabel,
  purchasedAt,
  onClose,
  onSubmitted
}: ReportProxyModalProps) {
  const { session } = useAuthStore()
  const [issue, setIssue] = useState('Proxy not working — cannot connect or sites block it.')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const withinWindow = purchasedAt
    ? Date.now() - new Date(purchasedAt).getTime() <= PROXY_REPLACEMENT_HOURS * 60 * 60 * 1000
    : true

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || !session) {
      setError('Sign in to submit a report.')
      return
    }

    setLoading(true)
    setError('')

    const { data, error: fnError } = await supabase.functions.invoke('submit-proxy-report', {
      body: { purchasedProxyId: proxyId, issue },
      headers: { Authorization: `Bearer ${session.access_token}` }
    })

    setLoading(false)

    if (fnError) {
      setError(fnError.message ?? 'Could not submit report.')
      return
    }

    if (data?.error) {
      setError(data.message ?? data.error)
      return
    }

    onSubmitted()
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
      onMouseDown={onClose}
    >
      <div className="glass-panel w-full max-w-md shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-white text-lg font-semibold">Report proxy issue</h2>
          <button type="button" onClick={onClose} className="btn-icon">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="rounded-xl bg-surface-hover border border-border p-3 text-sm">
            <p className="text-white font-medium">{proxyLabel}</p>
            <p className="text-xs text-muted mt-1 font-mono">ID: {proxyId.slice(0, 8)}…</p>
          </div>

          {!withinWindow ? (
            <p className="text-sm text-amber-400/90">
              Free replacement is only available within {PROXY_REPLACEMENT_HOURS} hours of purchase. Contact support
              if you still need help.
            </p>
          ) : (
            <p className="text-xs text-muted leading-relaxed">
              Submit within {PROXY_REPLACEMENT_HOURS} hours of purchase for a free replacement. Our team will swap
              your IP and notify you — then click <strong className="text-white">Sync purchases</strong>.
            </p>
          )}

          <div>
            <label className="block text-xs uppercase tracking-wider text-muted mb-1.5">What&apos;s wrong?</label>
            <textarea
              value={issue}
              onChange={(e) => setIssue(e.target.value)}
              rows={4}
              className="input-field py-3 resize-none"
              disabled={!withinWindow}
            />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 py-2.5 text-sm">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !withinWindow}
              className="btn-primary flex-1 py-2.5 text-sm disabled:opacity-50"
            >
              {loading ? 'Sending…' : 'Submit report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
