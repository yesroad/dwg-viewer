# 기술 스택

## 스택

| 영역 | 선택 | 쓰임 |
|---|---|---|
| 앱 형태 | 정적 단일 페이지 앱 + PWA | 서버 없음. 오프라인 실행과 홈 화면 설치 |
| 빌드 | Vite | 워커와 wasm을 정적 파일로 둠 |
| 화면 | React + TypeScript | |
| 라우팅 | React Router | 휴대폰 뒤로 가기, 주소로 화면 복원 |
| 상태 | 전역 스토어 없음 | 저장된 자료는 쿼리 캐시, 엔진 상태는 구독 훅(`useSyncExternalStore`), 화면 상태는 주소와 컴포넌트 |
| 저장 자료 조회 | TanStack Query | IndexedDB 읽기와 쓰기를 queries → services 순서로 둠 |
| 스타일 | Tailwind CSS v4 | 값은 시안, 색 이름은 shadcn(아래 "색 이름") |
| 겹쳐 뜨는 부품 | shadcn/ui(스타일 `base-nova`) + Base UI(`@base-ui/react`) | 다이얼로그, 확인 창, 시트, 누른 자리 메뉴, 낱말 설명, 토스트 |
| 아이콘 | Phosphor(`@phosphor-icons/react`), 선형 한 굵기 | shadcn 설정의 아이콘도 Phosphor |
| 화면 폰트 | Pretendard 가변 폰트 | 버튼, 목록, 표 같은 화면 글자 |
| 도면 폰트 | Noto Sans KR | 엔진이 도면 속 글자를 그릴 때 |
| 저장 | IndexedDB(`idb`) | 파일 사본, 폴더, 썸네일, 마크업, 설정 |
| ZIP | `fflate` | 도곽별 이미지 묶음과 백업 |
| PDF 쪽 나누기 | `pdf-lib` | 도곽별 PDF에서 한 번 그린 도면을 장마다 한 쪽으로 |
| PDF 보기 | PDF.js(`pdfjs-dist`) | PDF 열어 보기. 설정값을 켠 빌드에만 들어감 |
| PWA | `vite-plugin-pwa` | 오프라인 캐시, 설치 정보 |
| 안드로이드 앱 | Bubblewrap(`@bubblewrap/cli`) | 배포한 주소를 크롬으로 여는 앱(TWA)의 APK 만들기. `docs/spec/deploy.md` |
| 테스트 | Vitest, Testing Library, jsdom, `fake-indexeddb`, Playwright | 순수 함수 단위 테스트, 화면 조각 테스트(jsdom이 브라우저를 대신함), 저장소 테스트(`fake-indexeddb`가 IndexedDB를 대신함), 도면을 여는 화면 흐름 테스트 |
| 린트 | oxlint, Prettier | 폴더 경계 규칙을 린트로 강제 |
| 패키지 관리 | pnpm | |
| 배포 | Vercel 정적 배포 | `docs/spec/deploy.md` |

뼈대는 `pnpm create vite`의 React + TypeScript 템플릿으로 만듦. 템플릿의 린트 설정은 쓰지 않고 `docs/spec/architecture.md`의 oxlint 설정을 씀.

쓰지 않는 것
- Next.js와 서버 렌더링, 서버 함수, 서버 DB
- 전역 스토어
- shadcn의 입력 칸, 드롭다운, 탭, 전환. 이 넷은 직접 만듦(밑줄 입력 칸, 회색 띠 전환). 드롭다운은 기기의 기본 선택 창을 씀
- 버튼은 shadcn이 함께 넣는 파일 하나를 시안 모양으로 고쳐 앱 전체에서 씀

## 버전

엔진 부품은 아래 버전으로 정확히 고정(`^` 없이). 뷰어 1.8.8은 `data-model` 1.16.21을 정확히 요구하고, 범위 지정으로 다른 버전이 설치되면 PDF 부품 설치가 충돌함.

| 엔진 부품 | 버전 | 라이선스 |
|---|---|---|
| `@mlightcad/cad-simple-viewer` | 1.8.8 | MIT |
| `@mlightcad/data-model` | 1.16.21 | MIT |
| `@mlightcad/libredwg-converter` | 3.16.21 | GPL-3.0 |
| `@mlightcad/libredwg-web` | 0.9.11 | GPL-3.0 |
| `@mlightcad/cad-pdf-core` | 1.8.8 | MIT |
| `@mlightcad/pdf-renderer` | 1.8.8 | MIT |
| `@mlightcad/three-renderer` | 1.8.8 | MIT |
| `@mlightcad/mtext-renderer` | 0.13.17 | MIT |
| `@mlightcad/common` | 1.16.26 | MIT |
| `@mlightcad/geometry-engine` | 3.16.26 | MIT |
| `@mlightcad/graphic-interface` | 3.16.26 | MIT |

