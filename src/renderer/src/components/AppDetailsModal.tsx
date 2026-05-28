import type { AppRecord } from '../env'
import { getWindowPresetLabel } from '@shared/windowPresets'
import { getCatalogApp } from '@shared/catalog'

interface AppDetailsModalProps {
  app: AppRecord
  onClose: () => void
}

export default function AppDetailsModal({ app, onClose }: AppDetailsModalProps) {
  const catalog = app.catalog_id ? getCatalogApp(app.catalog_id) : null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
      <div className="glass-panel w-full max-w-md shadow-2xl animate-fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-white font-semibold">App details</h2>
          <button onClick={onClose} className="btn-icon">
            ✕
          </button>
        </div>
        <div className="p-6 space-y-3 text-sm">
          <Row label="Name" value={app.name} />
          <Row label="URL" value={app.url} mono />
          <Row label="Display" value={getWindowPresetLabel(app.window_preset)} />
          <Row label="Size" value={`${app.window_width} × ${app.window_height}`} mono />
          {catalog && <Row label="Catalog" value={`${catalog.name} (rev ${catalog.revision})`} />}
          <Row label="Installed" value={new Date(app.created_at).toLocaleDateString()} />
          <Row label="Last opened" value={app.last_opened ? new Date(app.last_opened).toLocaleString() : 'Never'} />
        </div>
      </div>
    </div>
  )
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-muted text-xs uppercase tracking-wider">{label}</p>
      <p className={`text-white mt-0.5 break-all ${mono ? 'font-mono text-xs' : ''}`}>{value}</p>
    </div>
  )
}
