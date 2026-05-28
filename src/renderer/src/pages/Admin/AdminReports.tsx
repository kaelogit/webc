import { useEffect, useState } from 'react'
import { useAdminStore, type AdminReportRow } from '../../store/adminStore'
import { PROXY_REPLACEMENT_HOURS } from '@shared/proxyStore'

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

function ReportDetail({
  report,
  onReplace,
  onDismiss,
  busy
}: {
  report: AdminReportRow
  onReplace: () => void
  onDismiss: () => void
  busy: boolean
}) {
  const proxy = report.purchased_proxies

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-white font-semibold">{report.proxy_label}</h3>
          <p className="text-xs text-muted mt-0.5">{report.user_email}</p>
        </div>
        <StatusBadge status={report.status} />
      </div>

      <div className="text-sm space-y-2">
        <div className="flex justify-between gap-4">
          <span className="text-muted shrink-0">Issue</span>
          <span className="text-white text-right">{report.issue}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-muted shrink-0">Reported</span>
          <span className="text-white">{new Date(report.created_at).toLocaleString()}</span>
        </div>
        {proxy && (
          <>
            <div className="flex justify-between gap-4">
              <span className="text-muted shrink-0">Current IP</span>
              <span className="text-white font-mono text-xs">{proxy.server}:{proxy.port}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-muted shrink-0">User / Pass</span>
              <span className="text-white font-mono text-xs truncate">{proxy.username}</span>
            </div>
          </>
        )}
      </div>

      {report.status === 'open' && (
        <div className="flex flex-col gap-2 pt-2">
          <button
            type="button"
            onClick={onReplace}
            disabled={busy}
            className="btn-primary w-full py-2.5 text-sm disabled:opacity-50"
          >
            {busy ? 'Replacing on Webshare…' : 'Replace proxy on Webshare'}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            disabled={busy}
            className="btn-secondary w-full py-2 text-xs disabled:opacity-50"
          >
            Dismiss (no replacement)
          </button>
          <p className="text-[10px] text-muted leading-relaxed">
            Replace swaps the IP via Webshare API, updates the customer record, and marks resolved. They sync to get
            new credentials.
          </p>
        </div>
      )}

      {report.admin_note && (
        <p className="text-xs text-muted border-t border-border pt-3">Note: {report.admin_note}</p>
      )}
    </div>
  )
}

export default function AdminReportsPage() {
  const { reports, loading, fetchReports, replaceProxy, updateReport } = useAdminStore()
  const [filter, setFilter] = useState('open')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetchReports(filter)
  }, [fetchReports, filter])

  const filtered = filter === 'all' ? reports : reports.filter((r) => r.status === filter)
  const selected = filtered.find((r) => r.id === selectedId) ?? filtered[0] ?? null

  const openCount = reports.filter((r) => r.status === 'open').length

  const handleReplace = async () => {
    if (!selected) return
    setBusy(true)
    setMessage('')
    try {
      const msg = await replaceProxy(selected.id, 'Replaced by admin')
      setMessage(msg)
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Replacement failed')
    } finally {
      setBusy(false)
    }
  }

  const handleDismiss = async () => {
    if (!selected) return
    setBusy(true)
    try {
      await updateReport(selected.id, 'dismissed', 'Dismissed by admin')
      setMessage('Report dismissed.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Update failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex-1 bg-surface overflow-hidden flex flex-col">
      <div className="px-8 py-5 border-b border-border shrink-0">
        <h1 className="text-white text-xl font-bold">Admin · Proxy Reports</h1>
        <p className="text-muted text-sm mt-0.5">
          Customer reports from My Proxies · free replacement within {PROXY_REPLACEMENT_HOURS}h
          {openCount > 0 && (
            <span className="ml-2 text-amber-400 font-medium">{openCount} open</span>
          )}
        </p>
      </div>

      {message && (
        <div className="mx-8 mt-4 px-4 py-3 rounded-xl bg-accent/10 border border-accent/30 text-accent-hover text-sm shrink-0">
          {message}
        </div>
      )}

      <div className="flex gap-1 px-8 pt-4 shrink-0">
        {(['open', 'replacing', 'resolved', 'all'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs capitalize transition ${
              filter === f ? 'bg-accent/15 text-accent-hover' : 'text-muted hover:text-white'
            }`}
          >
            {f}
          </button>
        ))}
        <button
          type="button"
          onClick={() => fetchReports(filter)}
          className="ml-auto btn-secondary text-xs py-1.5 px-3"
        >
          Refresh
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 p-8 pt-4 min-h-0">
        <div className="bg-surface-card border border-border rounded-xl overflow-hidden flex flex-col min-h-0">
          <div className="px-4 py-3 border-b border-border text-xs font-semibold text-muted uppercase tracking-wider">
            Reports
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <p className="text-sm text-muted p-6">Loading reports…</p>
            ) : filtered.length === 0 ? (
              <p className="text-sm text-muted p-8 text-center">No reports in this filter.</p>
            ) : (
              filtered.map((report) => (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => setSelectedId(report.id)}
                  className={`w-full text-left px-4 py-3 border-b border-border transition ${
                    selected?.id === report.id
                      ? 'bg-accent/10 border-l-2 border-l-accent'
                      : 'hover:bg-surface-hover border-l-2 border-l-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-white font-medium truncate">{report.proxy_label}</span>
                    <StatusBadge status={report.status} />
                  </div>
                  <p className="text-[11px] text-muted mt-0.5 truncate">{report.user_email}</p>
                  <p className="text-[10px] text-muted mt-0.5">{new Date(report.created_at).toLocaleString()}</p>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="bg-surface-card border border-border rounded-xl overflow-hidden min-h-[280px]">
          {selected ? (
            <ReportDetail report={selected} onReplace={handleReplace} onDismiss={handleDismiss} busy={busy} />
          ) : (
            <div className="flex items-center justify-center h-full p-8 text-center text-muted text-sm">
              Select a report to review and replace the proxy.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
