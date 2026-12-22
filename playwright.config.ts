import { defineConfig } from '@playwright/test'

const BASE_URL = 'http://localhost:4173'

export default defineConfig({
  testDir: 'e2e',
  // PDF_VIEW=on을 붙여 돌리면 PDF 열어 보기를 켠 빌드에서 확인
  testIgnore: process.env.PDF_VIEW === 'on' ? '**/pdfViewOff.spec.ts' : /\/pdfView(?!Off)\w*\.spec\.ts$/,
  // 브라우저를 따로 받지 않고 설치된 크롬 사용
  use: { baseURL: BASE_URL, channel: 'chrome' },
  webServer: { command: 'pnpm build && pnpm preview', url: BASE_URL },
})
