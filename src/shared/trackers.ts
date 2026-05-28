// Known tracker / analytics domains blocked per app session
export const TRACKER_BLOCK_PATTERNS = [
  '*://*.doubleclick.net/*',
  '*://*.googlesyndication.com/*',
  '*://*.google-analytics.com/*',
  '*://*.analytics.google.com/*',
  '*://*.googletagmanager.com/*',
  '*://*.facebook.net/*',
  '*://*.connect.facebook.net/*',
  '*://*.hotjar.com/*',
  '*://*.mixpanel.com/*',
  '*://*.segment.io/*',
  '*://*.segment.com/*',
  '*://*.amplitude.com/*',
  '*://*.fullstory.com/*',
  '*://*.clarity.ms/*',
  '*://*.ads-twitter.com/*',
  '*://*.linkedin.com/px/*',
  '*://*.tiktok.com/i18n/pixel/*',
  '*://*.snapchat.com/p/*'
]

export const TRACKER_BLOCK_COUNT = TRACKER_BLOCK_PATTERNS.length
