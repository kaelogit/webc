import type { WebcellApi } from '../../../preload/index'

export function getWebcell(): WebcellApi {
  if (!window.webcell) {
    throw new Error('WebCell desktop API is not ready. Close and reopen the app.')
  }
  return window.webcell
}

function mergeById<T extends { id: string }>(local: T[], remote: T[]): T[] {
  const map = new Map<string, T>()
  for (const item of remote) map.set(item.id, item)
  for (const item of local) map.set(item.id, item)
  return [...map.values()]
}

export { mergeById }
