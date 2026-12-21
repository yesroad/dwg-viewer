import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import packageInfo from './package.json' with { type: 'json' }
import { SHARE_PATH } from './src/constants/routes.ts'

const LICENSE_FILE = 'licenses.txt'

// Vite가 모은 부품의 라이선스 전문에, 파일로 싣는 폰트의 것을 덧붙임
function addFontLicenses(): Plugin {
  const fonts = { Pretendard: 'src/assets/fonts/LICENSE.txt', 'Noto Sans KR': 'public/cad-data/fonts/OFL.txt' }
  return {
    name: 'add-font-licenses',
    apply: 'build',
    generateBundle: {
      order: 'post',
      async handler(_options, bundle) {
        const file = bundle[LICENSE_FILE]
        if (file?.type !== 'asset') return
        const texts = await Promise.all(
          Object.entries(fonts).map(async ([name, path]) => `## ${name}\n\n${await readFile(path, 'utf8')}`),
        )
        file.source = [file.source, ...texts].join('\n\n')
      },
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    addFontLicenses(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: '도면 뷰어',
        short_name: '도면 뷰어',
        description: '현장에서 휴대폰으로 캐드 도면을 보고 확인하는 앱',
        lang: 'ko',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        share_target: {
          action: SHARE_PATH,
          method: 'POST',
          enctype: 'multipart/form-data',
          params: {
            // 적지 않으면 크롬이 파일과 함께 온 글을 shared.txt라는 파일로 넣음
            text: 'text',
            // 안드로이드에는 DWG, DXF의 형식 이름이 없어 보내는 앱마다 다르게 붙임. 형식을 골라 적으면 파일이 조용히 빠짐
            files: [{ name: 'files', accept: ['*/*'] }],
          },
        },
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,wasm,woff,woff2,json,txt}'],
        importScripts: ['shareTarget.js'],
        // 가장 큰 파일은 DWG를 읽는 wasm(7.5MB)
        maximumFileSizeToCacheInBytes: 15 * 1024 * 1024,
        // 처음 연 화면도 새로 고치지 않고 바로 오프라인에서 쓰기 위한 설정. 새 버전 교체는 여전히 누를 때만 진행
        clientsClaim: true,
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  define: {
    'import.meta.env.APP_VERSION': JSON.stringify(packageInfo.version),
    'import.meta.env.BUILT_AT': JSON.stringify(new Date().toISOString()),
  },
  build: {
    // 따로 불러오는 엔진 묶음이 5.7MB
    chunkSizeWarningLimit: 6000,
    license: { fileName: LICENSE_FILE },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
  },
})
