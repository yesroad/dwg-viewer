import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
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
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,wasm,woff,woff2,json}'],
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
  // 따로 불러오는 엔진 묶음이 5.7MB
  build: { chunkSizeWarningLimit: 6000 },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
  },
})
