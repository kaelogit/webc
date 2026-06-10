import { TRACKER_BLOCK_COUNT } from '@shared/trackers'
import { UI_COPY } from '@shared/uiCopy'
import { useAppStore } from '../../store/appStore'

const PROTECTIONS = [
  { icon: '🔐', title: 'App lock', desc: 'Optional 4–8 digit PIN per app — required to open' },
  { icon: '🛡', title: 'Browser isolation', desc: 'Each app gets a unique browser profile so accounts stay separate' },
  { icon: '🔒', title: 'Session isolation', desc: 'Separate cookies, storage and cache per installed app' },
  { icon: '🚫', title: 'Tracker blocking', desc: `${TRACKER_BLOCK_COUNT} tracker/analytics domains blocked per session` },
  { icon: '📡', title: 'WebRTC protection', desc: 'Non-proxied UDP disabled to prevent IP leaks' },
  { icon: '🌐', title: 'Proxy per app', desc: 'Route each app through its own proxy or buy one from the store' },
  { icon: '👁', title: 'Permission control', desc: 'Camera, mic, location denied by default per app' }
]

export default function SecurityPage() {
  const { apps } = useAppStore()
  const protectedApps = apps.filter((a) => a.fingerprint_profile)
  const lockedApps = apps.filter((a) => a.lock_pin_hash)

  return (
    <div className="flex-1 bg-surface overflow-auto">
      <div className="px-8 py-5 border-b border-white/5">
        <h1 className="text-white text-xl font-bold">Security</h1>
        <p className="text-gray-500 text-sm mt-0.5">How WebCell keeps your accounts isolated</p>
      </div>

      <div className="p-8 space-y-8 max-w-4xl">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PROTECTIONS.map((p) => (
            <div key={p.title} className="bg-surface-card border border-white/5 rounded-xl p-4">
              <span className="text-2xl">{p.icon}</span>
              <h3 className="text-white text-sm font-semibold mt-2">{p.title}</h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>

        <section>
          <h2 className="text-white text-sm font-semibold mb-3">Your apps</h2>
          {apps.length === 0 ? (
            <p className="text-sm text-gray-600">{UI_COPY.securityEmpty}</p>
          ) : (
            <div className="space-y-2">
              {apps.map((app) => {
                const isProtected = Boolean(app.fingerprint_profile)
                const isLocked = Boolean(app.lock_pin_hash)
                const proxyLabel =
                  app.proxy_mode === 'store'
                    ? 'Store proxy'
                    : app.proxy_mode === 'custom'
                      ? 'Custom proxy'
                      : 'Direct connection'

                return (
                  <div
                    key={app.id}
                    className="flex items-center gap-3 bg-surface-card border border-white/5 rounded-xl px-4 py-3"
                  >
                    <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-sm shrink-0 overflow-hidden">
                      {app.icon_url ? (
                        <img src={app.icon_url} alt="" className="w-full h-full object-cover rounded-xl" />
                      ) : (
                        <span className="text-gray-400">{app.name.charAt(0)}</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-medium truncate">{app.name}</p>
                      <p className="text-[11px] text-gray-500 truncate">
                        {isProtected ? 'Isolated profile' : 'Profile pending'} · {proxyLabel}
                        {isLocked ? ' · PIN locked' : ''}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full shrink-0 ${
                        isProtected ? 'bg-green-500/10 text-green-400' : 'bg-white/5 text-gray-500'
                      }`}
                    >
                      {isProtected ? 'Protected' : 'Pending'}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
          <p className="text-xs text-gray-600 mt-3">
            {protectedApps.length} of {apps.length} apps isolated · {lockedApps.length} PIN locked
          </p>
        </section>
      </div>
    </div>
  )
}
