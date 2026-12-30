# 엔진

엔진은 `@mlightcad/cad-simple-viewer`와 LibreDWG(WASM). 버전은 `docs/spec/stack.md`. 엔진의 자체 화면은 전부 끄고 앱 화면이 엔진 함수를 부름. 엔진에 기대는 코드는 `src/engine/`에만 둠. 그 안의 prototype, 인스턴스 메서드 오버라이드는 엔진 버그의 workaround이거나 엔진 동작을 앱에 맞춘 것이라 불필요해 보여도 제거하지 않음.

## 엔진이 맡는 것

| 구분 | 엔진이 가진 것 | 앱에서 |
|---|---|---|
| 보기 | 확대, 이동, 전체 보기, 영역으로 이동, 모형/배치 전환, 배경 전환 | 그대로 부름 |
| 레이어 | 목록, 켜기와 끄기 | 그대로 부름 |
| 측정 | 거리, 연속 거리, 면적, 각도, 호 길이, 좌표. 결과를 좌표 JSON으로 | 명령은 엔진의 것, 값 표시는 직접 계산 |
| 마크업 | 화살표, 지시선, 원, 구름, 형광펜, 선, 사각형, 스탬프, 문자. 자료 내보내기와 가져오기 | 저장과 복원에 씀 |
| 내보내기 | PDF(`cad-pdf-core`), 이미지 | PDF는 Blob으로 받아 저장과 공유. 이미지는 직접 캡처 |
| 객체 스냅 | 끝점, 교차점 등. 기본으로 켜져 있음 | 그대로 씀 |
| 화면 | 자체 툴바, 패널, 명령줄, 뷰 큐브 | 전부 끔 |
| 편집 | 그리기, 수정 명령 | 쓰지 않음 |

## 초기화 순서

```ts
import {
  AcApDocManager, AcApFontUtil, AcApI18n, AcApSettingManager, AcEdOpenMode,
  LIBREDWG_PARSER_WORKER_FILE, MTEXT_RENDERER_WORKER_FILE,
} from '@mlightcad/cad-simple-viewer'
import { AcDbDatabaseConverterManager, AcDbFileType } from '@mlightcad/data-model'
import { AcTrMTextRenderer } from '@mlightcad/three-renderer'
import { DwgConverter } from './dwgConverter'

const parserWorkerUrl = `/workers/${LIBREDWG_PARSER_WORKER_FILE}`
const mtextWorkerUrl = `/workers/${MTEXT_RENDERER_WORKER_FILE}`

AcApI18n.setCurrentLocale('ko')
AcApSettingManager.instance.apply(
  { isShowCommandLine: false, isShowToolbar: false, isShowRibbon: false, isShowShortCutToolbar: false,
    isShowViewCubeCompass: false, isShowCoordinate: false, isShowEntityInfo: false, isShowStats: false,
    isShowLanguageSelector: false },
  { persist: false }
)
AcDbDatabaseConverterManager.instance.register(
  AcDbFileType.DWG,
  new DwgConverter({ convertByEntityType: false, useWorker: true, parserWorkerUrl })
)
AcApDocManager.createInstance({
  container, autoResize: true, useMainThreadDraw: true,
  baseUrl: new URL('/cad-data/', location.href).href,
  webworkerFileUrls: { dwgParser: parserWorkerUrl, mtextRender: mtextWorkerUrl },
  simpleUi: false, notificationCenter: false, builtinOpenFileDialog: false, openFileProgressShowBrand: false
})
await AcTrMTextRenderer.getInstance().setDefaultFonts(['noto-sans-kr'])
await AcApFontUtil.ensureDrawingFontLoaded('noto-sans-kr')
```

- 엔진은 도면을 처음 열 때 `import()`로 불러옴. 첫 화면 묶음에 넣지 않음
- 도면 폰트를 받은 뒤에 도면을 엶. 엔진은 폰트가 늦거나 없어도 문자를 뺀 채 다 그린 것으로 답하고, 나중에 받아도 다시 그리지 않음. 한글은 나오고 숫자와 영문만 빠지기도 함
- 폰트를 받았는지는 `AcApFontUtil.isFontLoaded`로 확인. 받지 못하면 열기 실패로 처리하고 다음에 열 때 다시 받음. 기다리는 한도는 엔진이 정한 30초. 파일의 문제가 아니므로 화면에는 연결을 확인하고 다시 열도록 안내
- 주소는 `/workers/`, `/cad-data/`처럼 맨 위에서 시작하게 적음. 화면 주소가 바뀌어도 같은 자리를 가리키게
- 그 밖에 쓰는 것의 출처: `eventBus`, `readLayoutBackgroundColor`는 뷰어(`@mlightcad/cad-simple-viewer`), `AcGeBox2d`, `AcGePoint2d`, `AcDbRasterImage`, `acdbHostApplicationServices`는 `@mlightcad/data-model`, `AcTrLineMaterialManager`는 `@mlightcad/three-renderer`, `acexPdfExportDatabase`는 `@mlightcad/cad-pdf-core`
- 엔진은 하나만 만들고 없애지 않음. 엔진이 그리는 자리(`div`)도 하나만 두고, 화면이 바뀌면 그 화면으로 옮겨 붙임. 없앴다 다시 만들면 이전 엔진의 구독이 남음
- 교차 출처 격리 헤더(COOP, COEP) 없이 동작함
- 읽는 동안의 진행률은 앱이 그림(`eventBus`의 `open-file-progress`). 엔진의 회전 표시(`.ml-ccl-overlay`)는 `src/engine/engine.css`로 숨김
- UCS 아이콘은 `src/engine/engine.css`의 스타일로 숨김. 시스템 변수 `UCSICON`은 도면을 읽는 동안과 이미 꺼진 도면에서 듣지 않음

## 열기

```ts
await docManager.closeDocument()
const isOpened = await docManager.openDocument(`drawing.${format}`, content, {
  mode: AcEdOpenMode.Review, progressiveRendering: false, minimumChunkSize: 1000, timeout: 600_000,
})
await docManager.curView.waitUntilIdle(600_000)
```

- 열기와 닫기는 `src/engine/drawing.ts`의 `openDrawing` 하나. 중단 신호(`AbortSignal`)를 받으면 여는 중이어도, 다 연 뒤여도 도면을 닫음. 여는 중에 화면을 떠나거나 다른 도면으로 바꿀 때 중단함. 닫지 않으면 이전 도면이 메모리에 쌓임
- 남겨 둔 도면: 다 연 도면은 화면을 떠나도 닫지 않고 하나만 남겨 두었다가, 같은 도면을 다시 열 때 그대로 씀. 배치 전환이나 내보내기 같은 작업 중이거나, 지운 도면이거나, 파일 크기가 `constants/limits.ts`의 `KEPT_DRAWING_MAX_BYTES`를 넘으면 떠날 때 닫음. 남겨 둔 뒤에는 다른 도면을 고르거나, 그 도면이나 도면이 든 폴더를 지우거나, 전체 삭제를 할 때 닫음. 중단하는 쪽(`AbortController`)을 `src/services/keptDrawing.ts`에 두어, 목록과 설정에서도 엔진을 불러오지 않고 닫음
- 남겨 둔 도면 다시 보이기: 떠날 때 하던 측정과 마크업 명령을 취소하고 그리기를 멈춤(`pauseDrawing`). 돌아오면 저장된 마크업과 측정을 다시 놓고, 한 프레임 뒤에 한 번만 그림(`resumeDrawing`). 그동안에는 떠날 때의 그림이 보임. 한 프레임을 기다리지 않으면 큰 도면은 다 그릴 때까지 화면이 비어 있음
- 투명도: 객체마다 레이어를 따름, 블록을 따름, 직접 정한 값의 셋. 블록을 따르는 객체는 값이 0으로 적히는데 엔진이 이것을 완전히 투명한 것으로 읽어, 칠한 면이 화면에서 사라짐. 새 버전의 캐드로 저장한 치수의 화살촉이 여기에 듦. 값이 0인 객체는 불투명하게 그림(`src/engine/transparency.ts`)
- DWG의 투명도: 엔진의 변환기(`AcDbLibreDwgConverter`)는 방식의 번호 1(블록을 따름)과 3(직접 정함)을 거꾸로 알아, 직접 정한 값을 버리고 불투명하게 그림. 변환기에 넘기기 전에 3을 1로 바꿈(`src/engine/correctEntity.ts`). DXF는 엔진이 바로 읽음
- DWG의 스플라인: 파서는 DWG에 적힌 값(1 지나는 점으로 그림, 4 닫힘, 8 지나는 점의 간격을 점 사이의 거리로 정함)을 그대로 넘기는데, 엔진은 DXF의 70번 값(1 닫힘, 1024 점 사이의 거리)으로 읽음. 그대로 두면 지나는 점으로 그린 곡선의 끝과 처음이 이어지고, 점이 셋 이하인 곡선은 빠짐. 변환기에 넘기기 전에 DXF의 값으로 바꿈(`src/engine/correctEntity.ts`)
- 곡선 지시선(LEADER): 엔진은 점의 수와 상관없이 3차 곡선으로 만들어, 점이 셋 이하이면 오류를 내고 지시선을 통째로 빠뜨림. 점의 수에 맞춰 차수를 낮춤(`src/engine/curvedLeaders.ts`)
- 블록, 치수, 지시선 안의 문자: 0 레이어에 있는 것은 바깥 객체의 레이어를 따라 색이 정해지고 꺼지는 것이 CAD의 규칙. 엔진은 선만 그렇게 그리고 문자는 0 레이어의 것으로 그림. 문자를 그리기 직전에 레이어와 색을 바깥 객체의 것으로 바꿈(`src/engine/textLayers.ts`). 지시선의 문자와 파일이 없는 그림의 이름은 레이어 이름이 비어 있어, 색을 정할 때 쓴 레이어로 채움. 빼면 치수의 레이어를 꺼도 치수 문자가 남음. 문자 검색은 엔진이 이미 이 규칙으로 거름
- 잘라 보기(XCLIP)를 한 블록: 엔진은 자른 범위에 레이어가 없는 테두리를 더하는데, 객체가 여러 레이어에 있는 블록은 이 테두리에서 그리기가 멈춰 문자가 빠짐. 범위 밖의 글자는 자르지 않고, 다른 블록 안에 든 것은 자리와 자르기를 잃음. 테두리를 빼고, 범위 밖의 글자를 거르고, 다른 블록 안에 든 것의 자리와 자르기를 지켜 옮김(`src/engine/clippedBlocks.ts`)
  - 테두리는 화면과 PDF에 모두 그리지 않음. CAD의 기본값(`XCLIPFRAME` 2)에서 인쇄되지 않는 선
  - 범위에 걸친 글자는 자르지 않음. 가운데가 안에 있으면 통째로 보임
  - 다른 블록 안에 든 것의 선은 제 레이어를 꺼도 남고, 바깥 블록을 놓은 레이어를 꺼야 사라짐
