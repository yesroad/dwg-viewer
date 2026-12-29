import {
  AcApDocManager,
  AcApFontUtil,
  AcApI18n,
  AcApSettingManager,
  LIBREDWG_PARSER_WORKER_FILE,
  MTEXT_RENDERER_WORKER_FILE,
} from '@mlightcad/cad-simple-viewer'
import { AcDbDatabaseConverterManager, AcDbFileType } from '@mlightcad/data-model'
import { AcTrMTextRenderer } from '@mlightcad/three-renderer'
import { MEDIA } from '@/constants/media'
import { canFetch } from './canFetch'
import { setupClippedBlocks } from './clippedBlocks'
import { setupCurvedLeaders } from './curvedLeaders'
import { setupDimensionSnap } from './dimensionSnap'
import { setupRedraw } from './drawLayouts'
import { DwgConverter } from './dwgConverter'
import { setupInput } from './input'
import { setupLazyEntities } from './lazyEntities'
import { setupMarkup } from './markup'
import { setupMeasure } from './measure'
import { setupMemory } from './memory'
import { OpenError } from './openError'
import { setupStatus } from './status'
import { setupTextBatch } from './textBatch'
import { setupTextLayers } from './textLayers'
import { setupTransparency } from './transparency'
import {
  keepSizeWhenTurned,
  redrawOnContextRestored,
  refitOnResize,
  releaseControlsOnReset,
  skipNeedlessResize,
  skipPausedPaints,
} from './view'
import './engine.css'

const PARSER_WORKER_URL = `/workers/${LIBREDWG_PARSER_WORKER_FILE}`
const PARSER_WASM_URL = '/workers/libredwg-web.wasm'
const MTEXT_WORKER_URL = `/workers/${MTEXT_RENDERER_WORKER_FILE}`
const DRAWING_FONT = 'noto-sans-kr'

// 휴대폰에서 처음 측정할 때 엔진이 띄우는 안내. 앱의 문구와 말투를 맞추는 값
const TOUCH_GUIDE = {
  title: '점을 정확하게 찍으려면',
  description:
    '화면을 0.5초쯤 누르고 있으면 손가락 위에 십자선이 나타나요. 그대로 움직여 끝점 가까이에 대면 정확히 붙어요.',
  snoozeToday: '오늘은 다시 보지 않기',
  hideForever: '다시 보지 않기',
}

// 없앴다 다시 만들면 이전 엔진의 구독이 남기 때문에, 화면을 오가도 옮겨 붙여 쓰는 하나뿐인 자리.
// 포커스 테두리를 끈 것은 누를 때마다 엔진이 여기에 포커스를 주기 때문. 키보드로는 올 수 없는 자리
const host = document.createElement('div')
host.className = 'drawing-host'
// 엔진이 띄우는 창의 체크박스 같은 것을 밝은 바탕에 맞추는 값. 없으면 어두운 쪽으로 그림
host.dataset.mlUiTheme = 'light'
host.style.cssText = 'position: relative; width: 100%; height: 100%; outline: none'

let engine: AcApDocManager | undefined
let loadingFont: Promise<void> | undefined

function createEngine(): AcApDocManager {
  AcApI18n.mergeLocaleMessage('ko', { main: { touchPointTutorial: TOUCH_GUIDE } })
  AcApI18n.setCurrentLocale('ko')
  AcApSettingManager.instance.apply(
    {
      isShowCommandLine: false,
      isShowToolbar: false,
      isShowRibbon: false,
      isShowShortCutToolbar: false,
      isShowViewCubeCompass: false,
      isShowCoordinate: false,
      isShowEntityInfo: false,
      isShowStats: false,
      isShowLanguageSelector: false,
      // 엔진은 창이 좁으면 PC도 휴대폰으로 보고, 손가락으로만 되는 방법을 알리는 문제
      ...(!matchMedia(MEDIA.touch).matches && { hideTouchPointTutorial: true }),
    },
    { persist: false },
  )
  AcDbDatabaseConverterManager.instance.register(
    AcDbFileType.DWG,
    new DwgConverter({ convertByEntityType: false, useWorker: true, parserWorkerUrl: PARSER_WORKER_URL }),
  )
  // 엔진이 만들어지면서 생기는 배치에도 적용되게 먼저 부름
  setupMemory()
  setupLazyEntities()
  setupCurvedLeaders()
  setupTextLayers()
  setupClippedBlocks()
  setupRedraw()
  AcApDocManager.createInstance({
    container: host,
    autoResize: true,
    useMainThreadDraw: true,
    baseUrl: new URL('/cad-data/', location.href).href,
    webworkerFileUrls: { dwgParser: PARSER_WORKER_URL, mtextRender: MTEXT_WORKER_URL },
    simpleUi: false,
    notificationCenter: false,
    builtinOpenFileDialog: false,
    openFileProgressShowBrand: false,
    entityHoverEnabled: false,
  })
  setupInput(host)
  setupStatus()
  setupTransparency()
  setupTextBatch()
  skipPausedPaints()
  skipNeedlessResize()
  setupMeasure()
  setupDimensionSnap()
  setupMarkup()
  redrawOnContextRestored()
  releaseControlsOnReset()
  refitOnResize()
  keepSizeWhenTurned()
  return AcApDocManager.instance
}

async function loadDrawingFont() {
  try {
    await AcTrMTextRenderer.getInstance().setDefaultFonts([DRAWING_FONT])
    await AcApFontUtil.ensureDrawingFontLoaded(DRAWING_FONT)
  } catch (cause) {
    throw new OpenError('connection', { cause })
  }
  // 폰트가 늦거나 없어도 엔진은 문자를 뺀 채 다 그린 것으로 답하고, 나중에 받아도 다시 그리지 않기 때문
  if (!AcApFontUtil.isFontLoaded(DRAWING_FONT)) throw new OpenError('connection')
}

export async function startEngine(container: HTMLElement): Promise<AcApDocManager> {
  container.append(host)
  engine ??= createEngine()
  // 받지 못한 결과를 남기면 연결이 돌아온 뒤에 다른 도면을 열어도 계속 실패하기 때문
  loadingFont ??= loadDrawingFont().catch((error: unknown) => {
    loadingFont = undefined
    throw error
  })
  await loadingFont
  return engine
}

// 도면을 연 채로 자리만 새 화면으로 옮김. 엔진은 크기가 바뀐 것을 다음 프레임에야 알아, 마크업과 측정을 놓기 전에 먼저 알림
export function moveEngine(container: HTMLElement): void {
  container.append(host)
  AcApDocManager.instance.curView['onWindowResize']()
}

// 엔진은 DWG 읽기 워커를 못 받은 것과 읽다가 멈춘 것을 같은 오류로 알리기 때문에, 실패한 뒤에 직접 받아 보고 구분
export async function canLoadParser(): Promise<boolean> {
  const results = await Promise.all([PARSER_WORKER_URL, PARSER_WASM_URL].map(canFetch))
  return results.every(Boolean)
}
