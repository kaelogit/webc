import type { AppRecord } from '../env'
import { useSpaceStore } from '../store/spaceStore'
import { useAppStore } from '../store/appStore'

interface AssignSpaceModalProps {
  app: AppRecord
  onClose: () => void
}

export default function AssignSpaceModal({ app, onClose }: AssignSpaceModalProps) {
  const { spaces } = useSpaceStore()
  const { assignSpace } = useAppStore()

  const handleAssign = async (spaceId: string | null) => {
    await assignSpace(app.id, spaceId)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
      onMouseDown={onClose}
    >
      <div className="glass-panel w-full max-w-sm shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-white font-semibold">Assign to space</h2>
          <button type="button" onClick={onClose} className="btn-icon">
            ✕
          </button>
        </div>
        <div className="p-4 space-y-1 max-h-64 overflow-auto">
          <button
            type="button"
            onClick={() => handleAssign(null)}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm text-muted hover:bg-surface-hover hover:text-white transition"
          >
            Remove from space
          </button>
          {spaces.length === 0 ? (
            <p className="text-muted text-sm px-3 py-4">No spaces yet — create one from the sidebar + button.</p>
          ) : (
            spaces.map((space) => (
              <button
                key={space.id}
                type="button"
                onClick={() => handleAssign(space.id)}
                className={`w-full flex items-center gap-2.5 text-left px-3 py-2.5 rounded-lg text-sm transition ${
                  app.space_id === space.id
                    ? 'bg-accent/10 text-accent-hover'
                    : 'text-white hover:bg-surface-hover'
                }`}
              >
                <span>{space.icon}</span>
                <span>{space.name}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
