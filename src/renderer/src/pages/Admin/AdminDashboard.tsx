import { useEffect, useMemo, useState } from 'react'
import { useAdminDashboardStore } from '../../store/adminDashboardStore'
import { useAdminStore, type AdminReportRow } from '../../store/adminStore'
import {
  describeUserPlan,
  downloadCsv,
  isUserPremium,
  premiumDaysLeftLabel,
  usersToCsv
} from '@shared/adminDashboard'
import { PROXY_REPLACEMENT_HOURS } from '@shared/proxyStore'

type Tab = 'overview' | 'users' | 'reports'
type PlanFilter = 'all' | 'premium' | 'free' | 'trialing'

function StatCard({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="bg-surface-card border border-border rounded-xl p-4">
      <p className="text-[11px] uppercase tracking-wider text-muted font-semibold">{label}</p>
      <p className="text-2xl font-bold text-white mt-1">{value}</p>
      {hint && <p className="text-[11px] text-muted mt-1">{hint}</p>}
    </div>
  )
}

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
  busy,
  adminNote,
  onAdminNoteChange
}: {
  report: AdminReportRow
  onReplace: () => void
  onDismiss: () => void
  busy: boolean
  adminNote: string
  onAdminNoteChange: (v: string) => void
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
          <div className="flex justify-between gap-4">
            <span className="text-muted shrink-0">Current IP</span>
            <span className="text-white font-mono text-xs">
              {proxy.server}:{proxy.port}
            </span>
          </div>
        )}
      </div>

      {report.status === 'open' && (
        <div className="flex flex-col gap-2 pt-2">
          <label className="text-xs text-muted">
            Response to customer (shown in their My Proxies reports)
            <textarea
              value={adminNote}
              onChange={(e) => onAdminNoteChange(e.target.value)}
              rows={3}
              placeholder="e.g. We replaced your proxy — tap Sync purchases to get new credentials."
              className="input-field w-full mt-1.5 text-sm resize-none"
            />
          </label>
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
        </div>
      )}

      {report.admin_note && (
        <p className="text-xs text-muted border-t border-border pt-3">
          <span className="text-white font-medium">Your response:</span> {report.admin_note}
        </p>
      )}
      {report.replaced_at && (
        <p className="text-[11px] text-muted">Replaced {new Date(report.replaced_at).toLocaleString()}</p>
      )}
    </div>
  )
}

