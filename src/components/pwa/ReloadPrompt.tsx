import { useEffect } from 'react'
import { useI18n } from '../../i18n';
import { useRegisterSW } from 'virtual:pwa-register/react'

export function ReloadPrompt() {
  const { t } = useI18n();
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      // Check for updates every 60 seconds
      if (r) {
        setInterval(() => {
          r.update()
        }, 60000)
      }
    },
    onRegisterError(error) {
      console.error('Service worker registration failed:', error)
    },
  })

  const close = () => {
    setOfflineReady(false)
    setNeedRefresh(false)
  }

  const handleUpdate = () => {
    updateServiceWorker(true)
  }

  // "Ready for offline" is news, not a question: let it go by itself
  useEffect(() => {
    if (!offlineReady || needRefresh) return
    const id = window.setTimeout(() => setOfflineReady(false), 4000)
    return () => window.clearTimeout(id)
  }, [offlineReady, needRefresh, setOfflineReady])

  if (!offlineReady && !needRefresh) {
    return null
  }

  return (
    <div className="fixed left-1/2 z-[1000] w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 rounded-2xl border border-line bg-canvas p-4 shadow-xl" style={{ top: 'calc(var(--safe-top) + 4rem)' }}>
      <div className="mb-3 text-sm font-medium text-black dark:text-white">
        {offlineReady ? (
          <span>{t.pwa.offlineReady}</span>
        ) : (
          <span>{t.pwa.updateAvailable}</span>
        )}
      </div>
      <div className="flex gap-2">
        {needRefresh && (
          <button
            type="button"
            onClick={handleUpdate}
            className="flex-1 rounded-md border border-black bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:border-white dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            {t.pwa.reload}
          </button>
        )}
        <button
          type="button"
          onClick={close}
          className="flex-1 rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:border-black hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:border-white dark:hover:bg-neutral-800"
        >
          {t.pwa.close}
        </button>
      </div>
    </div>
  )
}
