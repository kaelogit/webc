import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()]
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: {
          index: resolve('src/preload/index.ts'),
          fingerprint: resolve('src/preload/fingerprint.ts'),
          browserShell: resolve('src/preload/browserShell.ts'),
          webviewGuest: resolve('src/preload/webviewGuest.ts')
        }
      }
    }
  },
  renderer: {
    base: './',
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src'),
        '@shared': resolve('src/shared'),
        '@assets': resolve('assets')
      }
    },
    plugins: [react()],
    define: {
      'import.meta.env.VITE_MS_STORE': JSON.stringify(process.env.VITE_MS_STORE ?? '')
    },
    build: {
      rollupOptions: {
        input: {
          index: resolve('src/renderer/index.html'),
          browserShell: resolve('src/renderer/browser-shell/index.html')
        }
      }
    }
  }
})