function ReportsTab() {
  const { reports, loading, fetchReports, replaceProxy, updateReport } = useAdminStore()
  const [filter, setFilter] = useState('open')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [adminNote, setAdminNote] = useState('')

  useEffect(() => {
    fetchReports(filter)
  }, [fetchReports, filter])

  const filtered = filter === 'all' ? reports : reports.filter((r) => r.status === filter)
  const selected = filtered.find((r) => r.id === selectedId) ?? filtered[0] ?? null

  useEffect(() => {
    setAdminNote(selected?.admin_note ?? '')
  }, [selected?.id, selected?.admin_note])

  const openCount = reports.filter((r) => r.status === 'open').length

  const handleReplace = async () => {
    if (!selected) return
    setBusy(true)
    setMessage('')
    try {
      const note = adminNote.trim() || 'Your proxy was replaced. Tap Sync purchases in Proxy Store to get new credentials.'
      const msg = await replaceProxy(selected.id, note)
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
      const note = adminNote.trim() || 'We reviewed your report and could not replace this proxy.'
      await updateReport(selected.id, 'dismissed', note)
      setMessage('Report dismissed.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Update failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 gap-4">
      {message && (
        <div className="px-4 py-3 rounded-xl bg-accent/10 border border-accent/30 text-accent-hover text-sm shrink-0">
          {message}
        </div>
      )}

      <div className="flex gap-1 shrink-0">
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
            {f === 'open' && openCount > 0 && ` (${openCount})`}
          </button>
        ))}
        <button type="button" onClick={() => fetchReports(filter)} className="ml-auto btn-secondary text-xs py-1.5 px-3">
          Refresh
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 min-h-0">
        <div className="bg-surface-card border border-border rounded-xl overflow-hidden flex flex-col min-h-0">
          <div className="px-4 py-3 border-b border-border text-xs font-semibold text-muted uppercase tracking-wider">
            Proxy reports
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
                </button>
              ))
            )}
          </div>
        </div>

        <div className="bg-surface-card border border-border rounded-xl overflow-hidden min-h-[280px]">
          {selected ? (
            <ReportDetail
              report={selected}
              onReplace={handleReplace}
              onDismiss={handleDismiss}
              busy={busy}
              adminNote={adminNote}
              onAdminNoteChange={setAdminNote}
            />
          ) : (
            <div className="flex items-center justify-center h-full p-8 text-center text-muted text-sm">
              Select a report to review.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function AdminDashboardPage() {
  const { stats, users, loading, fetchDashboard } = useAdminDashboardStore()
  const [tab, setTab] = useState<Tab>('overview')
  const [search, setSearch] = useState('')
  const [planFilter, setPlanFilter] = useState<PlanFilter>('all')

  useEffect(() => {
    fetchDashboard()
  }, [fetchDashboard])

  const filteredUsers = useMemo(() => {
    let list = users
    if (planFilter === 'premium') list = list.filter(isUserPremium)
    else if (planFilter === 'free') list = list.filter((u) => !isUserPremium(u))
    else if (planFilter === 'trialing') list = list.filter((u) => u.status === 'trialing')
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter((u) => u.email.toLowerCase().includes(q))
    }
    return list
  }, [users, planFilter, search])

  const handleDownload = () => {
    const csv = usersToCsv(filteredUsers)
    const date = new Date().toISOString().slice(0, 10)
    downloadCsv(`webcell-users-${date}.csv`, csv)
  }

  return (
    <div className="flex-1 bg-surface overflow-hidden flex flex-col">
      <div className="px-8 py-5 border-b border-border shrink-0">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-white text-xl font-bold">Admin Dashboard</h1>
            <p className="text-muted text-sm mt-0.5">
              Users, Premium status, installed apps, and proxy reports · replacement window {PROXY_REPLACEMENT_HOURS}h
            </p>
          </div>
          {tab !== 'reports' && (
            <button type="button" onClick={handleDownload} className="btn-secondary text-sm shrink-0">
              Download CSV
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-1 px-8 pt-4 shrink-0">
        {(
          [
            ['overview', 'Overview'],
            ['users', 'Users'],
            ['reports', 'Reports']
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              tab === id ? 'bg-accent/15 text-accent-hover' : 'text-muted hover:text-white'
            }`}
          >
            {label}
            {id === 'reports' && stats && stats.open_reports > 0 && (
              <span className="ml-1.5 text-amber-400">({stats.open_reports})</span>
            )}
          </button>
        ))}
        {tab !== 'reports' && (
          <button
            type="button"
            onClick={() => fetchDashboard()}
            className="ml-auto btn-secondary text-xs py-1.5 px-3"
          >
            Refresh
          </button>
        )}
      </div>

      <div className="flex-1 overflow-hidden p-8 pt-4 min-h-0 flex flex-col">
        {tab === 'overview' && (
          <div className="space-y-6 overflow-y-auto">
            {loading && !stats ? (
              <p className="text-sm text-muted">Loading dashboard…</p>
            ) : stats ? (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  <StatCard label="Total users" value={stats.total_users} />
                  <StatCard label="Premium" value={stats.premium_users} />
                  <StatCard label="Free" value={stats.free_users} />
                  <StatCard label="On trial" value={stats.trialing_users} />
                  <StatCard label="Open reports" value={stats.open_reports} hint="Proxy issues" />
                </div>

                <div className="bg-surface-card border border-border rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-border text-xs font-semibold text-muted uppercase tracking-wider">
                    Recent users
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-[11px] text-muted uppercase tracking-wider border-b border-border">
                          <th className="px-4 py-2.5 font-semibold">Email</th>
                          <th className="px-4 py-2.5 font-semibold">Plan</th>
                          <th className="px-4 py-2.5 font-semibold">Days left</th>
                          <th className="px-4 py-2.5 font-semibold">Apps</th>
                          <th className="px-4 py-2.5 font-semibold">Joined</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.slice(0, 15).map((u) => (
                          <tr key={u.user_id} className="border-b border-border/50 hover:bg-surface-hover/50">
                            <td className="px-4 py-2.5 text-white">{u.email}</td>
                            <td className="px-4 py-2.5 text-muted">{describeUserPlan(u)}</td>
                            <td className="px-4 py-2.5 text-muted">{premiumDaysLeftLabel(u)}</td>
                            <td className="px-4 py-2.5 text-muted">{u.apps_count}</td>
                            <td className="px-4 py-2.5 text-muted text-xs">
                              {new Date(u.created_at).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted">Could not load dashboard. Deploy admin-dashboard edge function.</p>
            )}
          </div>
        )}

        {tab === 'users' && (
          <div className="flex-1 flex flex-col min-h-0 gap-4">
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search email…"
                className="input-field py-2 text-sm w-full max-w-xs"
              />
              <div className="flex gap-1 p-1 rounded-lg bg-surface-card border border-border">
                {(['all', 'premium', 'free', 'trialing'] as PlanFilter[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setPlanFilter(f)}
                    className={`px-3 py-1.5 rounded-md text-xs capitalize transition ${
                      planFilter === f ? 'bg-accent/20 text-white' : 'text-muted hover:text-white'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <span className="text-xs text-muted ml-auto">{filteredUsers.length} users</span>
            </div>

            <div className="flex-1 bg-surface-card border border-border rounded-xl overflow-auto min-h-0">
              {loading ? (
                <p className="text-sm text-muted p-6">Loading users…</p>
              ) : (
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-surface-card z-10">
                    <tr className="text-left text-[11px] text-muted uppercase tracking-wider border-b border-border">
                      <th className="px-4 py-3 font-semibold">Email</th>
                      <th className="px-4 py-3 font-semibold">Plan</th>
                      <th className="px-4 py-3 font-semibold">Days left</th>
                      <th className="px-4 py-3 font-semibold">Apps</th>
                      <th className="px-4 py-3 font-semibold">Reports</th>
                      <th className="px-4 py-3 font-semibold">Last opened</th>
                      <th className="px-4 py-3 font-semibold">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => (
                      <tr key={u.user_id} className="border-b border-border/50 hover:bg-surface-hover/50">
                        <td className="px-4 py-2.5 text-white">{u.email}</td>
                        <td className="px-4 py-2.5 text-muted">{describeUserPlan(u)}</td>
                        <td className="px-4 py-2.5 text-muted">{premiumDaysLeftLabel(u)}</td>
                        <td className="px-4 py-2.5 text-muted">{u.apps_count}</td>
                        <td className="px-4 py-2.5">
                          {u.open_reports > 0 ? (
                            <span className="text-amber-400">{u.open_reports} open</span>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-muted text-xs">
                          {u.last_app_opened ? new Date(u.last_app_opened).toLocaleDateString() : '—'}
                        </td>
                        <td className="px-4 py-2.5 text-muted text-xs">
                          {new Date(u.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {tab === 'reports' && <ReportsTab />}
      </div>
    </div>
  )
}
