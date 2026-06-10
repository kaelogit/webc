import { isMicrosoftStoreBuild } from './storeBuild'

const store = isMicrosoftStoreBuild()

/** User-facing strings — Store builds avoid "install software" language (policy 10.1.5). */
export const UI_COPY = {
  addAppButton: store ? '+ Add app' : '+ Install App',
  addFromCatalog: store ? 'Add from catalog' : 'Browse Catalog',
  catalogTitle: store ? 'Add app' : 'Install App',
  catalogReady: (count: number) =>
    store ? `${count} websites ready to add` : `${count} apps ready to install`,
  catalogIsolation: store
    ? 'Each shortcut opens in its own isolated browser profile'
    : 'Each install is fully isolated',
  addVerb: store ? 'Add' : 'Install',
  addAgain: (count: number) => (store ? `Add another (${count})` : `Install Again (${count})`),
  addedSuccess: (name: string) => (store ? `${name} added to WebCell` : `${name} installed!`),
  addingTitle: (name: string) => (store ? `Adding ${name}…` : `Installing ${name}…`),
  displayModeInstall: store ? 'Choose display mode' : 'Choose display mode',
  displayModeConfirm: store ? 'Add to WebCell' : 'Install',
  yourApps: store ? 'Your shortcuts' : 'Your Apps',
  appsInstalled: (n: number) => (store ? `${n} added` : `${n} installed`),
  installedSection: store ? 'Your shortcuts' : 'Installed',
  emptyTitle: store ? 'No shortcuts yet' : 'No apps yet',
  emptyBody: store
    ? 'Add Instagram, Gmail, Slack and more — each opens in its own isolated session inside WebCell.'
    : 'Install Instagram, Gmail, Slack and more — each with its own isolated session.',
  onboardingTitle: store ? 'Add your favorite websites' : 'Install any website as an app',
  onboardingBody: store
    ? 'Pick sites from the catalog — Instagram, Gmail, Slack, and more. Each one gets its own cookies and storage inside WebCell.'
    : 'Browse the catalog and install Instagram, Gmail, Slack, and more. Each app gets its own isolated cookies and storage.',
  commandCatalogHint: store ? 'Add websites' : 'Install apps',
  removeApp: store ? 'Remove' : 'Uninstall',
  resetApp: store ? 'Reset' : 'Reinstall',
  removeAppTitle: (name: string) => (store ? `Remove ${name}?` : `Uninstall ${name}?`),
  removingApp: store ? 'Removing…' : 'Uninstalling…',
  resetSuccess: store ? 'Shortcut reset' : 'App reinstalled',
  shortcutMenu: store ? 'Pin to Start' : 'Desktop shortcut',
  shortcutSuccess: store ? 'Shortcut created' : 'Shortcut created on desktop',
  showDesktopShortcut: !store,
  showExternalPremiumCheckout: !store,
  premiumStoreNote:
    'Premium upgrades for the Microsoft Store version are managed through Microsoft Store subscriptions.',
  securityEmpty: store
    ? 'Add websites from the catalog to see their security status here.'
    : 'Install apps from the catalog to see their security status here.',
  backgroundNotifyLabel: store ? 'Background notifications for added sites' : 'Background notifications for installed apps',
  settingsNoApps: store ? 'No shortcuts added yet.' : 'No apps installed yet.',
  appLimitHint: store
    ? 'Upgrade to Premium for unlimited shortcuts and cloud sync.'
    : 'Upgrade to Premium for unlimited apps and cloud sync.',
  detailsAdded: store ? 'Added' : 'Installed'
} as const