- 직접 import하는 것은 여섯(뷰어, `data-model`, `libredwg-converter`, `cad-pdf-core`, `pdf-renderer`, `three-renderer`). `pdf-renderer`는 `cad-pdf-core`가 따로 설치하도록 요구해 `package.json`에 넣었고, 도곽별 PDF의 쪽 크기에 단위 환산(`drawingUnitsToPdfPoints`)만 가져다 씀. 나머지는 함께 설치되는 것
- PDF 플러그인(`@mlightcad/cad-pdf-plugin`)은 넣지 않음. 결과를 바로 내려받게 되어 있고 묶음이 큼
- 마지막 셋은 `data-model`이 범위로 요구하므로 `pnpm-workspace.yaml`의 `overrides`로 고정
- 엔진 부품은 한 묶음으로 올림. 올릴 때마다 확인하는 것은 아래 "엔진을 올릴 때"

### 엔진을 올릴 때

올린 뒤에 아래를 앞 버전과 견줌.

- 한글 표시, PDF 숫자 자간, DXF 열기
- 바탕색이 다른 DWG를 이어 열었을 때의 문자색(모형 다음에 배치, 배치를 오간 뒤에 모형). DXF로는 드러나지 않음
- 확대했을 때의 점선과 중심선
- 새 버전의 캐드로 저장한 DWG의 치수 화살촉과 반투명한 해치
- 지나는 점으로 그린 스플라인이 있는 DWG에서 곡선이 빠지거나 끝과 처음이 이어지지 않는지. 파서가 적는 값을 `src/engine/correctEntity.ts`가 바꿔 넘기므로, 파서나 변환기가 고쳐지면 두 번 바꾸게 됨(반투명한 해치도 같음)
- 점이 셋인 곡선 지시선. `src/engine/curvedLeaders.ts`가 `AcDbLeader`의 `createSplineIfNeeded`, `_splineGeo`, `_updated`에 기댐
- 저장한 이미지에 든 뷰포트 속 내용
- 잘라 보기를 한 블록과, 치수의 레이어를 껐을 때의 치수 문자. `src/engine/clippedBlocks.ts`가 `AcDbBlockReference`의 `attachSpatialClip`, `AcTrBatchedGroup`의 `cloneEntityAsPlainShell`, `AcTrGlyphEntity`의 `attachRendered`에, `src/engine/textLayers.ts`가 `AcTrGlyphEntity`의 `asyncDraw`, `_entityTraits`, `_colorSettings`와 `AcTrMTextColorUtil`에 기댐
- 8MB 도면에서 배치를 여러 번 오가거나 이어서 다른 도면을 열 때 시간이 늘지 않는지
- 도곽별 PDF의 쪽마다 그 장이 꼭 맞게 들어가는지. 엔진이 PDF 둘레에 두는 2% 여백에 기댐
- 문자가 수십만 자인 큰 도면(99MB)이 1분 안에 열리고 화면을 끌 때 한 장에 그리는 묶음이 수천 개 안쪽인지, 저장한 이미지와 화면에서 문자가 빠지지 않는지
- 글자 묶음: `src/engine/textBatch.ts`가 `AcTrMeshGlyphWorldBatch`의 `enqueue`가 받는 값, `flush`가 묶음(`_buckets`)마다 차례로 하나씩 만드는 것(`_liveMeshes`), `_placementCount`, `_originalMaterials`, `syncCompareMaterials`와 `AcTrRenderer`의 `render`에 기댐. 글자마다의 자리(`_slotsByObjectId`, `_worldPickBoxByObjectId`)를 비우므로, 이 값을 읽는 곳(`removeBySourceId`, `removeByObjectId`, `setVisibleByObjectId`, `queryObjectIdsIntersectingBox`)이 이 앱에서 불리지 않는지
- 여는 동안 그리지 않아도 `initialSceneReady`가 오는지. `src/engine/view.ts`가 `AcTrRenderer`의 `render`를 건너뛰고, 엔진은 그린 횟수(`sceneRenderCount`)가 느는지를 보고 알림
- 큰 도면을 보다가 목록에 다녀왔을 때 빈 화면 없이 바로 보이는지, 이어서 다른 큰 도면을 열 때 앞 도면의 메모리가 비워지는지. `src/engine/view.ts`가 `AcTrRenderer`의 `clear`, `clearDepth`와 `AcTrView2d`의 `onWindowResize`에, `src/engine/drawing.ts`가 three의 `renderLists`와 `AcDbDatabase`의 `clear`에 기댐
- 큰 도면을 연 뒤의 JS 힙이 늘지 않았는지(99MB에서 0.17GB). `src/engine/memory.ts`가 `AcTrScene`의 `addEmptyLayout`, `AcTrLayout`의 `rememberEntityBox3d`와 `_spatialIndex`, `AcTrView2d`의 `hasEntity`와 `_claimedConvertObjectIds`에 기댐
- 엔진이 xdata를 읽는 앱 이름, 3D 상자를 읽는 곳(`forEachVisibleEntityBox3d`, `getEntityBox3d`), 배치의 색인에서 부르는 함수(`_spatialIndex`)가 늘지 않았는지. 앱이 빼거나 바꾼 값
- 끝점, 중간점, 교차점 스냅이 엔진을 올리기 전과 같은 자리에 붙는지. 색인이 누른 자리에서 가까운 것만 돌려주므로(`src/engine/pickBox.ts`), 엔진이 가장 가까운 점 말고 다른 것까지 쓰게 되면 어긋남
- 치수가 많은 DWG에서 레이어 목록의 객체 수가 엔진을 올리기 전과 같은지
- 2000 형식(AC1015)의 DWG를 열었을 때 화면, 문자 검색, PDF가 엔진을 올리기 전과 같은지, 여러 도면을 이어 열어도 로딩에서 멈추지 않는지
  - `src/engine/dwg/`: 파서가 만드는 값의 이름과 모양
  - `dwgConverter.ts`: 변환기의 `processEntitiesInBlock`이 안에서 기다리지 않고 바로 객체를 넣는 것
  - `drawLayouts.ts`: `AcTrView2d`의 `_convertEpoch`, `drainConvertQueue`, `waitUntilDeferredGeometryIdle`, `_numOfEntitiesToProcess`, `decreaseNumOfEntitiesToProcess`, `convertMissingEntitiesOnLayer`, `_entityDisplay`, `AcDbRegenerator`의 `processBlocks`와 `processEntities`
  - `lazyEntities.ts`: 엔진이 블록을 훑고(`newIterator`) 이름과 핸들로 찾는 방법, `AcApDocManager`가 `isOpenSceneCurrent`를 부르고 바로 객체를 세는 것, `AcDbLeader`의 `resolveAssociatedMText`, `AcDbHatchAssociationIndex`의 `rebuildIndex`

