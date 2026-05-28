export interface CatalogApp {
  id: string
  name: string
  url: string
  /** Optional mobile-optimized URL (m. sites) */
  mobileUrl?: string
  icon: string
  category: CatalogCategory
  description: string
  /** Bump when URL/icon/settings change — triggers update prompt on installed apps */
  revision: number
}

export type CatalogCategory =
  | 'Social'
  | 'Communication'
  | 'Productivity'
  | 'Entertainment'
  | 'Developer'
  | 'Finance'
  | 'Shopping'
  | 'Dating'

export const CATALOG_CATEGORIES: CatalogCategory[] = [
  'Social',
  'Communication',
  'Productivity',
  'Entertainment',
  'Developer',
  'Finance',
  'Shopping',
  'Dating'
]

function icon(domain: string): string {
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
}

export const APP_CATALOG: CatalogApp[] = [
  // Social
  { revision: 1, id: 'instagram', name: 'Instagram', url: 'https://www.instagram.com', icon: icon('instagram.com'), category: 'Social', description: 'Photo and video sharing' },
  { revision: 1, id: 'facebook', name: 'Facebook', url: 'https://www.facebook.com', mobileUrl: 'https://m.facebook.com', icon: icon('facebook.com'), category: 'Social', description: 'Social networking' },
  { revision: 1, id: 'twitter', name: 'X (Twitter)', url: 'https://x.com', icon: icon('x.com'), category: 'Social', description: 'Microblogging and news' },
  { revision: 1, id: 'tiktok', name: 'TikTok', url: 'https://www.tiktok.com', icon: icon('tiktok.com'), category: 'Social', description: 'Short-form video' },
  { revision: 1, id: 'linkedin', name: 'LinkedIn', url: 'https://www.linkedin.com', icon: icon('linkedin.com'), category: 'Social', description: 'Professional networking' },
  { revision: 1, id: 'reddit', name: 'Reddit', url: 'https://www.reddit.com', icon: icon('reddit.com'), category: 'Social', description: 'Community discussions' },
  { revision: 1, id: 'pinterest', name: 'Pinterest', url: 'https://www.pinterest.com', icon: icon('pinterest.com'), category: 'Social', description: 'Visual discovery' },
  { revision: 1, id: 'threads', name: 'Threads', url: 'https://www.threads.net', icon: icon('threads.net'), category: 'Social', description: 'Text-based social' },

  // Communication
  { revision: 1, id: 'gmail', name: 'Gmail', url: 'https://mail.google.com', icon: icon('gmail.com'), category: 'Communication', description: 'Email by Google' },
  { revision: 1, id: 'outlook', name: 'Outlook', url: 'https://outlook.live.com', icon: icon('outlook.com'), category: 'Communication', description: 'Email and calendar' },
  { revision: 1, id: 'slack', name: 'Slack', url: 'https://slack.com/signin', icon: icon('slack.com'), category: 'Communication', description: 'Team messaging' },
  { revision: 1, id: 'discord', name: 'Discord', url: 'https://discord.com/app', icon: icon('discord.com'), category: 'Communication', description: 'Voice and text chat' },
  { revision: 1, id: 'telegram', name: 'Telegram', url: 'https://web.telegram.org', icon: icon('telegram.org'), category: 'Communication', description: 'Secure messaging' },
  { revision: 1, id: 'whatsapp', name: 'WhatsApp', url: 'https://web.whatsapp.com', icon: icon('whatsapp.com'), category: 'Communication', description: 'Messaging app' },
  { revision: 1, id: 'teams', name: 'Microsoft Teams', url: 'https://teams.microsoft.com', icon: icon('teams.microsoft.com'), category: 'Communication', description: 'Work collaboration' },
  { revision: 1, id: 'zoom', name: 'Zoom', url: 'https://zoom.us/signin', icon: icon('zoom.us'), category: 'Communication', description: 'Video meetings' },

  // Productivity
  { revision: 1, id: 'notion', name: 'Notion', url: 'https://www.notion.so', icon: icon('notion.so'), category: 'Productivity', description: 'Notes and docs' },
  { revision: 1, id: 'google-docs', name: 'Google Docs', url: 'https://docs.google.com', icon: icon('docs.google.com'), category: 'Productivity', description: 'Online documents' },
  { revision: 1, id: 'google-drive', name: 'Google Drive', url: 'https://drive.google.com', icon: icon('drive.google.com'), category: 'Productivity', description: 'Cloud storage' },
  { revision: 1, id: 'trello', name: 'Trello', url: 'https://trello.com', icon: icon('trello.com'), category: 'Productivity', description: 'Project boards' },
  { revision: 1, id: 'asana', name: 'Asana', url: 'https://app.asana.com', icon: icon('asana.com'), category: 'Productivity', description: 'Task management' },
  { revision: 1, id: 'monday', name: 'Monday.com', url: 'https://monday.com', icon: icon('monday.com'), category: 'Productivity', description: 'Work OS' },
  { revision: 1, id: 'airtable', name: 'Airtable', url: 'https://airtable.com', icon: icon('airtable.com'), category: 'Productivity', description: 'Spreadsheet-database' },
  { revision: 1, id: 'evernote', name: 'Evernote', url: 'https://www.evernote.com', icon: icon('evernote.com'), category: 'Productivity', description: 'Note taking' },
  { revision: 1, id: 'calendly', name: 'Calendly', url: 'https://calendly.com', icon: icon('calendly.com'), category: 'Productivity', description: 'Scheduling' },

  // Entertainment
  { revision: 1, id: 'youtube', name: 'YouTube', url: 'https://www.youtube.com', icon: icon('youtube.com'), category: 'Entertainment', description: 'Video streaming' },
  { revision: 1, id: 'netflix', name: 'Netflix', url: 'https://www.netflix.com', icon: icon('netflix.com'), category: 'Entertainment', description: 'Movies and TV' },
  { revision: 1, id: 'spotify', name: 'Spotify', url: 'https://open.spotify.com', icon: icon('spotify.com'), category: 'Entertainment', description: 'Music streaming' },
  { revision: 1, id: 'twitch', name: 'Twitch', url: 'https://www.twitch.tv', icon: icon('twitch.tv'), category: 'Entertainment', description: 'Live streaming' },
  { revision: 1, id: 'soundcloud', name: 'SoundCloud', url: 'https://soundcloud.com', icon: icon('soundcloud.com'), category: 'Entertainment', description: 'Audio platform' },

  // Developer
  { revision: 1, id: 'github', name: 'GitHub', url: 'https://github.com', icon: icon('github.com'), category: 'Developer', description: 'Code hosting' },
  { revision: 1, id: 'gitlab', name: 'GitLab', url: 'https://gitlab.com', icon: icon('gitlab.com'), category: 'Developer', description: 'DevOps platform' },
  { revision: 1, id: 'vercel', name: 'Vercel', url: 'https://vercel.com', icon: icon('vercel.com'), category: 'Developer', description: 'Deployment platform' },
  { revision: 1, id: 'stackoverflow', name: 'Stack Overflow', url: 'https://stackoverflow.com', icon: icon('stackoverflow.com'), category: 'Developer', description: 'Developer Q&A' },

  // Finance
  { revision: 1, id: 'paypal', name: 'PayPal', url: 'https://www.paypal.com', icon: icon('paypal.com'), category: 'Finance', description: 'Online payments' },
  { revision: 1, id: 'stripe-dash', name: 'Stripe', url: 'https://dashboard.stripe.com', icon: icon('stripe.com'), category: 'Finance', description: 'Payment dashboard' },
  { revision: 1, id: 'wise', name: 'Wise', url: 'https://wise.com', icon: icon('wise.com'), category: 'Finance', description: 'International transfers' },

  // Shopping
  { revision: 1, id: 'amazon', name: 'Amazon', url: 'https://www.amazon.com', icon: icon('amazon.com'), category: 'Shopping', description: 'Online shopping' },
  { revision: 1, id: 'ebay', name: 'eBay', url: 'https://www.ebay.com', icon: icon('ebay.com'), category: 'Shopping', description: 'Marketplace' },
  { revision: 1, id: 'shopify', name: 'Shopify', url: 'https://admin.shopify.com', icon: icon('shopify.com'), category: 'Shopping', description: 'Store admin' },
  { revision: 1, id: 'etsy', name: 'Etsy', url: 'https://www.etsy.com', icon: icon('etsy.com'), category: 'Shopping', description: 'Handmade marketplace' },

  // Dating — install as app + pair with residential proxy for separate accounts
  { revision: 1, id: 'tinder', name: 'Tinder', url: 'https://tinder.com', icon: icon('tinder.com'), category: 'Dating', description: 'Swipe-based dating' },
  { revision: 1, id: 'bumble', name: 'Bumble', url: 'https://bumble.com', icon: icon('bumble.com'), category: 'Dating', description: 'Women-first dating' },
  { revision: 1, id: 'hinge', name: 'Hinge', url: 'https://hinge.co', icon: icon('hinge.co'), category: 'Dating', description: 'Relationship-focused dating' },
  { revision: 1, id: 'match', name: 'Match', url: 'https://www.match.com', icon: icon('match.com'), category: 'Dating', description: 'Classic online dating' },
  { revision: 1, id: 'okcupid', name: 'OkCupid', url: 'https://www.okcupid.com', icon: icon('okcupid.com'), category: 'Dating', description: 'Question-based matching' },
  { revision: 1, id: 'pof', name: 'Plenty of Fish', url: 'https://www.pof.com', icon: icon('pof.com'), category: 'Dating', description: 'Free dating platform' },
  { revision: 1, id: 'badoo', name: 'Badoo', url: 'https://badoo.com', icon: icon('badoo.com'), category: 'Dating', description: 'Global dating network' },
  { revision: 1, id: 'feeld', name: 'Feeld', url: 'https://feeld.co', icon: icon('feeld.co'), category: 'Dating', description: 'Open-minded connections' },
  { revision: 1, id: 'eharmony', name: 'eHarmony', url: 'https://www.eharmony.com', icon: icon('eharmony.com'), category: 'Dating', description: 'Compatibility matching' },
  { revision: 1, id: 'heatedaffairs', name: 'Heated Affairs', url: 'https://www.heatedaffairs.com', icon: icon('heatedaffairs.com'), category: 'Dating', description: 'Discreet affair dating' },
  { revision: 1, id: 'ashleymadison', name: 'Ashley Madison', url: 'https://www.ashleymadison.com', icon: icon('ashleymadison.com'), category: 'Dating', description: 'Discreet connections' },
  { revision: 1, id: 'adultfriendfinder', name: 'AdultFriendFinder', url: 'https://adultfriendfinder.com', icon: icon('adultfriendfinder.com'), category: 'Dating', description: 'Adult dating community' },
  { revision: 1, id: 'seeking', name: 'Seeking', url: 'https://www.seeking.com', icon: icon('seeking.com'), category: 'Dating', description: 'Premium dating' },
  { revision: 1, id: 'zoosk', name: 'Zoosk', url: 'https://www.zoosk.com', icon: icon('zoosk.com'), category: 'Dating', description: 'Behavioral matchmaking' },
  { revision: 1, id: 'ourtime', name: 'OurTime', url: 'https://www.ourtime.com', icon: icon('ourtime.com'), category: 'Dating', description: 'Dating for 50+' }
]