- 다음 도면은 앞 도면의 `closeDocument()`가 끝난 뒤에 엶. 끝나기 전에 열면 엔진이 새 도면까지 함께 지움
- 앞 도면을 읽는 일(`openDocument`)도 끝나기를 기다린 뒤에 다음 도면을 엔진에 넘김. 여는 중에 떠나도 엔진은 끝까지 읽고, 그사이에 넘긴 열기는 중단해도 대기 줄에서 빼지 않음. 줄에 남은 도면이 뒤늦게 열리면 엔진의 세션이 둘이 되어, 그다음 도면부터 로딩에서 멈춤
- 엔진과 폰트를 기다리는 동안 화면을 떠났으면 도면을 열지 않음. 그대로 열면 안 보이는 도면이 메모리에 남음
- 엔진에는 파일 이름 대신 `drawing.dwg`, `drawing.dxf`를 넘김. 엔진이 확장자로 읽는 방법을 고르는데, 사용자의 파일은 확장자와 내용이 다를 수 있음
- 한 번에 처리하는 객체 수(`minimumChunkSize`)는 1,000. 기본값 10은 작은 도면도 잘게 나눠 매번 화면을 기다리므로 3~4배 느림
- 제한 시간(`timeout`)은 10분. 기본값은 30초에 1MB마다 1초를 더한 것이라 느린 휴대폰에서 큰 도면이 실패함
- 그리는 도중의 화면 갱신(`progressiveRendering`)은 끔. 켜면 엔진이 그리는 동안 도면 전체의 범위를 거듭 다시 재서 화면을 맞추는데, 객체가 수십만 개인 도면은 그리는 시간의 85%가 여기에 들어 10분 안에 열리지 않음. 다 그릴 때까지 진행 화면이 도면을 가리므로 도중의 그림은 쓰이지 않음
- 여는 동안의 그리기: 엔진은 위 설정을 꺼도 도면을 읽는 동안 4초마다, 다 읽은 뒤에도 몇 번 더 도면 전체를 그림. `AcTrRenderer`의 `render`를 감싸 여는 동안에는 그리지 않고, 다 연 뒤에 한 번 그림(`src/engine/view.ts`의 `pausePainting`, `resumePainting`). 엔진은 그린 횟수를 세어 다 열렸는지 보는데, 횟수는 그대로 셈. 빼면 GPU가 느린 휴대폰에서 여는 시간이 늚(99MB 도면을 안드로이드 에뮬레이터로 열면 30초)
- 글자 묶기: 엔진은 글자를 모양과 자리별 묶음(`InstancedMesh`)으로 그리는데, 같은 글자도 한 변이 4096인 칸마다 따로 묶고 글자마다 64비트 행렬과 고르기용 상자를 둠. mm로 그린 도면에서는 칸이 문자 몇 개 크기라 묶음이 글자 수의 3분의 1에 이름. `AcTrMeshGlyphWorldBatch`의 `enqueue`를 바꿔, 글자의 자리를 바로 32비트로 적고 모양, 머티리얼, 레이어, 배치, 문자 크기(두 배 단위), 칸이 같은 글자끼리 모음(`src/engine/glyphGroups.ts`). 칸의 한 변은 문자 높이의 32,768배. 더 넓히면 32비트로 적은 자리가 거칠어져, 크게 확대했을 때 글자가 어긋남
- 글자 올리기: 화면에 올릴 때(`flush`) 묶음마다 글자가 하나만 든 것을 엔진에 넘겨 만들게 하고, 만든 묶음에 글자의 자리를 채움(`src/engine/textBatch.ts`). 쌓아 둔 글자가 엔진의 목록에 없으므로, 문자를 하나 그릴 때마다 쌓인 글자를 모두 훑는 일(`clearPending`)도 없음. 빼면 글자가 35만 자인 99MB 도면에서 묶음이 8천 개에서 10만 개로 늘고, 그 도면을 여는 시간이 2분 30초 늚
- 글자 거르기: 엔진은 묶음이 화면 밖에 있어도 그리게 해 둠(`frustumCulled`가 꺼짐). 묶음에 범위(`boundingSphere`)를 채우고 `frustumCulled`를 켬. 또 `AcTrRenderer`의 `render`를 감싸, 그릴 때마다 화면에서 1px(`MIN_TEXT_PIXELS`)보다 작은 문자의 묶음을 숨김. 화면의 px 수는 묶음에서 가장 큰 문자의 높이에 카메라 배율(`camera.zoom`)을 곱한 값. 배치의 뷰포트도 같은 `render`를 거치므로 뷰포트마다 그 배율로 정해짐. 빼면 문자가 많은 도면에서 화면을 끌 때 멈칫거림
- 이미지 저장, 인쇄, 썸네일을 따로 그리는 동안에는 작은 문자도 모두 그림(`drawEveryText`). 빼면 문자가 촘촘한 곳이 그림에서 비어 보임. 조각 밖의 묶음은 이때도 거름
- 도면을 닫기 전과 다시 그리기 전에 화면에 있는 도형의 `geometry.dispose()`를 모두 부름. 글자 묶음을 하나 지울 때마다 three가 그려 둔 도형 전체를 훑고 엔진이 일부 도형을 지우지 않고 남기므로, 빼면 도면을 이어 열거나 배치를 오갈수록 느려짐
- 엔진은 도면을 닫거나 다시 그릴 때 화면을 움직이는 장치(three의 `OrbitControls`)를 배치와 뷰포트마다 새로 붙이고 앞의 것을 떼지 않음. 남은 장치마다 `viewChanged`를 보내 마크업과 측정선을 겹쳐 그리므로, `curView`의 `resetScene`을 감싸 앞의 장치부터 `dispose()`함. 빼면 배경이나 배치를 바꿀수록 확대와 이동이 느려짐
- `openDocument()`는 깨진 파일과 도면이 아닌 파일에도 빈 도면을 주고 `true`로 답함. 모형과 배치에 객체가 하나도 없으면 열기 실패로 처리
- 그리기는 `openDocument()`가 끝난 뒤에도 이어짐. 시간을 재거나 캡처할 때는 `curView.waitUntilIdle()`로 기다림
- 엔진의 마무리(빈 화면 점검, 화면 맞추기)가 끝난 뒤에 다시 그리기와 전체 보기를 함. 끝난 신호는 `docManager.events`의 `initialSceneReady`이고, 실패하면 `openFailed`, 닫으면 `openCancelled`가 대신 옴. 먼저 화면을 비우면 엔진이 빈 도면으로 알고 객체를 레이어보다 먼저 불러와, 그러데이션이 가끔 한 색으로 덮임
- 머리글을 읽은 때(`eventBus`의 `open-file-progress`, `HEADER`의 `END`) 바탕을 새 도면의 바탕색(`readLayoutBackgroundColor`)으로 바꿔 둠. `database.tilemode`가 0이면 배치, 아니면 모형으로 시작하는 도면. 엔진은 문자를 만들 때의 바탕색으로 글자색을 굳히고 새 도면의 바탕색은 다 읽은 뒤에야 맞추므로, 빼면 앞 도면과 바탕이 다를 때 기본색 문자가 바탕과 같은 색으로 남아 안 보임. 같은 신호가 다시 그릴 때도 오므로 여는 동안에만 들음
- 다 그린 뒤 그러데이션 해치(재질에 `u_startColor`가 있음)가 있으면 한 번 다시 그림. 엔진이 다 읽은 뒤에 바탕색을 한 번 더 적용하면서 기본색 레이어를 따르는 그러데이션의 두 색을 한 색으로 덮어쓰므로, 빼면 해치가 통째로 흰색이나 검정이 됨
- 다 그린 뒤에는 점선과 해치 재질의 배율(`u_cameraZoom`)을 화면 배율을 따라 바뀌는 값(`AcTrLineMaterialManager.CameraZoomUniform`)에 다시 이음. 엔진이 재질을 복사하면서 그 순간의 값으로 굳으므로, 빼면 확대해도 점선과 중심선이 실선으로 남음. 흑백을 입힐 때도 블록 안의 점선과 일부 해치는 재질이 복사되므로 입힌 뒤에 다시 이음
- 다 그린 뒤 전체 보기로 맞춤. 배치로 열리는 도면은 엔진이 저장된 범위를 보여 줄 때가 있음
- 빈 배치를 보던 채로 저장된 도면은 모형으로 바꿔서 엶
- DXF는 뷰어가 직접 읽음. 파서 워커와 wasm은 DWG를 열 때만 불러옴

