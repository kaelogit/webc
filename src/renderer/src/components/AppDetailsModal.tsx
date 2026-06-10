import type { AppRecord } from '../env'
import { getWindowPresetLabel } from '@shared/windowPresets'
import { getCatalogApp } from '@shared/catalog'
import { UI_COPY } from '@shared/uiCopy'
import Modal from './Modal'

interface AppDetailsModalProps {
  app: AppRecord
  onClose: () => void
}

export default function AppDetailsModal({ app, onClose }: AppDetailsModalProps) {
  const catalog = app.catalog_id ? getCatalogApp(app.catalog_id) : null

  return (
    <Modal title="App details" onClose={onClose} size="md">
      <div className="space-y-3 text-sm">
        <Row label="Name" value={app.name} />
        <Row label="URL" value={app.url} mono />
        <Row label="Display" value={getWindowPresetLabel(app.window_preset)} />
        <Row label="Size" value={`${app.window_width} × ${app.window_height}`} mono />
        {catalog && <Row label="Catalog" value={`${catalog.name} (rev ${catalog.revision})`} />}
        <Row label={UI_COPY.detailsAdded} value={new Date(app.created_at).toLocaleDateString()} />
        <Row label="Last opened" value={app.last_opened ? new Date(app.last_opened).toLocaleString() : 'Never'} />
      </div>
    </Modal>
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