export function getCatalogApp(id: string): CatalogApp | undefined {
  return APP_CATALOG.find((a) => a.id === id)
}

export function getCatalogRevision(catalogId: string): number {
  return getCatalogApp(catalogId)?.revision ?? 0
}

export function resolveCatalogUrl(
  catalogApp: CatalogApp,
  preset: 'vertical' | 'classic' | 'wide' | string
): string {
  if (normalizeWindowPreset(preset) === 'vertical' && catalogApp.mobileUrl) return catalogApp.mobileUrl
  return catalogApp.url
}

function normalizeWindowPreset(raw: string): 'vertical' | 'classic' | 'wide' {
  const map: Record<string, 'vertical' | 'classic' | 'wide'> = {
    mobile: 'vertical',
    tablet: 'vertical',
    desktop: 'classic',
    vertical: 'vertical',
    classic: 'classic',
    wide: 'wide'
  }
  return map[raw] ?? 'classic'
}

export function searchCatalog(query: string, category?: CatalogCategory | 'All'): CatalogApp[] {
  const q = query.trim().toLowerCase()
  return APP_CATALOG.filter((app) => {
    const matchesCategory = !category || category === 'All' || app.category === category
    const matchesQuery =
      !q ||
      app.name.toLowerCase().includes(q) ||
      app.description.toLowerCase().includes(q) ||
      app.category.toLowerCase().includes(q)
    return matchesCategory && matchesQuery
  })
}
