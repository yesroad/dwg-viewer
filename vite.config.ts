import { readdir, readFile, realpath } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import packageInfo from './package.json' with { type: 'json' }
import { SHARE_PATH } from './src/constants/routes.ts'

// PDF 열어 보기를 켜고 끄는 값. 끄면 PDF를 여는 부품이 빌드와 오프라인 캐시에 들어가지 않음
const PDF_VIEW = process.env.PDF_VIEW === 'on' ? 'on' : 'off'

const LICENSE_FILE = 'licenses.txt'

const FONT_LICENSES = { Pretendard: 'src/assets/fonts/LICENSE.txt', 'Noto Sans KR': 'public/cad-data/fonts/OFL.txt' }

// PDF.js와 함께 싣는 자료. PDF.js의 라이선스는 Vite가 적고, 이 파일들은 세지 않음
const PDF_VIEW_LICENSES = {
  'Adobe CMap': 'node_modules/pdfjs-dist/cmaps/LICENSE',
  'Foxit Symbol, Dingbats': 'node_modules/pdfjs-dist/standard_fonts/LICENSE_FOXIT',
  'PDFium JBIG2': 'node_modules/pdfjs-dist/wasm/LICENSE_JBIG2',
  'PDF.js JBIG2': 'node_modules/pdfjs-dist/wasm/LICENSE_PDFJS_JBIG2',
  OpenJPEG: 'node_modules/pdfjs-dist/wasm/LICENSE_OPENJPEG',
  'PDF.js OpenJPEG': 'node_modules/pdfjs-dist/wasm/LICENSE_PDFJS_OPENJPEG',
}

const FILE_LICENSES = PDF_VIEW === 'on' ? { ...FONT_LICENSES, ...PDF_VIEW_LICENSES } : FONT_LICENSES

// PDF 부품(@mlightcad/pdf-renderer)이 제 파일 안에 묶어 넣은 부품. 앞의 부품이 설치한 것을 차례로 따라가 찾음
const PDF_RENDERER_INSIDE = [
  ['pdf-lib'],
  ['pdf-lib', '@pdf-lib/standard-fonts'],
  ['pdf-lib', '@pdf-lib/upng'],
  ['@pdf-lib/fontkit'],
  ['pako'],
]

// Vite가 적는 꼴 그대로. 라이선스 파일이 없는 부품은 제목만
async function readPackageLicense(names: string[]): Promise<string> {
  let dir = await realpath('node_modules/@mlightcad/pdf-renderer')
  for (const name of names) dir = dirname(createRequire(join(dir, 'package.json')).resolve(`${name}/package.json`))
  const info: { name: string; version: string; license: string } = JSON.parse(
    await readFile(join(dir, 'package.json'), 'utf8'),
  )
  const file = (await readdir(dir)).find((entry) => /^licen[cs]e/i.test(entry))
  const text = file ? `\n\n${(await readFile(join(dir, file), 'utf8')).trim()}` : ''
  return `## ${info.name} - ${info.version} (${info.license})${text}`
}

// Vite가 모은 부품의 라이선스 전문에, 다른 부품 안에 묶여 Vite가 세지 못하는 부품과 파일로 싣는 폰트, 자료의 것을 덧붙임
function addExtraLicenses(): Plugin {
  return {
    name: 'add-extra-licenses',
    apply: 'build',
    generateBundle: {
      order: 'post',
      async handler(_options, bundle) {
        const file = bundle[LICENSE_FILE]
        if (file?.type !== 'asset') return
        const files = Object.entries(FILE_LICENSES).map(
          async ([name, path]) => `## ${name}\n\n${await readFile(path, 'utf8')}`,
        )
        const texts = await Promise.all([...PDF_RENDERER_INSIDE.map(readPackageLicense), ...files])
        const source = String(file.source)
        // 앱이 따로 넣은 부품(pdf-lib)은 Vite가 이미 적음
        const added = texts.filter((text) => !source.includes(text.slice(0, text.indexOf('\n')) || text))
        file.source = [source, ...added].join('\n\n')
      },
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    addExtraLicenses(),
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
        // mjs, bcmap, pfb는 PDF 열어 보기를 켠 빌드에만 있는 파일
        globPatterns: ['**/*.{js,mjs,css,html,wasm,woff,woff2,json,txt,bcmap,pfb}'],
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
    'import.meta.env.PDF_VIEW': JSON.stringify(PDF_VIEW),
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
