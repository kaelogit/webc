import { useState } from 'react'
import type { AppRecord } from '../env'
import Modal from './Modal'

interface AppEditModalProps {
  app: AppRecord
  onClose: () => void
  onSave: (updates: { name: string; url: string }) => Promise<void>
}

export default function AppEditModal({ app, onClose, onSave }: AppEditModalProps) {
  const [name, setName] = useState(app.name)
  const [url, setUrl] = useState(app.url)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await onSave({ name, url })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Edit app" onClose={onClose} size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-xs text-muted uppercase tracking-wider">Name</label>
          <input className="input-field mt-1" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div>
          <label className="text-xs text-muted uppercase tracking-wider">URL</label>
          <input
            className="input-field mt-1 font-mono text-xs"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
          />
        </div>
        <button type="submit" disabled={saving} className="btn-primary w-full">
          {saving ? 'Saving…' : 'Save'}
        </button>
      </form>
    </Modal>
  )
}
