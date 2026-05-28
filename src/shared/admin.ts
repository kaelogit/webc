/** Comma-separated admin emails — same list in VITE_WEBCELL_ADMIN_EMAILS and WEBCELL_ADMIN_EMAILS */

export function parseAdminEmails(raw?: string): string[] {
  return (raw ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

export function isAdminEmail(email: string | undefined | null, adminList: string[]): boolean {
  if (!email || adminList.length === 0) return false
  return adminList.includes(email.toLowerCase())
}

export function getClientAdminEmails(): string[] {
  return parseAdminEmails(import.meta.env.VITE_WEBCELL_ADMIN_EMAILS as string | undefined)
}

export interface ProxyReportRecord {
  id: string
  user_id: string
  user_email: string | null
  purchased_proxy_id: string
  webshare_proxy_id: string | null
  proxy_label: string
  issue: string
  status: 'open' | 'replacing' | 'resolved' | 'dismissed'
  admin_note: string | null
  replaced_at: string | null
  created_at: string
}