### 함께 쓰는 부품

아래 조합으로 빌드와 실행이 됨. 새로 설치할 때의 기준.

| 부품 | 버전 | 라이선스 |
|---|---|---|
| React | 19.3.1 | MIT |
| React Router | 8.5.5 | MIT |
| Vite | 8.4.4 | MIT |
| TypeScript | 7.1.2 | Apache-2.0 |
| Tailwind CSS, `@tailwindcss/vite` | 4.3.5 | MIT |
| `@vitejs/plugin-react` | 6.3.1 | MIT |
| `vite-plugin-pwa` | 2.0.0 | MIT |
| oxlint | 1.93.0 | MIT |
| Prettier | 3.10.1 | MIT |
| `prettier-plugin-tailwindcss` | 0.8.1 | MIT |
| `shadcn`(명령 도구이자 함께 쓰는 CSS) | 4.24.1 | MIT |
| `@base-ui/react` | 1.9.0 | MIT |
| `cn` | 0.5.2 | MIT |
| `class-variance-authority` | 0.7.1 | Apache-2.0 |
| `tw-animate-css` | 1.5.0 | MIT |
| `@phosphor-icons/react` | 2.1.10 | MIT |
| `@tanstack/react-query` | 5.108.9 | MIT |
| `idb` | 8.0.4 | ISC |
| `fflate` | 0.8.4 | MIT |
| `pdf-lib` | 1.17.1 | MIT |
| `pdfjs-dist` | 6.5.438 | Apache-2.0 |
| Pretendard | 1.3.9 | OFL-1.1 |
| Vitest | 5.1.2 | MIT |
| `@testing-library/react` | 16.3.3 | MIT |
| `@testing-library/dom` | 10.4.2 | MIT |
| `@testing-library/jest-dom` | 8.0.0 | MIT |
| jsdom | 31.3.0 | MIT |
| `fake-indexeddb` | 6.2.9 | Apache-2.0 |
| `@playwright/test` | 1.66.1 | Apache-2.0 |
| `@types/react`, `@types/react-dom`, `@types/node` | 19.3.4, 19.3.0, 26.6.12 | MIT |

