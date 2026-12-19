import {
  AcApDocManager,
  AcApI18n,
  AcApSettingManager,
  LIBREDWG_PARSER_WORKER_FILE,
  MTEXT_RENDERER_WORKER_FILE,
} from '@mlightcad/cad-simple-viewer'
import { AcDbDatabaseConverterManager, AcDbFileType } from '@mlightcad/data-model'
import { AcDbLibreDwgConverter } from '@mlightcad/libredwg-converter'
import { AcTrMTextRenderer } from '@mlightcad/three-renderer'
import './engine.css'

const PARSER_WORKER_URL = `/workers/${LIBREDWG_PARSER_WORKER_FILE}`
const MTEXT_WORKER_URL = `/workers/${MTEXT_RENDERER_WORKER_FILE}`
const DRAWING_FONT = 'noto-sans-kr'

// 없앴다 다시 만들면 이전 엔진의 구독이 남기 때문에, 화면을 오가도 옮겨 붙여 쓰는 하나뿐인 자리.
// 엔진이 누를 때마다 여기에 포커스를 주는데 키보드로 올 수 있는 곳은 아니라서 포커스 테두리는 끔
const host = document.createElement('div')
host.style.cssText = 'position: relative; width: 100%; height: 100%; outline: none'

let starting: Promise<AcApDocManager> | undefined

async function createEngine(): Promise<AcApDocManager> {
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
    },
    { persist: false },
  )
  AcDbDatabaseConverterManager.instance.register(
    AcDbFileType.DWG,
    new AcDbLibreDwgConverter({ convertByEntityType: false, useWorker: true, parserWorkerUrl: PARSER_WORKER_URL }),
  )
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
  })
  await AcTrMTextRenderer.getInstance().setDefaultFonts([DRAWING_FONT])
  return AcApDocManager.instance
}

export function startEngine(container: HTMLElement): Promise<AcApDocManager> {
  container.append(host)
  starting ??= createEngine()
  return starting
}