열기 실패의 이유(`src/engine/openError.ts`의 `OpenError`)

| 이유 | 판단 | 목록의 행에 표시 |
|---|---|---|
| `damaged` | 다 읽었는데 모형과 배치에 객체가 하나도 없음 | 함 |
| `connection` | 도면 폰트를 받지 못함. 또는 DWG를 열지 못했고 파서 워커와 wasm을 다시 받아도 받아지지 않음 | 하지 않음 |
| `unknown` | 그 밖. 메모리 부족과 파일 손상을 엔진이 같은 오류로 알려 나눌 수 없음 | 하지 않음 |

## 메모리

휴대폰 브라우저는 메모리를 많이 쓰는 페이지를 끔. 한도는 기기와 브라우저마다 다름.

- 안드로이드 크롬: JS 힙의 한도가 크롬 버전과 RAM에 따라 다르고, 가까워지면 탭이 꺼짐. 크롬 133 에뮬레이터는 RAM 6GB와 12GB 모두 1,078MB(`jsHeapSizeLimit`). V8 소스로는 크롬 138까지 1GB, 143~148은 RAM이 8GB 이상이면 2GB이고 그 미만은 1GB, 149부터 64비트는 RAM의 4분의 1(256MB~4GB)
- 아이폰 사파리: 페이지 프로세스가 쓰는 메모리 전체(JS 힙, wasm, 파일)가 한도를 넘으면 페이지를 새로 고침. 한도는 기기마다 다르고 공개되어 있지 않음

### 보기에 쓰이지 않는 값 빼기

보기만 하는 앱에서 쓰이지 않는 값을 엔진이 만들지 않게 함(`src/engine/memory.ts`, `src/engine/textBatch.ts`). 형식과 상관없이 모든 도면에 적용.

- 치수 정의점: 치수의 익명 블록(`*D`)에 든 `POINT` 가운데 엔진이 그리지 않는 레이어(`database.isLayerDrawable`이 거짓, 보통 `Defpoints`)의 것을 도면 자료로 바꾸기 전에 뺌. 레이어 목록의 객체 수에는 뺀 수를 레이어별로 다시 더함. 읽는 도중에 닫은 도면도 엔진이 끝까지 읽으므로, 그 수는 도면 자료(`database`)마다 따로 둠. 치수에 따로 적은 문자로만 찾은 검색 결과로 이동할 때의 범위는 점이 빠진 만큼 좁아짐. 객체 스냅에 노드(`Node`)를 넣게 되면 치수의 정의점에 붙지 않으므로 되돌림
- xdata: `AcDbObject`의 `setImportedXData`를 감싸, 엔진이 이름으로 찾아 읽는 앱(`ACAD`, `AcadAnnotative`, `AcDbBlockRepBTag`, `HATCHBACKGROUNDCOLOR`, `MLIGHT_VIEW_LAYER_SNAP`)의 것만 도면 자료에 넣음. 나머지는 DXF로 저장할 때만 쓰임. 엔진 버전을 올릴 때 `getXData`, `iterateXData`를 부르는 앱 이름이 늘었는지 확인
- 3D 상자: 엔진이 객체마다 적어 두는 3D 상자(`AcTrLayout`의 `rememberEntityBox3d`)를 적지 않음. `AcTrLayout`을 내보내지 않아 `AcTrScene`의 `addEmptyLayout`이 돌려주는 배치마다 바꾸므로, 엔진을 만들기(`createInstance`) 전에 걸어 둠. 읽는 곳은 모형을 입체로 돌려 볼 때의 고르기(`pickFromScreen`, `selectByProjected3dBox`)뿐이라, 뷰 큐브나 입체 보기를 켜게 되면 되돌림
- 고르기용 색인: 엔진이 객체와 그 부분(블록과 치수 안의 선, 글자)마다 상자를 객체로 두는 색인(`AcTrLayout`의 `_spatialIndex`)을 숫자 표에 적는 것(`src/engine/pickIndex.ts`)으로 바꿈. 3D 상자처럼 `addEmptyLayout`에서 바꾸고, 이미 있던 배치가 돌아온 때는 그대로 둠. 상자를 끌어 고르는 방식(`selectionMode`)은 앱에 없어 받지 않으므로, 넣게 되면 함께 만듦
- 고르기의 답: 누른 자리에서 가까운 100개까지만 돌려줌(`src/engine/pickBox.ts`의 `NEAR_COUNT`). 누른 자리를 덮은 객체는 세지 않고 모두 돌려줌. 스냅은 가장 가까운 점 하나만 쓰는데, 99MB 도면을 전체 보기로 두면 커서 둘레 20px에 객체가 3만 개 들어와, 모두 돌려주면 커서를 옮길 때마다 몇 초씩 멈춤
- 글자 묶음의 머티리얼: 한 번의 `flush`와 `syncCompareMaterials`(흑백) 동안 같은 머티리얼의 `clone`이 복제 하나를 돌려주게 해 묶음들이 같이 씀
- 글자마다의 고르기용 상자와 객체를 찾는 자리: 묶음을 만들고 나면 비움(`_worldPickBoxByObjectId`, `_slotsByObjectId`). 그래서 문자는 눌러서 집히지 않고(스냅에는 원래 쓰이지 않음), 문자 하나만 숨기거나 지우거나 다시 그릴 수 없음. 엔진은 폰트를 늦게 받으면 문자를 다시 그리며 앞의 글자를 지우는데(`removeBySourceId`), 이 앱은 도면 폰트를 먼저 받고 도면을 열므로 그럴 일이 없음. 객체를 고르거나 고치는 기능을 넣게 되면 되돌림
- 이미 그린 객체인지 보기: 엔진은 객체를 그리기 전에 레이어 전체를 두 번씩 훑어 이미 그린 것인지 봄(`AcTrView2d`의 `hasEntity`). 그리기로 하고 적어 둔 이름(`_claimedConvertObjectIds`)에 없으면 훑지 않음. 빼면 레이어가 1,000개인 99MB 도면에서 메모리 14GB를 만들었다 버림
- 여는 시간 기록: 엔진이 열 때마다 그린 블록의 이름을 모두 적는 기록(`AcApOpenFileProfiler`)을 켜지 않음. 콘솔 명령으로만 보는 값
- 변환기는 블록을 도면 자료로 바꾼 뒤에도 파서가 읽어 낸 원본을 변환이 모두 끝날 때까지 들고 있음. `DwgConverter`가 블록 변환(`processBlockTables`) 뒤에 모형 공간을 뺀 블록의 원본을 비움. 모형 공간은 그 뒤에 변환하므로 남김

### 남겨 둔 도면 비우기

남겨 둔 도면을 닫고 다른 도면을 열 때는, 앞 도면이 쓰던 메모리를 다음 도면을 읽기 전에 비움(`src/engine/drawing.ts`의 `dropReferences`). 빼면 99MB 도면 두 개를 이어 열 때 둘이 함께 메모리에 있어, 메모리가 1.5GB인 아이폰이 페이지를 새로 고침.