- Node 26(`.nvmrc`), pnpm 11(`package.json`의 `packageManager`)
- 정확히 고정하는 것은 엔진 부품뿐. 그 밖의 부품은 잠금 파일로 맞춤
- TypeScript 7은 `baseUrl` 옵션이 없음. `@/` 별칭은 `paths`만 적음
- Playwright는 브라우저를 따로 받지 않고 컴퓨터에 설치된 크롬으로 돌림
- `@bubblewrap/cli`는 1.28.1(Apache-2.0). `package.json`에 넣지 않고 `scripts/buildAndroidApp.ts`가 `npx`로 부름. 올리면 스크립트가 고치는 자리와 받은 파일이 열리는지 다시 확인
- 서비스 워커를 켜는 코드가 찾는 `workbox-window`는 `vite-plugin-pwa`와 함께 설치되는 것. `package.json`에 넣지 않고 `pnpm-workspace.yaml`의 `publicHoistPattern`으로 맨 위에서 보이게 함
- 새 부품을 넣을 때는 라이선스가 GPL-3.0과 함께 쓸 수 있는지 확인하고 위 표에 더함. 앱에 들어가는 부품이면 설정의 라이선스 목록(`constants/licenses.ts`)에도 더함

## 용량 기준

- 첫 화면은 엔진 없이 뜸. 엔진은 도면을 열 때 따로 불러옴
- PDF 부품, `pdf-lib`, PDF.js, ZIP과 백업 코드는 쓸 때만 불러옴
- 참고 값(같은 조합의 시험 빌드에서 잰 압축 크기): 첫 화면 스크립트 약 80KB, 겹쳐 뜨는 부품 여섯 종류를 더하면 약 166KB, 엔진 약 1.4MB. 실제 값은 작업 `setup`에서 다시 재서 `docs/plan/check-results.md`에 적음

## PDF.js

PDF 열어 보기를 켠 빌드에만 들어감. 끈 빌드에는 PDF.js의 파일이 하나도 없음. 켜는 방법은 `docs/spec/deploy.md`.

- `pdfjs-dist/legacy/build/`의 것을 씀. 기본 빌드는 iOS 17~18의 사파리에 없는 기능을 써서 열리지 않음
- 함께 싣는 자료는 PDF.js의 기본 주소가 아니라 앱 안에서 꺼내 줌(`src/pdf/resources.ts`)

| 자료 | 쓰이는 곳 | 라이선스 |
|---|---|---|
| `cmaps/*.bcmap` | 한글, 중국어, 일본어 PDF의 글자 번호를 글자로 바꾸는 표 | BSD(Adobe) |
| `standard_fonts/`의 `FoxitSymbol.pfb`, `FoxitDingbats.pfb` | 폰트가 들어 있지 않은 PDF의 기호 | BSD(Foxit) |
| `wasm/`의 `jbig2.wasm`, `openjpeg.wasm` | 스캔한 PDF의 그림(JBIG2, JPEG 2000) | BSD, Apache-2.0 |

- 싣지 않는 것: `standard_fonts/`의 Liberation 폰트. GPL v2에 조건을 붙인 라이선스라 GPL-3.0인 앱에 함께 싣지 않음. 폰트가 들어 있지 않은 PDF의 한글, Helvetica, Times는 기기에 있는 폰트로 그림
- `pdfjs-dist`가 Node용으로 함께 설치하려는 `@napi-rs/canvas`는 설치하지 않음(`pnpm-workspace.yaml`의 `ignoredOptionalDependencies`)
- 버전을 올릴 때 확인하는 것: 폰트가 들어 있지 않은 한글 PDF, 기호, 스캔한 PDF, 비밀번호가 걸린 PDF, 두 휴대폰에서 열기, 바깥 요청 0건. PDF.js가 새로 찾는 자료가 있으면 콘솔에 "앱에 없는 PDF 자료"가 나옴

## shadcn 설정

