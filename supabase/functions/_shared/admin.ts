/** Shared admin + report helpers for Supabase Edge Functions */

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

export async function requireAdmin(
  req: Request,
  supabase: { auth: { getUser: (token: string) => Promise<{ data: { user: { email?: string } | null } }> } }
): Promise<{ email: string } | Response> {
  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Not authenticated' }), { status: 401 })
  }

  const token = authHeader.replace('Bearer ', '')
  const { data } = await supabase.auth.getUser(token)
  const email = data.user?.email

  const admins = parseAdminEmails(Deno.env.get('WEBCELL_ADMIN_EMAILS'))
  if (!isAdminEmail(email, admins)) {
    return new Response(JSON.stringify({ error: 'Admin access required' }), { status: 403 })
  }

  return { email: email! }
}
