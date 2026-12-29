// 안드로이드 앱의 설치 파일(APK) 만들기. 준비할 것과 넣을 값은 docs/spec/deploy.md
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

type AssetLink = { target: { package_name: string; sha256_cert_fingerprints: string[] } }

const BUBBLEWRAP = '@bubblewrap/cli@1.28.1'
const BUILD_TOOLS = 'build-tools/36.1.0'
const KEY_ALIAS = 'dwg-viewer'
// 화면에 파일을 전달하는 기능(launchQueue)이 있는 브라우저. 기본 브라우저가 다른 것이어도 크롬으로 고정
const BROWSER = 'com.android.chrome'

const { ANDROID_KEYSTORE_PASSWORD: password, ...env } = process.env
const { ANDROID_APP_HOST: host, ANDROID_KEYSTORE: keystore } = env
if (!host || !keystore || !password) {
  throw new Error('ANDROID_APP_HOST, ANDROID_KEYSTORE, ANDROID_KEYSTORE_PASSWORD를 넣고 실행')
}

const TOOLS = join(homedir(), '.bubblewrap')
const toolsConfig: Record<string, string> = JSON.parse(await readFile(join(TOOLS, 'config.json'), 'utf8'))
env.JAVA_HOME = join(toolsConfig.jdkPath, 'Contents/Home')
env.GRADLE_USER_HOME = join(TOOLS, 'gradle')
const buildTools = join(toolsConfig.androidSdkPath, BUILD_TOOLS)

const SOURCE = fileURLToPath(new URL('../android/', import.meta.url))
const ASSET_LINKS = fileURLToPath(new URL('../public/.well-known/assetlinks.json', import.meta.url))
const OUTPUT = fileURLToPath(new URL('../dist-android/', import.meta.url))
const TWA_MANIFEST = join(OUTPUT, 'twa-manifest.json')
const APP_SOURCE = join(OUTPUT, 'app/src/main')
const APK = join(OUTPUT, 'dwg-viewer.apk')

// 입력을 닫는 것은 물어볼 것이 생겼을 때 답을 기다리며 멈추지 않게 하는 처리
function runBubblewrap(command: string, option: string) {
  execFileSync('npx', ['-y', BUBBLEWRAP, command, option, `--directory=${OUTPUT}`, `--manifest=${TWA_MANIFEST}`], {
    cwd: OUTPUT,
    env,
    stdio: ['ignore', 'inherit', 'inherit'],
  })
}

function insertBefore(text: string, mark: string, added: string): string {
  const parts = text.split(mark)
  if (parts.length !== 2) throw new Error(`안드로이드 매니페스트에서 넣을 자리를 찾지 못함: ${mark}`)
  return parts.join(added + mark)
}

const toMetaData = (name: string, value: string) =>
  `<meta-data android:name="android.support.customtabs.trusted.${name}" android:value="${value}" />\n            `

await rm(OUTPUT, { recursive: true, force: true })
await mkdir(OUTPUT)
const twaManifest = await readFile(join(SOURCE, 'twa-manifest.json'), 'utf8')
const { packageId }: Record<string, string> = JSON.parse(twaManifest)
await writeFile(TWA_MANIFEST, twaManifest.replaceAll('__HOST__', host))
runBubblewrap('update', '--skipVersionUpgrade')

// Bubblewrap의 설정에 없어, 안드로이드 프로젝트를 만든 뒤에 넣는 것
const androidManifest = join(APP_SOURCE, 'AndroidManifest.xml')
let manifest = await readFile(androidManifest, 'utf8')
// 파일을 눌러 연 화면을 닫으면 최근 앱에 눌러도 열리지 않는 카드가 남는 문제. 닫을 때 카드까지 지우는 설정
manifest = insertBefore(
  manifest,
  'android:alwaysRetainTaskState="true"',
  'android:autoRemoveFromRecents="true"\n            ',
)
manifest = insertBefore(
  manifest,
  '<meta-data android:name="android.support.customtabs.trusted.DEFAULT_URL"',
  toMetaData('LAUNCHING_BROWSER', BROWSER) +
    toMetaData('LAUNCHING_BROWSER_NAME', 'Chrome') +
    toMetaData('FILE_HANDLING_ACTION_URL', `https://${host}/?opened`),
)
manifest = insertBefore(manifest, '    </application>', await readFile(join(SOURCE, 'OpenFileActivity.xml'), 'utf8'))
await writeFile(androidManifest, manifest)
await copyFile(
  join(SOURCE, 'OpenFileActivity.java'),
  join(APP_SOURCE, 'java', ...packageId.split('.'), 'OpenFileActivity.java'),
)

runBubblewrap('build', '--skipSigning')
const signer = join(buildTools, 'apksigner')
const signOptions = ['--ks', keystore, '--ks-key-alias', KEY_ALIAS, '--ks-pass', 'env:ANDROID_KEYSTORE_PASSWORD']
execFileSync(signer, ['sign', ...signOptions, '--out', APK, join(OUTPUT, 'app-release-unsigned-aligned.apk')], {
  env: { ...env, ANDROID_KEYSTORE_PASSWORD: password },
})

// 아래 둘은 틀려도 앱이 설치되고 열려서, 파일만 이유 없이 전달되지 않는 것
const packed = execFileSync(join(buildTools, 'aapt2'), ['dump', 'xmltree', '--file', 'AndroidManifest.xml', APK], {
  encoding: 'utf8',
})
if (!packed.includes(BROWSER) || !packed.includes('OpenFileActivity')) {
  throw new Error('크롬으로 여는 설정이나 파일을 받는 액티비티가 APK에 없음')
}
const certificate = execFileSync(signer, ['verify', '--print-certs', APK], { encoding: 'utf8', env })
const fingerprint = /SHA-256 digest: (\w+)/.exec(certificate)?.[1]
const assetLinks: AssetLink[] = JSON.parse(await readFile(ASSET_LINKS, 'utf8'))
const isLinked = assetLinks.some(
  ({ target }) =>
    target.package_name === packageId &&
    target.sha256_cert_fingerprints.some((listed) => listed.replaceAll(':', '').toLowerCase() === fingerprint),
)
if (!isLinked) throw new Error('패키지 이름이나 서명 키의 지문이 public/.well-known/assetlinks.json과 다름')
process.stdout.write(`${APK}\n`)
