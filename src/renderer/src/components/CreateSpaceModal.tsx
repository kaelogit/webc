import { useEffect, useRef, useState } from 'react'
import { useSpaceStore, SPACE_COLORS, SPACE_ICONS } from '../store/spaceStore'

interface CreateSpaceModalProps {
  onClose: () => void
  onCreated?: (spaceId: string) => void
}

export default function CreateSpaceModal({ onClose, onCreated }: CreateSpaceModalProps) {
  const { createSpace } = useSpaceStore()
  const nameRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [icon, setIcon] = useState(SPACE_ICONS[0])
  const [color, setColor] = useState(SPACE_COLORS[0])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => nameRef.current?.focus(), 50)
    return () => clearTimeout(t)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    const space = await createSpace(name.trim(), icon, color)
    setLoading(false)
    onCreated?.(space.id)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
      onMouseDown={onClose}
    >
      <div
        className="glass-panel w-full max-w-md shadow-2xl animate-fade-in"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-white text-lg font-semibold">New Space</h2>
          <button type="button" onClick={onClose} className="btn-icon">
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-muted mb-1.5">Name</label>
            <input
              ref={nameRef}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Work, Personal, Client A…"
              className="input-field py-3"
              autoComplete="off"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-muted mb-1.5">Icon</label>
            <div className="flex flex-wrap gap-2">
              {SPACE_ICONS.map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIcon(i)}
                  className={`w-9 h-9 rounded-lg text-lg transition ${
                    icon === i ? 'bg-accent/20 ring-1 ring-accent' : 'bg-surface-hover hover:bg-surface-card'
                  }`}
                >
                  {i}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-muted mb-1.5">Color</label>
            <div className="flex flex-wrap gap-2">
              {SPACE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full transition ${
                    color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-surface-card' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <button type="submit" disabled={loading || !name.trim()} className="btn-primary w-full py-3">
            {loading ? 'Creating…' : 'Create Space'}
          </button>
        </form>
      </div>
    </div>
  )
}
