/** True when built for Microsoft Store (APPX). Set via VITE_MS_STORE=true in dist:store. */
export function isMicrosoftStoreBuild(): boolean {
  return import.meta.env.VITE_MS_STORE === 'true'
}
