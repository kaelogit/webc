import { pullFromCloud } from './sync'
import { getWebcell } from './webcell'
import { useAppStore } from '../store/appStore'
import { useSpaceStore } from '../store/spaceStore'
import { useProxyStore } from '../store/proxyStore'
import { useReportStore } from '../store/reportStore'
import { useSubscriptionStore } from '../store/subscriptionStore'

/** Wipe local SQLite apps/spaces/proxies and renderer caches. */
export async function clearAccountSession(): Promise<void> {
  await getWebcell().session.clearLocal()
  useSubscriptionStore.getState().reset()
  useAppStore.setState({ apps: [], loading: false, isPremium: false })
  useSpaceStore.setState({ spaces: [] })
  useProxyStore.setState({ purchased: [] })
  useReportStore.setState({ myReports: [] })
}

async function replaceLocalFromCloud(): Promise<void> {
  const cloud = await pullFromCloud()
  const api = getWebcell()
  await api.sync.replace({
    apps: cloud?.apps ?? [],
    spaces: cloud?.spaces ?? [],
    purchased_proxies: cloud?.purchased_proxies ?? []
  })
}

async function refreshLocalStores(): Promise<void> {
  await Promise.all([
    useAppStore.getState().fetchApps(),
    useSpaceStore.getState().fetchSpaces(),
    useProxyStore.getState().fetchPurchased()
  ])
}

async function maybeAutoStartTrial(): Promise<void> {
  await useSubscriptionStore.getState().fetchSubscription()
  const { canStartTrial, startPremiumTrial } = useSubscriptionStore.getState()
  if (canStartTrial) {
    await startPremiumTrial()
    await useSubscriptionStore.getState().fetchSubscription()
  }
}

/** App cold start while already signed in — keep unsynced local data unless cloud has rows. */
export async function resumeAccountSession(): Promise<void> {
  const cloud = await pullFromCloud()
  const hasCloudData =
    (cloud?.apps?.length ?? 0) > 0 ||
    (cloud?.spaces?.length ?? 0) > 0 ||
    (cloud?.purchased_proxies?.length ?? 0) > 0

  if (hasCloudData) {
    await replaceLocalFromCloud()
  }

  await maybeAutoStartTrial()
  await refreshLocalStores()
}

/**
 * After sign-in or account switch: wipe previous account's local data, load this user from cloud only.
 * New accounts automatically receive the 7-day Premium trial when eligible.
 */
export async function activateAccountSession(): Promise<void> {
  await clearAccountSession()
  await replaceLocalFromCloud()
  await maybeAutoStartTrial()
  await refreshLocalStores()
}