- three는 마지막에 그린 도형의 목록(`renderLists`)을 다음에 그릴 때까지 들고 있음. 여는 동안에는 그리지 않으므로 직접 비움
- 엔진의 변환기와 진행 표시는 앞 도면의 자료(`AcDbDatabase`)를 다음 도면을 읽을 때까지 들고 있음. 자료의 속을 비우고(`clear`) 원본에서 읽는 객체와의 이음을 끊음(`dropLazyEntities`)
- 떠나지 않고 닫은 도면에는 하지 않음. PDF 저장처럼 화면을 떠난 뒤에도 이어지는 일이 그 자료를 씀
- 사파리는 버린 객체를 바로 치우지 않고, 새로 만든 양이 한참 쌓인 뒤에야 메모리 전체를 훑어 치움. 아이폰에서는 큰 도면(`LARGE_DRAWING_BYTES` 이상)을 읽기 전에 이 일을 먼저 시키고, 끝나기를 1초까지 기다림(`src/engine/collectGarbage.ts`). 이것을 시키는 정식 방법은 없고, 빈 `WebAssembly.Memory`를 하나 만들면 함께 일어남(iOS 18부터)

### 2000 형식의 DWG

파서(wasm)는 파일 전체를 객체마다 큰 구조체로 펼친 뒤 JS 값으로 바꿔 한꺼번에 넘기고, 엔진은 그것을 모두 도면 자료의 객체로 만들어 들고 있음. 이대로 99MB 도면을 열면 사파리의 페이지가 메모리를 5GB 넘게 써서 아이폰이 페이지를 새로 고침. 2000 형식(AC1015)은 파일을 압축하지 않아 객체를 파일에서 바로 읽을 수 있으므로, 자주 나오는 객체는 파서에 넘기지 않고 원본 바이트로 들고 있다가 엔진이 찾을 때 만듦. 뒤의 형식은 파일을 압축해 담아 파서가 모두 읽음.

| 하는 일 | 파일(`src/engine/` 아래) |
|---|---|
| 파일을 둘로 나누기. 파서에 넘길 작은 DWG를 만들고 나머지 객체는 모아 둠 | `dwg/splitDrawing.ts`. 파일의 구역과 객체의 위치표는 `dwg/fileLayout.ts`와 `dwg/objectMap.ts`, 블록 안의 순서는 `dwg/blockChain.ts`, 모으기는 `dwg/packEntities.ts` |
| 객체 하나를 파서와 같은 모양으로 읽기 | `dwg/entityDecoder.ts`. 종류마다 다른 값은 `dwg/entityFields.ts`, `dwg/curveFields.ts`, `dwg/annotationFields.ts`, `dwg/oleFields.ts` |
| 엔진이 블록을 훑거나 핸들로 찾을 때 객체를 만들어 주기 | `dwg/packedEntities.ts`, `lazyEntities.ts` |
| 찾는 문자가 든 객체만 고르기 | `searchedDatabase.ts` |
| 파서와 변환기에 잇기 | `dwgConverter.ts` |
| 배치의 객체를 조금씩 그리기, 꺼져 있던 레이어의 객체 그리기 | `drawLayouts.ts` |

- 직접 읽는 종류: 선, 점, 원, 호, 타원, 스플라인, LWPOLYLINE, OLE, TEXT, MTEXT, INSERT, 치수(선형, 정렬, 각도, 반지름, 지름). 속성이 딸린 INSERT와 확장 사전이 딸린 치수는 파서가 읽음
- 값의 이름과 모양은 파서가 만드는 것과 같게 함. 엔진의 변환기에 그대로 넘기므로, 파서가 다르게 채우는 값(치수의 줄 간격 방식 자리에 든 줄 간격)도 따름
- 읽고 난 자리가 객체에 적힌 끝과 다르면 그 객체는 파서에 넘김. 파일의 구역, 위치표, 객체의 크기가 맞지 않으면 나누지 않고 파일을 통째로 파서에 넘김
- 블록 안의 순서: 이 형식은 블록에 첫 객체와 마지막 객체만 적고, 그 사이는 객체마다 다음 객체를 적거나 위치표의 다음 객체로 이어짐. 이어진 객체에 적힌 소유가 그 블록이 아니면 순서가 깨진 것으로 봄(속성과 꼭짓점은 딸린 객체를 소유로 적으므로 넘어감). 마지막 객체까지 이어지지 않는 블록은 파서가 읽음
- 파서에 넘길 파일: 블록마다 첫 객체를 지움. 파서는 첫 객체가 없는 블록의 객체를 소유로 찾아 넣고, 순서는 앱이 앞에서 읽은 대로 맞춤. 빼면 파서가 끊긴 순서를 따라 다른 블록의 객체로 넘어감
- 치수마다 딸린 블록(`*D`): 안의 객체를 모두 직접 읽고 파서가 읽을 객체가 그 블록을 가리키지도 않으면 블록까지 파서에 넘기지 않음. 파서가 블록 하나에 메모리를 1.5KB씩 쓰기 때문. 이름은 `*D#핸들`로 붙이고, 엔진이 그 이름이나 핸들로 찾을 때 블록을 만들어 줌
- 엔진이 찾을 때마다 객체를 새로 만드므로, 같은 핸들로 두 번 찾으면 서로 다른 객체가 나옴. 찾은 객체를 `===`로 견주거나 고쳐 두고 다시 찾지 않음. 엔진이 들고 있는 객체(파서가 읽은 것)만 볼 때는 `listParsedEntities`를 씀
- 그리기: 엔진은 넘겨받은 객체를 모두 그릴 때까지 하나도 놓지 않음. 1,000개씩 넘기고, 다 그린 뒤에 다음을 넘김. 엔진이 문자를 배치하며 모아 두는 값도 그때마다 버림
- 문자 검색: 찾는 글자가 든 객체만 골라 엔진의 찾기 함수에 넘김(`getSearchedDatabase`). 빼면 글자를 넣을 때마다 객체를 모두 새로 만들어 99MB 도면에서 2초가 걸림
- 스냅: 재는 동안 훑은 블록의 객체를 10만 개까지 들고 있음(`keepWalkedBlocks`). 엔진은 커서를 옮길 때마다, 닿은 선마다 그 블록을 처음부터 훑어 선을 찾으므로, 빼면 선이 2만 개인 블록 위에서 수십 초씩 멈춤
- 지시선: 엔진은 글이 이어져 있지 않은 지시선마다 같은 블록의 MTEXT를 모두 견주어 가까운 것을 찾음(`AcDbLeader`의 `resolveAssociatedMText`). MTEXT만 만들어 넘기고, 만든 목록은 `WeakRef`로 들고 있음. 빼면 지시선이 많은 도면에서 화면이 20초 멈춤
- 꺼진 레이어: 엔진은 레이어를 켜고 끌 때마다 도면의 객체를 모두 훑어 아직 그리지 않은 것을 찾음(`AcTrView2d`의 `convertMissingEntitiesOnLayer`). 여는 동안 레이어가 꺼졌거나 동결돼 그리지 않은 객체의 핸들을 적어 두고, 켤 때 그것만 그림(`drawHiddenEntities`)
- 다 그린 뒤의 점검: 엔진은 화면이 비어 있지 않은지 보려고, `AcApDocManager`의 `isOpenSceneCurrent`를 부르고 바로 도면의 객체를 모두 훑어 셈. 이때는 파서가 읽은 객체만 넘김. 빼면 99MB 도면에서 메모리 1.4GB를 만들었다 버림
- 해치의 경계: 경계를 이루는 객체를 모두 훑어 적는 일(`AcDbHatchAssociationIndex`의 `rebuildIndex`)을 하지 않음. 그 객체를 고칠 때 해치도 고치거나 둘을 함께 고를 때만 쓰임. 객체를 고르거나 고치는 기능을 넣게 되면 되돌림
- 나누기와 모으기는 50ms마다 화면에 차례를 넘김(`src/utils/runInSlices.ts`). 빼면 휴대폰에서 화면이 2초 넘게 멈춤
- 원본 파일: 다 모으면 `structuredClone`의 `transfer`로 메모리를 비움. 엔진은 도면을 다 그릴 때까지 파일을 들고 있음. 저장과 공유에는 저장소의 사본을 씀

## 정적 파일

워커 둘과 wasm은 설치된 부품에서 복사해 `public/workers/`에 둠.

| 파일 | 원본 자리(`node_modules/@mlightcad/` 아래) |
|---|---|
| `libredwg-parser-worker.js` | `libredwg-converter/dist/` |
| `libredwg-web.wasm` | `libredwg-converter/dist/` |
| `mtext-renderer-worker.js` | `cad-simple-viewer/dist/` |

- 워커 파일 이름은 뷰어가 내보내는 상수(`LIBREDWG_PARSER_WORKER_FILE`, `MTEXT_RENDERER_WORKER_FILE`)로 적음
- 복사는 `scripts/`의 스크립트가 하고 `dev`와 `build` 앞에서 돌게 함. 복사한 파일은 저장소에 넣지 않음(무시 목록에 `public/workers/`)
- 도면 폰트는 `public/cad-data/fonts/`에 두고 저장소에 넣음

## 폰트 연결

