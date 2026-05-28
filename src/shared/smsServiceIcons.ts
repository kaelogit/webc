/** Simple Icons slug per 5sim service id */
export const SMS_SERVICE_ICON_SLUG: Record<string, string> = {
  instagram: 'instagram',
  facebook: 'facebook',
  whatsapp: 'whatsapp',
  telegram: 'telegram',
  google: 'google',
  twitter: 'x',
  tiktok: 'tiktok',
  discord: 'discord',
  snapchat: 'snapchat',
  microsoft: 'microsoft',
  apple: 'apple',
  amazon: 'amazon',
  ebay: 'ebay',
  paypal: 'paypal',
  uber: 'uber',
  tinder: 'tinder',
  linkedin: 'linkedin',
  yahoo: 'yahoo',
  viber: 'viber'
}

export function serviceIconUrl(serviceId: string): string | null {
  const slug = SMS_SERVICE_ICON_SLUG[serviceId.toLowerCase()]
  if (!slug) return null
  return `https://cdn.simpleicons.org/${slug}/E2E8F0`
}

export function serviceInitial(serviceId: string, displayName?: string): string {
  const name = displayName ?? serviceId
  return name.charAt(0).toUpperCase()
}
