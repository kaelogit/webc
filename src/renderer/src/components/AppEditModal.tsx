import { useState } from 'react'
import type { AppRecord } from '../env'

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
      <div className="glass-panel w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-white font-semibold">Edit app</h2>
          <button onClick={onClose} className="btn-icon">
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="text-xs text-muted uppercase tracking-wider">Name</label>
            <input className="input-field mt-1" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label className="text-xs text-muted uppercase tracking-wider">URL</label>
            <input className="input-field mt-1 font-mono text-xs" value={url} onChange={(e) => setUrl(e.target.value)} required />
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full">
            {saving ? 'Saving…' : 'Save'}
          </button>
        </form>
      </div>
    </div>
  )
}