- `setDefaultFonts(['noto-sans-kr'])` 한 줄로 도면별 폰트 설정 없이 한글이 표시됨. `AcTrMTextRenderer`는 `@mlightcad/three-renderer`에서 import
- 이 설정이 없으면 기본 대체 폰트가 중국어 폰트라 한글이 깨짐
- 도면 폰트에 없는 글자는 `?`로 그려짐. 없는 글자는 `docs/spec/stack.md`의 "도면 폰트"
- 프리셋 `'korean'`은 쓰지 않음. 싣지 않는 SHX 파일을 가리킴
- 폰트 파일 자리: `baseUrl` 아래 `fonts/fonts.json`(배열. 항목은 `{ file, name: [별칭], type: 'mesh' | 'shx' }`)과 폰트 파일. 주소는 `baseUrl + file`로 이어 붙이며 절대 주소는 쓸 수 없음
- 폰트 목록에는 직접 만든 Noto Sans KR 하나만 둠(`docs/spec/stack.md`의 "도면 폰트"). `fonts.json`의 내용은 아래와 같음

```json
[
  {
    "file": "noto-sans-kr.woff",
    "name": [
      "noto-sans-kr", "malgun", "malgungothic", "Malgun Gothic", "맑은고딕", "맑은 고딕",
      "gulim", "gulimche", "굴림", "굴림체", "dotum", "dotumche", "돋움", "돋움체",
      "batang", "batangche", "바탕", "바탕체", "gungsuh", "궁서", "궁서체",
      "nanumgothic", "나눔고딕", "noto sans kr", "noto sans cjk kr", "applegothic", "apple sd gothic neo",
      "hygothic", "hy견고딕", "hy중고딕", "함초롬돋움", "함초롬바탕", "맑은 고딕 semilight"
    ],
    "type": "mesh"
  }
]
```

- `name`은 별칭. 흔한 한글 폰트 이름을 넣어, 그 이름을 가리키는 문자 스타일이 이 폰트로 그려지게 함
- 기호용 폰트의 기본값은 simplex, amgdt이고 `setSymbolFonts`로 바꿀 수 있음. 싣지 않아도 `%%P`(±), `%%C`(Ø)는 도면 폰트로 그려짐
- 엔진은 받은 폰트와 폰트 연결 값을 브라우저 저장소에 남김. 폰트 설정을 바꿔 가며 확인할 때는 브라우저 프로필을 새로 씀

## 조작

| 동작 | 방법 |
|---|---|
| 레이어 목록 | `curDocument.layerStore.getLayers()` |
| 레이어 켜기와 끄기 | `curDocument.layerStore.getLayerService()`의 `setLayerOn(name, on)`. 동결된 레이어를 켤 때는 `setLayerFrozen(name, false)`까지 → `curView.waitUntilIdle()` → 선 재질의 배율 잇기 |
| 배치 목록 | `db.objects.layout.newIterator()` |
| 배치 전환 | `acdbHostApplicationServices().layoutManager.setCurrentLayoutBtrId(id)` → 다시 그리기 → 전체 보기 |
| 다시 그리기 | `redrawDrawing()`(`src/engine/view.ts`). 측정 맡아 두기 → 도형의 `geometry.dispose()` → `curView.clearForRegen()` → `await curDocument.database.regen()` → `curView.waitUntilIdle()` → 선 재질의 배율 잇기 → 측정 되돌리기 |
| 전체 보기 | `curView.zoomTo(범위)`. 범위는 `curView.getDrawingExtents()`에 지금 배치에 있는 문자의 범위를 더한 값 |
| 영역으로 이동 | `curView.zoomTo(new AcGeBox2d(...), margin)` |
| 화면 좌표 | `curView.worldToScreen(p)` |
| 배경 | 시스템 변수 `MODELBKCOLOR`(모형), `PAPERBKCOLOR`(배치)를 바꿈 → 다시 그리기. 이름은 `layoutBackgroundSysVar`, 값은 `layoutBackgroundColorFromRgb` |
| 흑백(인쇄물처럼 검정 선) | `curView.setReadingMode(true)`. 다시 그리지 않아도 바로 바뀌고, 끄면 보던 바탕으로 돌아감. 캡처도 그 상태로 나옴 |

- 레이어를 `layerStore.setLayerOn`으로 끄지 않음. 현재 레이어를 끄면 엔진이 현재 레이어를 다른 것으로 바꾸면서 꺼 둔 레이어를 켬
- 꺼지거나 동결된 채로 열린 레이어의 객체는 켤 때 비로소 그려짐. 다 그려지기를 기다렸다가 선 재질의 배율을 이음. 빼면 확대해도 그 레이어의 점선이 실선으로 보임
- 레이어의 객체 수는 블록 정의 안까지 셈. 모형과 배치에 놓인 객체만 세면 블록 안에만 쓰인 레이어가 0개로 나옴
- 이름이 `*`로 시작하는 레이어(`*ADSK_SYSTEM_LIGHTS` 등)는 AutoCAD가 안에서만 쓰는 것이라 목록에서 뺌
- 배치를 바꾼 뒤에는 반드시 다시 그림. 배치는 흰 바탕, 모형은 검정 바탕이라 바꿀 때 배경색이 달라지는데, 트루타입 방식 폰트(도면 폰트)로 그린 흰색 문자는 다시 그려야 색이 맞춰짐. 빼면 배치로 열린 도면을 모형으로 바꿨을 때 문자가 검정 바탕에 검정으로 남아 안 보임
- 배경을 바꾼 뒤에도 다시 그림. 빼면 흰 배경에서 흰색 문자가 안 보임
- 배경을 `curView.backgroundColor`로 바꾸지 않음. 배치를 바꿀 때마다 엔진이 시스템 변수의 값으로 되돌림. 변수는 도면이 아니라 앱 전체의 값이고, 새로고침하면 처음 값(모형 검정, 배치 흰색)으로 돌아감. 그래서 도면을 열기 전에 설정에 남은 값을 두 변수에 모두 넣음
- 전체 보기에 엔진의 `zoomToFitDrawing()`을 쓰지 않음. 엔진이 세는 범위에는 문자가 빠져 있어, 문자만 있는 배치가 빈 화면으로 나오고 선 밖에 있는 문자가 잘림. 이미지로 저장할 범위도 문자를 더한 값을 씀. 꺼진 레이어의 문자와, 배치의 뷰포트로 비쳐 보이는 모형의 문자는 뺌
- 도면 영역의 크기가 바뀌면 엔진은 배율과 화면 가운데를 그대로 둠. 전체 보기였으면 `curView.events.viewResize`를 듣고 전체 보기를 다시 함. 빼면 창을 줄였을 때 도면이 잘리고, 늘렸을 때 작게 남음
- 엔진은 도면 영역을 화면에서 떼거나 다시 붙이기만 해도 크기가 바뀐 것으로 보고, 그림을 지우거나 전체를 한 번 더 그림. 떼어 둔 동안과 크기가 같을 때는 건너뜀(`skipNeedlessResize`). 엔진은 바뀐 크기를 다음 프레임에야 알므로, 남겨 둔 도면을 새 화면에 붙일 때는 마크업과 측정을 놓기 전에 먼저 알림(`moveEngine`)
- 그리기를 멈춘 동안에는 엔진이 화면을 지우는 것(`clear`, `clearDepth`)도 막음(`skipPausedPaints`). 빼면 점을 찍는 중에 떠났을 때 남겨 둔 그림이 지워져, 돌아왔을 때 다 그릴 때까지 화면이 비어 있음
- 흑백인 채로 다시 그렸으면 흑백을 껐다 다시 켬. 엔진이 새로 그린 선에는 흑백을 적용하지 않음. 도면을 닫을 때는 흑백을 끔
- 선 재질의 배율 잇기는 흑백을 입힌 뒤에 함. 흑백을 입힐 때 엔진이 여러 번 놓은 블록의 재질을 복사하면서 배율이 다시 끊김
- 도면 영역의 높이가 소수인 화면에서는 마지막 줄에 영역 자신의 바탕색이 비침. 도면의 바탕색과 맞춰 두지 않으면 흰 도면 아래에 어두운 줄이 보임
- 브라우저가 그래픽 연결을 끊었다가 다시 이으면(`webglcontextrestored`) 배경색을 다시 넣고 `curView.isDirty = true`로 다시 그리게 함. 휴대폰에서 다른 앱에 다녀오거나 메모리가 모자랄 때 생기는 일. 빼면 도면이 사라진 채로 남고, 움직여서 다시 나와도 배경색이 달라짐
- 다시 그리기에 명령 `regen`은 쓰지 않음. 일을 시작하기 전에 끝난 것으로 답해서 기다릴 수 없음

## 문자 검색

