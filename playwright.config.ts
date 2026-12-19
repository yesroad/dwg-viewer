import { defineConfig } from '@playwright/test'

const BASE_URL = 'http://localhost:4173'

export default defineConfig({
  testDir: 'e2e',
  // 브라우저를 따로 받지 않고 설치된 크롬 사용
  use: { baseURL: BASE_URL, channel: 'chrome' },
  webServer: { command: 'pnpm build && pnpm preview', url: BASE_URL },
})
