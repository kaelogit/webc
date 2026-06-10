import type { AppRecord } from '../env'
import { useSpaceStore } from '../store/spaceStore'
import { useAppStore } from '../store/appStore'
import Modal from './Modal'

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
    <Modal title="Assign to space" onClose={onClose} size="sm" contentClassName="p-0">
      <div className="px-2 pb-2 space-y-1 max-h-64 overflow-auto">
        <button
          type="button"
          onClick={() => void handleAssign(null)}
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
              onClick={() => void handleAssign(space.id)}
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
    </Modal>
  )
}
