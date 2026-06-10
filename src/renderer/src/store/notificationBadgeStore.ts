import { create } from 'zustand'

interface NotificationBadgeState {
  badges: Record<string, number>
  init: () => () => void
}

function badgesEqual(a: Record<string, number>, b: Record<string, number>): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  for (const k of keys) {
    if ((a[k] ?? 0) !== (b[k] ?? 0)) return false
  }
  return true
}

export const useNotificationBadgeStore = create<NotificationBadgeState>((set, get) => ({
  badges: {},

  init: () => {
    void window.webcell.notifications.getBadges().then((badges) => set({ badges }))
    return window.webcell.notifications.onBadgesChanged((badges) => {
      if (badgesEqual(get().badges, badges)) return
      set({ badges })
    })
  }
}))

export function useAppBadgeCount(appId: string): number {
  return useNotificationBadgeStore((s) => s.badges[appId] ?? 0)
}
