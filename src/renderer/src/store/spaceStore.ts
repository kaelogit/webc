import { create } from 'zustand'
import type { SpaceRecord } from '../env'
import { pushSpaceToCloud, deleteSpaceFromCloud } from '../lib/sync'

const SPACE_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4']
const SPACE_ICONS = ['🗂️', '💼', '👤', '🚀', '🎯', '⭐', '🔥', '💡']

interface SpaceState {
  spaces: SpaceRecord[]
  fetchSpaces: () => Promise<void>
  createSpace: (name: string, icon?: string, color?: string) => Promise<SpaceRecord>
  updateSpace: (id: string, updates: { name?: string; icon?: string; color?: string }) => Promise<void>
  deleteSpace: (id: string) => Promise<void>
}

export const useSpaceStore = create<SpaceState>((set, get) => ({
  spaces: [],

  fetchSpaces: async () => {
    const spaces = await window.webcell.spaces.list()
    set({ spaces })
  },

  createSpace: async (name, icon, color) => {
    const id = crypto.randomUUID()
    const spaces = get().spaces
    const newSpace: SpaceRecord = {
      id,
      name,
      icon: icon ?? SPACE_ICONS[spaces.length % SPACE_ICONS.length],
      color: color ?? SPACE_COLORS[spaces.length % SPACE_COLORS.length],
      position: spaces.length
    }
    await window.webcell.spaces.create(newSpace)
    await pushSpaceToCloud(newSpace)
    await get().fetchSpaces()
    return newSpace
  },

  updateSpace: async (id, updates) => {
    await window.webcell.spaces.update({ id, ...updates })
    const space = get().spaces.find((s) => s.id === id)
    if (space) await pushSpaceToCloud({ ...space, ...updates })
    await get().fetchSpaces()
  },

  deleteSpace: async (id) => {
    await window.webcell.spaces.delete(id)
    await deleteSpaceFromCloud(id)
    await get().fetchSpaces()
  }
}))

export { SPACE_COLORS, SPACE_ICONS }
