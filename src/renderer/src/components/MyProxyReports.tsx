import { useEffect } from 'react'
import { useReportStore } from '../store/reportStore'
import { useAuthStore } from '../store/authStore'

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    open: 'bg-amber-500/10 text-amber-400',
    replacing: 'bg-blue-500/10 text-blue-400',
    resolved: 'bg-green-500/10 text-green-400',
    dismissed: 'bg-zinc-500/10 text-zinc-400'
  }
  return (
    <span className={`text-[10px] px-2 py-0.5 rounded-full capitalize ${colors[status] ?? colors.open}`}>
      {status}
    </span>
  )
}

export default function MyProxyReports() {
  const { user } = useAuthStore()
  const { myReports, loading, fetchMyReports } = useReportStore()

  useEffect(() => {
    if (user) void fetchMyReports()
  }, [user, fetchMyReports])

  if (!user) return null

  if (loading && myReports.length === 0) {
    return <p className="text-sm text-muted">Loading your reports…</p>
  }

  if (myReports.length === 0) {
    return (
      <p className="text-sm text-muted">
        No proxy reports yet. Use &quot;Report issue&quot; on a proxy if something is wrong within the replacement window.
      </p>
    )
  }

  return (
    <div className="space-y-3">
      {myReports.map((report) => (
        <div key={report.id} className="bg-surface-card border border-border rounded-xl p-4 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-white font-medium text-sm">{report.proxy_label}</p>
              <p className="text-[11px] text-muted mt-0.5">
                Reported {new Date(report.created_at).toLocaleString()}
              </p>
            </div>
            <StatusBadge status={report.status} />
          </div>

          <p className="text-xs text-muted">
            <span className="text-white/80">Issue:</span> {report.issue}
          </p>

          {report.status === 'resolved' && report.replaced_at && (
            <p className="text-xs text-green-400">
              Proxy replaced {new Date(report.replaced_at).toLocaleString()} — tap Sync purchases above to refresh
              credentials.
            </p>
          )}

          {report.admin_note && (
            <div className="rounded-lg bg-accent/5 border border-accent/20 px-3 py-2">
              <p className="text-[10px] uppercase tracking-wider text-accent-hover font-semibold mb-1">
                Support response
              </p>
              <p className="text-sm text-white">{report.admin_note}</p>
            </div>
          )}

          {report.status === 'open' && (
            <p className="text-[11px] text-muted">We&apos;re reviewing your report. You&apos;ll see a response here.</p>
          )}
        </div>
      ))}
    </div>
  )
}