- 문자는 엔진의 찾기 함수(`acapFindText`)로 모음. 모형과 모든 배치의 문자, 블록 속성, 블록 안의 문자, 치수, 지시선, 표를 봄. 꺼지거나 동결된 레이어의 문자와 Xref는 빠짐. 명령 `find`는 엔진의 패널에 묶여 있어 쓰지 않음
- 엔진은 글자 사이의 공백을 구분하는데, 도면에는 글자를 띄어 쓴 문자("사 무 실")가 흔함. 엔진에는 검색어의 첫 글자만 넘겨 넉넉히 받고, 공백을 지운 글로 앱이 다시 거름
- 엔진이 돌려주는 글은 ㎡가 m2로, ㈜가 (주)로 풀려 있음. 한 줄 문자는 원문(`textString`)을 다시 읽어 서식 코드(`%%u`, `%%c` 등)를 지우고 보여 줌. MTEXT의 서식 코드(`{\fGulim|b0|i0|c129|p50;...}`)는 엔진이 지워서 줌
- 이동할 자리는 실제로 그려진 범위(`src/engine/textBatch.ts`의 `findTextBox`)를 씀. `geometricExtents`는 어림한 값이라 글자 폭의 절반 넘게 어긋나기도 함. 블록, 치수, 지시선, 표 안의 문자는 그려진 범위가 없어 엔진이 넓혀 준 범위(`acapFindHitBox`)를 씀
- 표 안의 문자는 표의 기준점에서 잰 값으로 나옴. 표의 `blockTransform`을 곱하지 않으면 엉뚱한 곳으로 이동함
- 배율은 글자 높이가 화면에서 `constants/limits.ts`의 `FOUND_LETTER_PX`가 되는 값. 엔진의 기본(문자가 화면 폭의 1/3)을 쓰면 글자만 보이고 어느 방인지 알 수 없음. 긴 문자는 다 보일 때까지 줄이고, 전체 보기보다 작아지지는 않게 함

## 입력

끌기, 확대, 글쇠의 규칙은 `src/engine/input.ts`에 모음.

- 엔진의 기본은 왼쪽 버튼으로 끌면 선택 상자를 그리는 방식. 앱은 끌면 늘 이동으로 바꿔 씀
- 이동 방식(`curView.mode = AcEdViewMode.PAN`)은 누르는 순간마다 정함. 도면을 열거나 배치를 바꿀 때, 측정을 시작할 때 엔진이 선택 방식으로 되돌림
- 측정 중에 끈 뒤의 `click`은 막음. 막지 않으면 손을 뗀 자리에 점이 찍힘
- 손가락으로 점을 찍으면 엔진이 그 뒤 1초 안의 첫 `click`을 버림. 새로 누르는 순간 `acedClearFollowingClickSink()`로 풂. 빼면 점을 찍자마자 누른 버튼이 먹지 않음
- 두 손가락 확대의 속도(`zoomSpeed`)는 1. 엔진은 휠에 맞춘 5를 손가락에도 써서, 2배로 벌리면 32배로 커짐
- 객체 선택과 마우스를 올렸을 때의 강조(`entityHoverEnabled`)는 끔. 휴대폰에서 길게 눌러 끌 때의 선택 상자도 끔
- 도면을 90도 돌려 보는 동안(도면만 보기)에는 엔진 대신 앱이 손가락을 받아 `curView.zoomTo`로 옮김. 엔진은 손가락의 움직임을 화면 기준으로 재서, 돌린 채로 엔진에 맡기면 도면이 손가락과 직각으로 움직임
- 돌리기는 도면 영역의 요소를 CSS로 돌리는 방식. 엔진의 시점 회전(`viewTwistAngle`)은 배치의 종이만 돌리고 뷰포트 안의 모형은 돌리지 않아 쓰지 않음
- 돌리는 동안에는 캔버스와 그 바깥 요소의 `getBoundingClientRect()`가 돌리기 전의 크기를 답하게 함. 엔진은 측정선과 마크업을 덧그릴 판의 크기를 이 값으로 정해서, 빼면 폭과 높이가 뒤바뀌어 선이 중간에서 잘림
- 글쇠는 엔진에 넘기지 않음. 도면을 한 번 누른 뒤에는 엔진이 글쇠를 먼저 받아 Ctrl+9에 제 명령줄을 띄우고 Ctrl+C에 객체 고르기를 시작함. 점을 받는 중의 Enter와 Esc는 앱이 받아 처리

## 측정과 마크업

- 명령 실행: `await docManager.executeCommandString('measuredistance' | 'measurecontinuous' | 'measurearea' | 'markuprect' | 'markupcloud' ...)`. 점을 다 찍거나 취소하면 끝남. `sendStringToExecute`는 끝나는 때를 알려 주지 않음
- 결과 좌표: 측정은 `listLayoutMeasurements(curView)`, 마크업은 `getMarkupStore().list()`. 측정이 생기고 없어진 것은 `subscribeMeasurements`가 알려 줌
- 측정 지우기: `curView.htmlTransientManager.remove(id)`. 엔진의 `removeMeasurement`는 실행 취소로 되살리려고 그리던 판(화면만 한 캔버스)을 남기고 지운 것을 알려 주지도 않아, 잴 때마다 메모리가 쌓임. 앱에는 실행 취소가 없어 그 기록(`getMeasurementHistory().run`)도 남기지 않음
- 연속 거리: 엔진은 구간마다 거리 하나씩 남기고 판도 하나씩 만듦. 구간이 많으면 휴대폰의 메모리를 많이 써서, 명령이 남기는 것을 막고(`AcApMeasureDistanceEntity`의 `commit`) 찍은 점을 모아 판 하나에 그림(`src/engine/measureRecord.ts`)
- 연속 거리의 기록: 엔진의 거리 기록에 지나온 점(`geometry.points`)을 더한 모양. 엔진의 `placeMeasurementRecord`는 이 점을 몰라 되돌릴 때도 앱이 그림
- 값 표시는 그 좌표로 직접 계산. 엔진의 라벨은 단위 없는 도면에서도 인치 기호가 붙어 `src/engine/engine.css`로 숨김
- 몇 번째 점인지, 스냅까지 거친 커서가 어디인지, 취소했는지는 엔진이 점을 받을 때마다 부르는 `editor.getPoint`를 감싸서 앎
- `getPoint`의 기준점(`useBasePoint`)은 끔. 직교 모드를 켠 채 저장한 도면에서는 다음 점이 기준점의 가로나 세로로만 움직여 비스듬한 거리가 틀리게 나옴
- 면적에서 앞의 선을 가로지르는 자리를 누르면 엔진은 그 점을 빼고 측정을 끝냄. 앱이 먼저 확인해서 점을 다시 받음
- 엔진은 취소해도 점을 세 개 넘게 찍은 면적을 남김. 앱이 지움
- 시스템 변수 `DYNMODE`를 0으로 둠. 커서 옆에 안내와 좌표 입력 칸을 띄우지 않는 값. 도면마다 따로 있어 잴 때마다 정함
- 배치의 좌표는 종이 위의 자리. 점이 모두 한 뷰포트 안에 있으면 `viewport.paperPointToModel`로 모형의 좌표로 바꿔 계산. 뷰포트가 겹쳐 있으면 작은 쪽. 뷰포트 밖이면 용지 단위(`plotPaperUnits`)로 적힌 자리라, inch인 배치는 mm로 바꿔 계산. 용지 크기(`plotPaperSize`)가 0인 배치의 inch는 정하지 않았을 때의 값이라 mm로 봄
- 엔진은 뷰포트 테두리에서 40px 안을 누르면 거기 비친 선에 붙지 않음. `AcTrViewportView`의 `isNearPaperBorder`를 늘 거짓으로 바꿔 씀
- 엔진은 다시 그릴 때마다 측정을 지움. `collectMeasurementRecords`로 맡아 두었다가 다 그린 뒤 `placeMeasurementRecord`로 되돌림
- 휴대폰(터치 기기)에서는 엔진이 입력 패널을 직접 띄움: `.ml-mobile-cmd`(지시문, X/Y), 취소 `.ml-mobile-cmd-cancel`, 확인 `.ml-mobile-cmd-confirm`. 이 패널을 그대로 쓰고 색과 모양만 `src/engine/engine.css`에서 맞춤(`--ml-ui-*` 변수). 명령 중에는 앱의 도구 막대를 숨김
- 입력 패널은 화면 맨 아래에 고정되어 뜨고 높이가 약 170px(접으면 56px). 엔진은 도면 영역의 크기가 바뀌면 화면 가운데를 지키므로, 명령 중에 도면 영역의 높이를 바꾸면 도면이 움직임
- 입력 패널의 도움말 버튼(`.ml-mobile-cmd-help`)은 `src/engine/engine.css`로 숨김. 누르면 바깥 주소의 문서를 불러옴
- 손가락으로 쓰는 기기에서 처음에는 엔진이 "길게 누르면 십자선이 손가락 위에 뜸" 안내 창을 띄움(확인 버튼 `.ml-ui-touch-point-tutorial-ok`). 이 창을 닫아야 누르기가 점으로 들어감
- 휴대폰에서 문서에 키 이벤트(Enter)를 보내는 것으로는 명령이 끝나지 않음. 확인 버튼으로 끝냄. PC는 Enter로 완료, Esc로 취소
- 객체 스냅 설정: `AcApSettingManager.instance.apply({ osnapModes })`. 끝점, 중간점, 교차점을 켜고, 끄면 0
- 치수선 끝: 엔진은 치수선 끝에 그린 점(도트)의 가장자리, 그 앞에서 잘린 치수선, 점의 테두리와 다른 선의 교차점에 붙음. 그대로 두면 치수의 끝을 눌러 재도 적힌 값과 달라, `AcDbDimension`의 `subGetOsnapPoints`와 `subGetIntersectCurves`를 감싸 점의 크기 안에 든 자리를 모두 치수선의 끝으로 모음(`src/engine/dimensionSnap.ts`)
- 마크업 명령: `markupcloud`, `markuparrow`, `markuptext`, `markuprect`, `markupcircle`, `markuphighlight`. 시작할 때 `DYNMODE`를 0으로, 객체 스냅을 끔. 측정에서 켠 스냅이 남으면 점이 끝점으로 끌려감
- 구름, 사각형, 원을 그린 뒤 지시선과 글을 더 받는 단계는 `setMarkupShapeCalloutEnabled(false)`로 끔. 첫 점에 붙는 키워드(설명선 끄기 등)는 `options.keywords.clear()`로 지움. 휴대폰 패널에 단추로 뜨기 때문
- 원의 크기는 `editor.getDistance`, 휴대폰의 문자는 `editor.getString`으로 받음. 안내 문구는 `getPoint`와 함께 감싸서 바꿈. `getString`은 `useDefaultValue`를 끄지 않으면 안내 끝에 `<>`가 붙음
- PC의 문자는 누른 자리의 입력 칸(`.ml-html-text-editing`, contenteditable)에서 받음. Enter나 포커스를 잃으면 끝내고 Esc는 취소. 앱의 완료와 취소 버튼은 누를 때 포커스를 가져가지 않게 막음
- 문자를 비우거나 취소해도 엔진은 "Note"라는 문자를 남김. 입력한 글과 다르면 앱이 `getMarkupPresenter().unpublish`로 지움
- 엔진은 측정 라벨과 마크업 문자를 같은 요소(`.ml-html-badge`)로 만들고 어느 층인지 적지 않음. `AcTrHtmlTransientManager.prototype.add`를 감싸 요소에 `data-layer`를 적고, `src/engine/engine.css`가 이 값으로 측정 라벨만 숨기고 다 그린 마크업을 누르지 못하게 함. 누르면 엔진이 그 마크업을 고르는 대신 도면이 움직여야 하기 때문
- 마크업 표시 끄기는 엔진의 `setMarkupVisible`을 쓰지 않음. 다른 배치의 마크업까지 보이게 되고, 배치를 바꾸면 다시 켜짐. 도면 영역에 `data-markup-hidden`을 붙여 CSS로 숨김
- 마크업 색은 주황(`#f97316`) 한 가지(`setMarkupDrawColor`). 선 굵기는 엔진이 1px로 정해 두어 바꿀 수 없음
- 엔진은 작성자에 도면을 마지막으로 저장한 사람의 로그인 이름을 넣음. 그린 직후 `getMarkupStore().updateMeta(id, { author: '' })`로 비움
- 마크업 저장: `getMarkupStore().list()`의 기록 배열을 그대로 저장. 측정은 `collectMeasurementRecords(curView)`
- 마크업 복원: `getMarkupStore().replaceAll(records)` 다음에 `getMarkupPresenter().republishAll(curView)`. `restore()`만으로는 화면에 그려지지 않음. 측정은 `placeMeasurementRecord`
- 엔진은 다시 그릴 때 마크업을 화면과 자료에서 함께 지움. 측정과 같이 맡아 두었다가 다 그린 뒤 되돌림
- 엔진은 다시 그리거나 도면을 열 때 측정과 마크업을 얹는 관리자(`curView.htmlTransientManager`)를 새로 만들고 지금 배치를 알려 주지 않음. 그대로 두면 되돌린 것이 모든 배치에 보여서, 되돌리기 전에 `setActiveLayoutId(curView.activeLayoutBtrId)`로 알려 줌

