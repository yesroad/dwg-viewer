// 빌드할 때 vite.config.ts가 채우는 값
interface ImportMetaEnv {
  readonly APP_VERSION: string
  readonly BUILT_AT: string
  readonly PDF_VIEW: 'on' | 'off'
}
