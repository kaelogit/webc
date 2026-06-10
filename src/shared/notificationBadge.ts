/** Parse unread/badge count from common page title patterns. */
export function parseBadgeFromTitle(title: string): number {
  const trimmed = title.trim()
  if (!trimmed) return 0

  const paren = trimmed.match(/^\((\d+)\)/)
  if (paren) return clampCount(Number.parseInt(paren[1], 10))

  const bracket = trimmed.match(/^\[(\d+)\]/)
  if (bracket) return clampCount(Number.parseInt(bracket[1], 10))

  const unread = trimmed.match(/(\d+)\s+unread/i)
  if (unread) return clampCount(Number.parseInt(unread[1], 10))

  const newMsg = trimmed.match(/(\d+)\s+new/i)
  if (newMsg) return clampCount(Number.parseInt(newMsg[1], 10))

  const middle = trimmed.match(/\((\d+)\)/)
  if (middle) return clampCount(Number.parseInt(middle[1], 10))

  return 0
}

function clampCount(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.min(n, 999)
}