## 내보내기

| 형식 | 방법 | 주의 |
|---|---|---|
| 이미지(PNG) | 카메라의 `setViewOffset`으로 화면 크기만 한 조각을 하나씩 그려 2D 캔버스에 이어 붙임(`src/engine/capture.ts`). 범위는 전체(도면과, 넣기로 한 마크업과 측정을 감싸고 둘레에 긴 변의 2%만큼 여백)와 현재 화면 | 엔진의 `AcApRasterImageConvertor`는 배치의 뷰포트 속 내용을 빠뜨리므로 쓰지 않음. 배경은 보고 있는 그대로 |
| PDF | `acexPdfExportDatabase(database, { modelSpaceFit: 'display', displayBox, exportLayouts: false, textMode: 'vector', colorMode, fontMapping })`(`@mlightcad/cad-pdf-core`, `src/engine/pdfRenderer.ts`, `src/engine/pdfExport.ts`). 모형은 이미지와 같은 범위를 한 쪽에. 배치는 범위와 상관없이 그 배치의 용지 한 장 | `textMode`는 `'vector'`만 씀. `'text'`는 숫자 자간이 벌어짐("1 5 0 X1 5 0"). 용지 크기는 엔진이 정함. 배치는 배치의 용지 설정 그대로이고 `displayBox`를 쓰지 않음. 모형은 도면 단위를 1:1로 재고 A0보다 크면 줄임. 쓸 때만 불러옴 |

- 조각을 그리는 동안 카메라의 `zoom`과 `left`, `right`, `top`, `bottom`을 이미지가 커지는 배수만큼 함께 키움. 보이는 범위는 그대로이고 배율만 맞음. 엔진이 이 배율로 점선과 해치 선을 그리므로, 빼면 점선이 실선으로 나오고 해치가 메워짐
- 조각으로 나눠 그리고 이어 붙이는 캔버스는 일반 메모리에 두므로(`willReadFrequently`), 이미지가 커도 그래픽 메모리를 더 쓰지 않음. 이 캔버스를 GPU에 두면 안드로이드 에뮬레이터에서 한 번 저장한 뒤로 도면을 여는 시간이 몇 배로 늘어남. 썸네일에는 쓰지 않음. 사파리가 줄여 그린 선이 어두워짐. 기기가 만들 수 있는 캔버스 크기를 넘으면 `toBlob`이 `null`을 주며, 이때는 실패로 알림
- PDF 플러그인(`@mlightcad/cad-pdf-plugin`)은 결과를 바로 내려받게 되어 있고 묶음이 커서(4.8MB) 쓰지 않음. 플러그인이 안에서 쓰는 `cad-pdf-core`와 `pdf-renderer`를 직접 넣어 결과를 바이트로 받고, 저장과 공유에 씀
- PDF의 선 굵기: 도면의 선 굵기 표시(LWDISPLAY)가 꺼져 있으면 엔진은 모든 선의 굵기를 0(그 기기가 그릴 수 있는 가장 가는 선)으로 적음. 그대로 둠. 종이에 맞춘 굵기(A0에서 0.25mm)를 주면 휴대폰에서 한 장을 다 볼 때 선이 흐려짐
- SVG 플러그인은 쓰지 않음(한글 문자 배치가 깨짐)
- 도곽별 이미지: 장마다 도곽의 범위를 여백 없이 그림(`captureBox`). 마크업과 측정도 장마다 덧그림. 하나씩 차례로 만듦
- 도곽별의 마크업과 측정: 장을 화면에 맞춰 본 크기로 그림. 화면에서 작게 보이던 장(전체 보기의 큰 도면)에 화면 크기 그대로 그리면 펜 굵기와 글 상자가 장보다 커짐. PDF의 마크업 그림도 같음
- 도곽별 PDF: 엔진에는 모형을 여러 쪽으로 내는 옵션이 없고, 범위를 한 장으로 좁혀도 범위 밖의 객체까지 모두 그려 넣음(8MB 도면에서 장마다 4초, 14MB). 고른 장을 모두 감싸는 범위를 한 번만 그린 뒤, `pdf-lib`으로 그 쪽을 그림(Form XObject)으로 넣고 장마다 한 쪽에 그 장 자리만 보이게 놓음(`src/services/export/sheetPdf.ts`). 그린 내용은 파일에 한 번만 들어감. 엔진은 범위를 쪽의 가로와 세로 각각 2% 안쪽에 같은 배율로 그리므로 그 값으로 자리를 셈(`src/utils/sheetPages.ts`). 도면 단위의 실제 크기는 `pdf-renderer`의 `drawingUnitsToPdfPoints(insunits)`. `pdf-lib`의 `embedPdf`가 원래 쪽을 쓰지 않는 채로 복사해 두므로 저장 전에 어디서도 가리키지 않는 객체를 지움. 마크업 그림은 마크업이나 측정이 하나라도 닿은 장에만 하나씩 넣음. 수평으로 잰 거리처럼 두께가 0인 것도 셈
- 마크업과 측정: 엔진이 도면과 따로 화면 위의 판에 그려, 도면을 찍은 그림에는 들어가지 않음. 다 찍은 그림 위에 지금 배치의 것을 같은 모양으로 덧그림(`src/engine/marks.ts`). 구름은 엔진의 `markupCloudVertices`와 `tessellateMarkupCloud`로 물결을 만들고, 선 굵기와 글 상자는 화면보다 커진 배수만큼 키움. 범위가 화면보다 넓으면(확대해 보던 중의 전체) 그 범위를 화면에 맞춰 본 크기로 그림. 전체 범위에는 글 상자의 크기까지 셈(`src/engine/markBounds.ts`). 인쇄도 같음
- PDF의 그림 자리: 그림 파일이 없는 자리와 OLE에는 엔진이 누르면 골라지도록 완전히 투명한 면을 깖. `pdf-renderer`는 완전 투명을 불투명으로 바꿔 칠하므로, 그대로 두면 그 자리가 색으로 꽉 차 아래 도면을 가림. 완전히 투명한 면은 그리지 않게 덮어씀(`src/engine/pdfRenderer.ts`). 화면처럼 테두리와 파일 이름만 남음
- PDF의 0 레이어 색: 블록과 치수 안에 0 레이어로 그린 것이 화면에서는 바깥 객체의 레이어 색인데, `pdf-renderer`는 선과 문자 모두 0 레이어의 색으로 그림. 그대로 둠
- PDF의 뷰포트 테두리: 엔진은 출력하지 않는 레이어의 객체를 화면에도 PDF에도 그리지 않음(여는 옵션 `drawNoPlotLayers`의 기본값). 뷰포트의 테두리만은 `pdf-renderer`가 빠뜨린 것으로 보고 사각형을 직접 그려 넣어, 그대로 두면 화면에 없는 테두리가 PDF에 나옴. 빈 그림을 돌려주게 덮어씀(`src/engine/pdfRenderer.ts`)
- PDF의 마크업과 측정: 엔진은 PDF에 도면 자료만 그림. 투명 바탕에 마크업과 측정만 그린 그림(`captureMarks`)을 `AcDbRasterImage`로 지금 배치에 잠깐 넣고, 다 만든 뒤 지움. 넣는 동안은 `context.suspend()`로 도면의 변경을 화면에 알리지 않아 화면에는 그려지지 않음. 레이어는 도면에 없는 이름(`마크업`, 있으면 `마크업 2`처럼 번호를 붙임). 도면의 레이어에 얹으면 그 레이어를 끈 채 저장할 때 함께 빠짐. 엔진은 넣는 객체의 레이어가 레이어 목록에 없으면 그 레이어를 만들므로, 레이어 이름은 넣은 뒤에 정함. 그림이라 흑백 PDF에서도 제 색

