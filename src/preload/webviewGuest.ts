import { ipcRenderer } from 'electron'

function readAppId(): string {
  const arg = process.argv.find((a) => a.startsWith('--webcell-app-id='))
  return arg ? arg.slice('--webcell-app-id='.length) : ''
}

function installNotificationBridge(appId: string): void {
  if (!appId || typeof window === 'undefined') return

  const Native = window.Notification
  if (!Native) return
  if ((Native as unknown as { __webcellPatched?: boolean }).__webcellPatched) return

  const Patched = function PatchedNotification(
    this: Notification,
    title: string,
    options?: NotificationOptions
  ) {
    ipcRenderer.send('app-notification:intercept', {
      appId,
      title: title ?? '',
      body: options?.body,
      icon: typeof options?.icon === 'string' ? options.icon : undefined,
      tag: options?.tag
    })

    return {
      close: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
      onclick: null,
      onshow: null,
      onclose: null,
      onerror: null,
      title,
      dir: 'auto',
      lang: '',
      body: options?.body ?? '',
      tag: options?.tag ?? '',
      icon: options?.icon ?? '',
      badge: '',
      data: options?.data ?? null,
      requireInteraction: Boolean(options?.requireInteraction),
      silent: Boolean(options?.silent),
      timestamp: Date.now()
    } as unknown as Notification
  } as unknown as typeof Notification

  Patched.permission = 'granted'
  Patched.requestPermission = () => Promise.resolve('granted' as NotificationPermission)
  ;(Patched as unknown as { __webcellPatched: boolean }).__webcellPatched = true

  window.Notification = Patched
}

installNotificationBridge(readAppId())
