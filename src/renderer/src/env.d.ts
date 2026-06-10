import type { AppRecord, SpaceRecord, PurchasedProxyRecord, WebcellApi } from '../../../preload/index'

declare global {
  interface Window {
    webcell: WebcellApi
  }
}

export type { AppRecord, SpaceRecord, PurchasedProxyRecord }

interface ImportMetaEnv {
  readonly VITE_MS_STORE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