## 인쇄

- 인쇄 버튼은 브라우저 인쇄 창을 바로 엶. 용지, 방향, 컬러/흑백은 그 창에서 고름
- WebGL 화면은 그대로 인쇄되지 않음. 보이는 도면(넣기로 한 마크업과 측정 포함)을 긴 변 4,000px 이미지로 캡처해 인쇄 전용 영역에 넣고 `window.print()`를 부름
- 인쇄용 이미지는 흑백(흰 바탕, 검정 선)으로 캡처. 흑백을 입힌 뒤 점선과 해치 재질의 배율을 다시 잇고 찍음. 빼면 화면의 배율로 그려져 해치가 검게 메워지고 블록 안의 점선이 실선으로 나옴. 캡처가 끝나면 보던 배경으로 되돌림
- 인쇄 전용 영역의 이미지는 인쇄가 끝난 뒤 화면을 처음 누를 때 지움. 안드로이드는 인쇄 창을 연 뒤에 내용을 다시 읽으므로 바로 지우지 않음. 계속 남겨 두면 나중에 브라우저 메뉴로 인쇄할 때 앞의 도면이 나옴
- 인쇄 이미지의 높이 한계는 `100svh`. `100vh`는 안드로이드 크롬이 주소 줄 높이까지 넣어 빈 종이가 한 장 더 나옴
- 도면 둘레의 빈 여백은 잘라 냄. 보이는 범위 가운데 도면이 있는 부분만 캡처. 휴대폰은 화면이 세로로 길어, 빼면 가로로 긴 도면이 종이 폭의 3분의 2쯤으로 작게 나옴
- 실척 출력은 PDF로 내보내 100% 크기로 출력하도록 안내 문구로 알림

## 도면 자료 읽기

| 쓰는 곳 | 읽는 것 |
|---|---|
| 도면 정보 | 버전(파일 머리글 AC10xx), 도면에 적힌 단위, 문자 스타일의 폰트, Xref, 표시 못 한 객체 |
| 썸네일 | 파일 속 썸네일은 없는 파일이 많아 쓰지 않고 처음 열 때 직접 캡처. 도면 전체를 240px 폭(3:2)으로. 크게 그린 뒤 줄여 선이 뭉치지 않게 함 |
| 도곽 인식 | 모형 공간의 LWPOLYLINE 가운데 용지 비율(긴 변과 짧은 변이 1.15~2.25)이고 축에 맞는 닫힌 직사각형(끝점을 처음 점에 겹쳐 닫은 것 포함, 둥근 모서리 제외). 다른 도곽 안에 든 것(겹선 도곽의 안쪽 선, 표제란 칸)과 가장 큰 도곽에 견주어 긴 변이 20%보다 작은 것은 뺌. 꺼진 레이어의 것도 뺌. 순서는 위 줄부터 왼쪽에서 오른쪽(`src/utils/sheetFrame.ts`, `src/engine/sheets.ts`). 도곽이 닫힌 폴리선이 아닌 도면은 인식하지 못하므로 현재 화면으로 저장하도록 안내 |

- 썸네일의 범위가 화면에서 목표 폭의 2.5~5배 화소를 차지하면, 전체 보기를 그려 화면과 썸네일에 한 번만 씀. 도면 주변 여백이 화면 밖으로 나가면 화면의 바탕색으로 채움. 그 범위를 벗어나는 화면에서는 썸네일을 목표 폭의 4배로 따로 그려 줄임.

### 도면 정보

- 단위: `insunits`. 단위가 적혀 있지 않은 DXF를 열면 엔진이 제 기본값(mm)이나 앞 도면의 단위를 그대로 두므로, 열기 전에 0(단위 없음)으로 되돌림
- 없는 Xref: `blockTable.getUnresolvedXrefs()`. DXF는 적힌 경로의 파일 이름. DWG는 경로가 넘어오지 않아 블록 이름(Xref를 붙일 때 파일 이름으로 정해지는 이름)
- 표시 못 한 객체: 파일에 있는데 엔진이 그리지 않거나 테두리만 그리는 객체. 그림 파일이 없는 이미지(Wipeout은 뺌), 미리 보기 그림이 없는 OLE, 형상을 읽지 못한 3D 솔리드와 영역과 표면, 그림이 없는 프록시 객체. 블록 안의 객체는 블록 정의에서 한 번만 셈
- 엔진이 모르는 종류: DXF는 도면 자료에 남아 있어 위와 함께 셈. DWG는 남지 않으므로 파서가 알린 수(`open-file-progress`의 `unknownEntityCount`)를 더함
- DWG의 호 길이 치수, 꺾기 치수, 언더레이(PDF, DWF, DGN), 조명은 파서가 알리지 않고 버려 셀 수 없음. 종류별 개수표(`database.classes`)는 지운 객체까지 세고 옛 형식에서는 0이라 쓰지 않음. 화면에는 "없어요"가 아니라 "찾지 못했어요"로 적음
- 대체된 폰트: 문자 스타일의 `fileName`과 `bigFontFileName`. Noto Sans KR이 아니면 별칭으로 이어진 이름도 모두 대체로 봄. 폰트가 적혀 있지 않은 스타일에는 엔진이 스타일 이름을 넣으므로 기본 스타일의 이름(Standard)은 뺌. 대소문자나 확장자만 다른 것은 하나로 봄

## 참고 값

PC에서의 값.

| 항목 | 값 | 쓰는 곳 |
|---|---|---|
| 메모리 | 8MB 도면(객체 14.6만 개)에서 약 760MB | 큰 도면을 열기 전에 경고하는 이유 |
| 글자 묶음 | 99MB 도면(글자 35만 자)에서 엔진 그대로는 10만 개, 칸을 넓혀 합치면 7,900개. 모두 그리면 묶음 수만큼 그림 | 묶음을 합치고, 화면 밖의 문자와 작은 문자를 거르는 이유 |
| 빌드 크기 | wasm 7.5MB, 뷰어 5.4MB, PDF 부품 1.2MB, 워커 1.6MB | 오프라인 캐시의 파일 크기 한도 |
