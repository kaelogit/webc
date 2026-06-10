-- Admin user overview for dashboard (called via service role from edge function).

CREATE OR REPLACE FUNCTION public.admin_user_overview()
RETURNS TABLE (
  user_id uuid,
  email text,
  created_at timestamptz,
  plan text,
  status text,
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  paystack_subscription_code text,
  premium_trial_used boolean,
  apps_count bigint,
  open_reports bigint,
  last_app_opened timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    u.id AS user_id,
    u.email::text,
    u.created_at,
    COALESCE(s.plan, 'free') AS plan,
    COALESCE(s.status, 'active') AS status,
    s.trial_ends_at,
    s.current_period_end,
    s.paystack_subscription_code,
    COALESCE(s.premium_trial_used, false) AS premium_trial_used,
    COALESCE(a.apps_count, 0) AS apps_count,
    COALESCE(r.open_reports, 0) AS open_reports,
    a.last_app_opened
  FROM auth.users u
  LEFT JOIN public.subscriptions s ON s.user_id = u.id
  LEFT JOIN (
    SELECT
      installed_apps.user_id,
      COUNT(*) AS apps_count,
      MAX(installed_apps.last_opened) AS last_app_opened
    FROM public.installed_apps
    GROUP BY installed_apps.user_id
  ) a ON a.user_id = u.id
  LEFT JOIN (
    SELECT
      proxy_reports.user_id,
      COUNT(*) FILTER (WHERE proxy_reports.status = 'open') AS open_reports
    FROM public.proxy_reports
    GROUP BY proxy_reports.user_id
  ) r ON r.user_id = u.id
  ORDER BY u.created_at DESC;
$$;