- 넣는 때: 초기화는 작업 `setup`, 시트와 토스트는 작업 `spike-page`, 나머지 부품과 모양 맞추기는 작업 `shell`
- 초기화: `pnpm dlx shadcn@4.24.1 init --base base --preset nova --yes --no-monorepo`. 프리셋 이름은 `nova`이고 스타일이 `base-nova`로 잡힘
- 초기화 전에 `@import "tailwindcss"`가 든 CSS 파일을 하나만 둠. 둘이면 다른 파일에 색 변수가 써짐
- `@/` 별칭은 맨 위 `tsconfig.json`에도 적음. 없으면 shadcn 명령이 파일을 `src/`가 아니라 맨 위의 `@` 폴더에 만듦
- `components.json`의 `iconLibrary`를 `phosphor`로 바꾼 뒤 부품을 추가. 생성 파일의 아이콘이 Phosphor로 나옴
- 추가하는 부품: `dialog`, `alert-dialog`, `drawer`, `popover`, `dropdown-menu`, `toast`(버튼은 함께 들어옴). 시트(`drawer`)는 Base UI의 것
- 초기화가 넣는 `lucide-react`, Geist 폰트, `src/lib/utils.ts`는 지우고, `components.json`의 `lib`와 `utils` 별칭은 `src/utils/` 쪽으로 바꿈. 생성 파일은 `cn`을 패키지에서 직접 import
- CSS의 `@custom-variant dark (&:is(.dark *));` 줄은 남김. 지우면 생성 파일의 `dark:` 클래스가 기기 설정에 따라 켜짐. 앱은 어두운 모드를 두지 않음
- 모서리는 shadcn이 넣는 눈금(`--radius-*`)을 빼고 Tailwind 기본 눈금을 씀(8, 12, 16px)
- 크기 값(글자, 버튼, 행, 막대, 모서리)은 `src/index.css`의 `@theme` 한 곳에 휴대폰 값으로 두고, 마우스로 쓰는 넓은 화면(`dense`)에서 PC 값으로 바꿈. 배치는 `lg:`, 크기는 `dense:`로 나눔
- 글자 크기는 Tailwind의 이름(`text-xs`, `text-sm` 등)에 시안의 값을 넣음. `text-title`처럼 이름을 새로 지으면 `cn`이 글자색으로 보고 지움
- 생성 파일의 크기(버튼 높이 등), 포커스 표시, 배치(확인 창의 버튼이 위아래로 쌓임)는 shadcn 기본값이므로 `docs/spec/screens.md`의 디자인 값으로 고침
- `AlertDialogAction`은 창을 저절로 닫지 않음. 누른 뒤 직접 닫음
- 시트를 쓰는 화면은 `body { position: relative }`를 둠(아이폰 사파리의 화면 고정)
- shadcn은 컴포넌트 파일을 저장소에 복사해 두는 방식. 명령 도구의 버전을 올려도 이미 받은 파일은 바뀌지 않음
- 생성 파일의 자리와 린트 예외는 `docs/spec/architecture.md`

## 색 이름

앱은 shadcn의 색 이름을 쓰고 값만 시안의 것으로 둠. 시안 파일의 이름은 바꾸지 않음.

| 시안의 이름 | 앱에서의 이름 | 값 | 쓰는 곳 |
|---|---|---|---|
| 흰색 | background, popover, primary-foreground | #fff | 화면 바탕, 떠 있는 창의 바탕, 주 버튼의 글자 |
| accent | primary | #2563eb | 주 버튼, 선택 표시, 지금 쓰는 도구의 아이콘 |
| fill | muted, secondary, accent | #f3f4f6 | 회색 바탕, 보조 버튼, 메뉴 항목에 올렸을 때 |
| ink | foreground, popover-foreground, secondary-foreground, accent-foreground | #191c20 | 글자 |
| sub | muted-foreground | #5b6470 | 보조 글자 |
| line | border | #e2e5e9 | 선 |
| edge | input | sub 70%에 흰색 30% | 입력 칸의 밑줄, 체크박스의 테두리 |
| error | destructive | #c62828 | 오류 |
| ok, warn, canvas | ok, warn, canvas(앱에서 추가) | #0e7f57, #a16207, #15171a | 성공, 경고, 도면 바탕 |
| 포커스 테두리(ink) | ring | #191c20 | 포커스 표시 |

- 시안의 `accent`(파랑)와 shadcn의 `accent`(올렸을 때의 옅은 바탕)는 뜻이 다름. 시안의 `bg-accent`는 앱에서 `bg-primary`
- `edge`의 값은 `color-mix(in srgb, #5b6470 70%, white)`
- shadcn이 넣는 `card`, `chart`, `sidebar` 색 변수는 쓰지 않으므로 지움
- 포커스 표시의 기본은 `:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }`

## 화면 폰트

