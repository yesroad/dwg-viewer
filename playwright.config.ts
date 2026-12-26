import { defineConfig } from '@playwright/test'

const BASE_URL = 'http://localhost:4173'

// PDF 열어 보기를 켠 빌드에서만 통과하는 테스트
const PDF_VIEW_ON = /\/pdfView(?!Off)\w*\.spec\.ts$/

// PDF_VIEW=on을 붙이면 켠 빌드에서 확인. 켜도 달라지지 않는 화면은 끈 상태에서만 확인
const TESTS =
  process.env.PDF_VIEW === 'on'
    ? { testMatch: [PDF_VIEW_ON, '**/library.spec.ts', '**/flow.spec.ts'] }
    : { testIgnore: PDF_VIEW_ON }

export default defineConfig({
  testDir: 'e2e',
  ...TESTS,
  // 브라우저를 따로 받지 않고 설치된 크롬 사용
  use: { baseURL: BASE_URL, channel: 'chrome' },
  webServer: { command: 'pnpm build && pnpm preview', url: BASE_URL },
})
