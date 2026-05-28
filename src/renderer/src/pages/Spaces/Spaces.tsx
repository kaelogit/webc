import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSpaceStore } from '../../store/spaceStore'
import { useAppStore } from '../../store/appStore'
import CreateSpaceModal from '../../components/CreateSpaceModal'

export default function SpacesPage() {
  const navigate = useNavigate()
  const { spaces, deleteSpace } = useSpaceStore()
  const { apps } = useAppStore()
  const [showCreate, setShowCreate] = useState(false)

  const appCount = (spaceId: string) => apps.filter((a) => a.space_id === spaceId).length
  const unassigned = apps.filter((a) => !a.space_id).length

  return (
    <div className="flex-1 bg-surface overflow-auto">
      <div className="flex items-center justify-between px-8 py-5 border-b border-white/5">
        <div>
          <h1 className="text-white text-xl font-bold">Spaces</h1>
          <p className="text-gray-500 text-sm mt-0.5">Group apps into workspaces</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white"
        >
          + New Space
        </button>
      </div>

      <div className="p-8 space-y-4 max-w-3xl">
        {unassigned > 0 && (
          <p className="text-sm text-gray-500">{unassigned} apps not assigned to any space</p>
        )}

        {spaces.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4 opacity-40">🗂️</div>
            <p className="text-white font-semibold">No spaces yet</p>
            <p className="text-gray-500 text-sm mt-1">Create spaces for Work, Personal, clients, etc.</p>
            <button
              onClick={() => setShowCreate(true)}
              className="mt-4 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl"
            >
              Create First Space
            </button>
          </div>
        ) : (
          <div className="grid gap-3">
            {spaces.map((space) => (
              <div
                key={space.id}
                className="flex items-center gap-4 bg-surface-card border border-white/5 rounded-xl p-4"
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-xl"
                  style={{ backgroundColor: `${space.color}22` }}
                >
                  {space.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-white font-semibold">{space.name}</h3>
                  <p className="text-xs text-gray-500">{appCount(space.id)} apps</p>
                </div>
                <button
                  onClick={() => navigate(`/space/${space.id}`)}
                  className="text-xs text-indigo-400 hover:text-indigo-300 px-3 py-1.5"
                >
                  View →
                </button>
                <button
                  onClick={() => deleteSpace(space.id)}
                  className="text-gray-600 hover:text-red-400 text-xs px-2"
                  title="Delete space"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreate && (
        <CreateSpaceModal
          onClose={() => setShowCreate(false)}
          onCreated={(id) => navigate(`/space/${id}`)}
        />
      )}
    </div>
  )
}