- Pretendard 가변 폰트 한 파일(woff2, 약 2.0MB)을 앱에 넣어 직접 올리고 오프라인 캐시에 미리 저장. 밖의 주소(폰트 CDN)에 걸지 않음
- 받는 곳: npm 패키지 `pretendard`. 임시 폴더에 받아 가변 폰트 파일(`PretendardVariable.woff2`)과 라이선스 파일을 `src/assets/fonts/`로 복사하고 `src/index.css`의 `@font-face`로 씀. `package.json`에는 넣지 않음
- 첫 방문에서는 파일을 받는 동안 기기 기본 글꼴로 보였다가 바뀜. 폰트가 없으면 시스템 폰트
- 영문 폰트를 따로 싣지 않음. 영문과 숫자는 Pretendard 안의 것을 씀
- 비교하는 숫자는 `tabular-nums`로 고정폭
- Pretendard에 없는 글자(⌀, ∅, µ, 한자 대부분)는 기기 기본 글꼴로 보임
- 라이선스: OFL 1.1. 전문을 함께 실음(`docs/spec/deploy.md`)

## 도면 폰트

도면은 문자 스타일마다 폰트 이름을 정해 둠. 앱이 싣는 것은 그 폰트가 없을 때 대신 쓰는 폰트 하나(Noto Sans KR).

| 도면이 가리키는 폰트 | 예 | 앱에서 |
|---|---|---|
| 한글 트루타입 | 굴림, HY울릉도, H2GTRM | 싣지 않음. 한글과 영문 모두 도면 폰트로 대체 |
| 캐드 전용 영문(SHX) | romans, simplex, txt, romanc, romand | 싣지 않음. 영문과 숫자가 도면 폰트로 대체 |
| 캐드 전용 한글 큰글꼴(SHX) | ghs, hsw, whtgtxt | 싣지 않음. 한글이 도면 폰트로 대체 |
| 그 밖 | Arial, Times | 싣지 않음. 도면 폰트로 대체 |

- 엔진의 폰트 저장소에 있는 파일(romans.shx, arial.woff 등)은 싣지 않고, 실행 중에 그 주소에서 받지도 않음
- 대체해도 영문, 숫자, 공차 기호(`%%P` → ±), 지름 기호(`%%C` → Ø)가 그려짐
- 엔진이 주는 Noto Sans KR 파일(205KB)은 한글 2,350자만 들어 있어 쓰지 않음. 전체 글리프 판을 직접 만듦
  - 원본: Google Fonts의 Noto Sans KR(저장소 `google/fonts`의 `ofl/notosanskr/NotoSansKR[wght].ttf`, 10.4MB). 가변 폰트라 굵기를 400으로 고정
  - 만드는 방법: fonttools로 원본의 글자를 모두 남긴 채 형식만 바꿈. 글자를 골라 내지 않음
  - 형식: 엔진이 주는 파일과 같게(굵기 하나, 트루타입 윤곽의 WOFF)
  - 결과: `public/cad-data/fonts/noto-sans-kr.woff`. 만드는 스크립트는 `scripts/`에 둠
  - 들어 있어야 하는 글자: 한글 11,172자, 한자, 영문과 숫자, 문장 부호, ° ± Ø × ² ³ µ, 그리스 문자(φ Φ Ω 등), 지름 기호(∅ ⌀), ≤ ≥ ≠, ㎡ ㎜ ㎝ ㎏ ℃, ※, →, ○ □ △, ∠ ⊥ ∥
  - 위 글자가 결과 파일에 실제로 있는지는 만드는 스크립트가 끝에서 글자 목록을 읽어 확인함
  - 위 글자 가운데 없는 것은 ⌀ 하나. 원본에도 없음
  - 예전 DWG가 쓰는 한글 코드(KS X 1001)의 글자 8,225자 가운데 없는 것은 37자: ∼(U+223C), ≒, 분수 ⅓ ⅔ ⅛ ⅜ ⅝ ⅞, 첨자 ₁ ₂ ₃ ₄ ⁿ, ◈, 한자 隙, 호환 한자 寧 둘, 유럽 글자와 발음 기호 20자. 원본에도 없음
- 폰트를 더 넣는 기능과 도면 위의 폰트 대체 알림은 두지 않음. 도면 폰트 하나로 표시하고, 대체된 폰트는 도면 정보에 보여 줌
- 라이선스: OFL 1.1. 전문을 함께 실음
- 엔진에 폰트를 연결하는 방법은 `docs/spec/engine.md`
