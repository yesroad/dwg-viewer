# 구조와 코드 기준

## 폴더 구조

화면은 `pages/`에 영역별 폴더로 두고, 그 폴더에는 그 화면의 조각과 전용 훅만 둠. `components/`에는 여러 페이지가 쓰는 것만 둠. 도면에서 뽑는 로직(내보내기, 도곽 인식)은 여러 페이지가 함께 쓰므로 처음부터 최상위에 둠. 페이지 사이의 이동은 주소(라우트)로만 함.

```
src/
  main.tsx  router.tsx  index.css(색과 크기 값. 이름은 shadcn과 Tailwind의 것, 값은 시안의 것)
  assets/fonts/    화면 폰트 파일과 라이선스
  pages/           주소마다의 화면. 영역별 폴더이고, 폴더의 index.tsx가 그 페이지
    library/       도면 목록과 폴더
      index.tsx(LibraryPage)  address.ts(주소 만들기)
      hooks/{useLibraryPage,useLibraryList(탭, 검색, 보일 행),useLibraryActions(행 메뉴의 동작),useLibraryDialog(창 열고 닫기),useFolderLocation(주소의 폴더 위치),
             useFilePicker(파일 고르기),useFileDrop(끌어다 놓기),useSharedFiles(공유로 받은 파일 열기),useLaunchedFiles(안드로이드 앱으로 받은 파일 열기),useOpenFiles(파일을 읽어 넣기),useRowMenu,useRemoveDrawingAction}.ts
      components/{LibraryList,FileRow,FolderRow,FolderPath,FileMenu,FolderMenu,MoveList,LibraryDialogs(이름, 삭제, 실패 안내 창)}/
    viewer/        뷰어
      index.tsx(ViewerPage)  panels.ts(레이어, 정보, 검색 패널의 이름)  exportOutput.ts(만든 파일의 저장과 공유)
      hooks/{useOpenDrawing(열기, 떠날 때 남겨 두기, 썸네일과 요약 저장),useWork(도면을 다시 그리는 일을 하나씩),useMeasure,useMarkup,useExport(이미지, PDF, 원본 파일의 저장과 공유, 인쇄),
             useTextSearch(검색어와 지금 결과),usePanels(폭에 따라 패널, 서랍, 시트로 열기),useFullView(도면만 보기)}.ts
      components/{SavedDrawing(열기 전의 안내),DrawingViewer(엔진이 든 묶음. 도면을 열 때 받음),ViewerShell(막대의 자리),
                  DrawingStage(도면과 그 위의 버튼. 돌려 보기),FullViewButton(도면만 보기),FullViewTools(도면만 볼 때의 버튼),FitButton(전체 보기),
                  ViewerMessage,OpenProgress,OpenFailureMessage,WorkingPill(전환 중 표시),
                  DrawingToolbar(PC의 도구 막대),ToolbarButton,DrawingTools(휴대폰의 도구 막대),ToolButton,
                  LayoutTabs,StatusBar,MoreMenu,ExportMenu,
                  PanelTabs(늘 보이는 오른쪽 패널),PanelSheet(서랍과 시트),
                  LayerPanel,InfoPanel,SearchPanel(검색 칸과 결과 목록. 도면과 PDF가 함께 씀),DrawingSearch(도면 안의 문자 검색),
                  MeasureMenu,MeasurePill(측정값),MarkupMenu,CommandGuide(측정, 마크업 중의 안내와 완료, 취소),SheetList(도곽별로 내보낼 장),
                  DragPad(끌고 확대하는 것을 받는 투명한 판. 돌려 보기와 PDF),PdfViewer(PDF 열어 보기를 켠 빌드에서 PDF를 열 때 받는 묶음)}/
    settings/      설정과 백업
      index.tsx(SettingsPage)
      components/{SettingsContent(저장된 자료를 읽어 구역을 놓음),StorageSection,BackupRows(백업 내보내기와 가져오기),ImportBackupDialog(가져오기 전의 미리보기),ClearLibraryDialog(전체 삭제 확인),UnitSection,ShortcutSection,
                  AppSection,InstallRow(홈 화면에 추가, 앱 설치),AndroidAppRow(안드로이드 앱 설치),GuideRow(순서를 알리는 행),LicenseRow,LinkRow(새 탭으로 여는 행),SectionTitle}/
    not-found/     없는 주소의 안내
  components/      여러 페이지가 쓰는 것만
    ui/            shadcn으로 추가한 겹침 부품과 버튼. 모양만 시안에 맞게 고침
                   alert-dialog.tsx  dialog.tsx  drawer.tsx  dropdown-menu.tsx  popover.tsx  toast.tsx  button.tsx
    common/        여러 페이지가 쓰는 화면 조각: AppLayout/(왼쪽 목록과 본문의 틀. 목록 자리에 넣을 화면은 router.tsx가 넘김) Sheet/(휴대폰은 아래 시트, PC는 누른 자리 메뉴나 옆 서랍)
                   ConfirmDialog/ ListRow/ IconBox/(행 앞의 아이콘) RowCaret/(눌러 들어가는 행의 화살표) Kbd/(글쇠 이름)
                   Tabs/(밑줄 탭) Segments/(회색 띠 전환) TextField/(밑줄 입력 칸) SearchField/(회색 바탕 검색 칸) Checkbox/
                   StateMessage/(빈 화면과 오류 문구) StorageBoundary/(저장된 자료를 읽는 동안과 읽지 못했을 때)
                   Help/(도움말 창) HelpButton/(위 막대의 ?) TermTip/(낱말 설명 ⓘ)
  engine/          엔진 초기화, 조작 함수, 상태 구독, 도면 자료 읽기(레이어, 문자, 블록, 선). React를 import하지 않음
    setup.ts(초기화)  drawing.ts(열기, 남겨 두기, 닫기)  transparency.ts(투명도를 바로 읽기)  clippedBlocks.ts(잘라 보기를 한 블록)  curvedLeaders.ts(점이 적은 곡선 지시선)  textLayers.ts(블록 안 문자의 레이어)  textBatch.ts(글자 묶음 올리기와 거르기)  glyphGroups.ts(같은 글자끼리 묶기)  memory.ts(쓰이지 않는 값을 만들지 않기)  collectGarbage.ts(사파리가 버린 메모리를 먼저 치우게 하기)  pickIndex.ts(누른 자리로 객체 찾기)  pickBox.ts(그때 쓰는 상자 계산)  rowIndex.ts(이름으로 줄 찾기)  numberRows.ts(숫자를 한 줄씩 적는 표)  openError.ts(열기 실패의 이유)  summary.ts(목록에 남길 요약)  info.ts(도면 정보)  engine.css(엔진 화면 숨기기)
    dwgConverter.ts(DWG를 도면 자료로 바꾸기)  correctEntity.ts(파서가 적은 값 고치기)  lazyEntities.ts(원본에서 객체를 그때그때 만들기)  drawLayouts.ts(배치의 객체를 조금씩 그리기)
    dwg/(2000 형식의 DWG를 직접 읽기. 뷰어에 기대지 않음): splitDrawing.ts(파일을 둘로 나누기)  fileLayout.ts(파일의 구역 읽기와 쓰기)  objectMap.ts(객체의 위치표)  objectHeader.ts(객체마다 앞에 붙는 값)  blockChain.ts(블록 안의 순서)  entityDecoder.ts(객체 하나 읽기)  entityFields.ts  curveFields.ts  annotationFields.ts  oleFields.ts(종류마다 다른 값)  packEntities.ts(직접 읽을 객체 모으기)  packedEntities.ts(모은 객체 꺼내기, 문자 찾기)  bitReader.ts(비트 단위로 읽기)  lowerBound.ts(차례로 놓인 값에서 찾기)  model.ts(파서가 읽은 자료의 타입)
    view.ts(다시 그리기, 전체 보기)  layout.ts(배치)  layer.ts(레이어 목록, 켜기와 끄기)  textSearch.ts(문자 찾기와 이동)  searchedDatabase.ts(찾는 문자가 든 객체만 고르기)  background.ts(배경)  input.ts(끌기, 확대, 글쇠)  measure.ts(측정 명령과 잰 값)  measureRecord.ts(측정 기록 읽기, 연속 거리 그리기)  dimensionSnap.ts(치수선 끝에 붙기)  capture.ts(이미지)  canvas.ts(캔버스 만들기, 비우기, PNG로 바꾸기)  pdfExport.ts(PDF)  pdfRenderer.ts(저장할 때 불러오는 PDF 부품)  sheets.ts(도곽 찾기, 장별 이미지와 PDF)  marks.ts(내보내는 그림에 마크업과 측정 덧그리기)  measureMarks.ts(그 그림의 측정선과 잰 값)  painter.ts(선과 화살촉)  badge.ts(글 상자)  markBounds.ts(마크업과 측정의 범위)
    markup.ts(마크업 명령, 표시, 다시 그릴 때 맡아 두기)  annotation.ts(저장할 마크업과 측정을 읽고 되돌려 놓기)
    status.ts(화면이 구독하는 값)  store.ts(구독할 수 있는 값 하나를 만드는 함수)  canFetch.ts(앱의 파일을 지금 받을 수 있는지)
  pdf/             PDF 열어 보기에서 PDF.js에 기대는 코드. React를 import하지 않음. 설정값을 켠 빌드에만 들어감
    document.ts(열기와 비밀번호)  pages.ts(쪽 넘기기, 모든 쪽의 글자 읽기)  stage.ts(쪽 하나를 놓고 옮기고 확대하는 자리)  layer.ts(쪽을 그린 그림 한 장)  text.ts(한 쪽의 글자를 줄로 읽기)  thumbnail.ts  resources.ts(PDF.js가 찾는 자료를 앱 안에서 꺼내기)
  services/        화면 밖과 주고받는 일
    storage/         db.ts(IndexedDB 연결과 구조 버전)  drawing.ts  folder.ts  annotation.ts  setting.ts  library.ts(전체 삭제)  backup.ts(모든 기록 읽기, 합쳐 넣기)
    export/          zip.ts(여러 파일을 ZIP 하나로. Blob을 돌려줌)  sheetPdf.ts(한 번에 그린 PDF를 도곽마다 한 쪽으로)
    backup/          exportBackup.ts  importBackup.ts(검사, 미리보기, 넣기)  zipEntries.ts(ZIP의 목차로 파일마다의 자리 찾기)  backupError.ts. 쓸 때만 불러옴
    files.ts  share.ts  sharedFiles.ts(공유로 받은 파일 꺼내기)  launchedFiles.ts(안드로이드 앱으로 받은 파일 꺼내기, 이름 찾기)  keptDrawing.ts(뷰어를 떠나도 남겨 둔 도면 넘겨받기, 닫기)  print.ts  storageError.ts  storageSpace.ts(저장 유지 요청, 더 저장할 수 있는 크기)
    appUpdate.ts(서비스 워커 켜기, 새 버전 알림)  appInstall.ts(홈 화면에 추가, 설치한 앱인지)  device.ts(아이폰, 안드로이드, PC 구분)
  queries/         저장된 자료의 읽기와 쓰기. {drawing,folder,setting,annotation}/{queries,mutations}.ts  library/mutations.ts(전체 삭제)  backup/mutations.ts  storageSpace/queries.ts  queryClient.ts
  hooks/           두 곳 이상에서 쓰는 훅: useEngineState.ts  useMediaQuery.ts  useHotkey.ts  useGoBack.ts(뒤로 버튼)
  utils/           React 없는 순수 함수. 테스트는 바로 옆에
    searchText.ts(공백과 서식 코드를 지우고 맞춰 보기)  textView.ts(찾은 문자를 보여 줄 범위)  touchDrag.ts(손가락과 휠로 옮기고 확대한 만큼)  pageView.ts(PDF 쪽의 자리와 배율)  textLines.ts(PDF의 글자 조각을 줄로 묶기)  sheetFrame.ts  sheetPages.ts(도곽마다의 PDF 쪽 크기와 자리)  region.ts(여백 더하기, 겹치는 범위)  fileName.ts(경로에서 이름만, 저장할 이름)  measure.ts(거리와 면적)  unit.ts(단위 환산)
    folderTree.ts(경로, 안의 개수, 옮길 수 있는 위치, 이름 검사)  contentHash.ts(도면의 ID가 되는 내용 해시)
    drawingFile.ts(확장자와 머리글로 도면 판별)  searchName.ts(이름 검색)  format.ts(크기와 날짜 표시)  addResult.ts(여러 파일을 넣은 결과 문구)  dwgFormat.ts(형식 이름과 설명)  replacedFonts.ts(대체된 폰트 고르기)  helpItems.ts(지금 쓰는 기기에 해당하는 도움말만 고르기)  inOrder.ts(하나씩 차례로 돌리기)  runInSlices.ts(긴 계산을 나눠 하며 화면에 차례 넘기기)
    backupFormat.ts(백업 형식 검사, 가져올 때 합치는 계획 세우기)  backupText.ts(미리보기 문구)
  constants/       routes.ts  fileFormat.ts(여는 파일의 형식. PDF 열어 보기를 켰는지)  media.ts(배치가 바뀌는 폭, 손가락으로 쓰는 화면)  shortcut.ts(Ctrl 자리에 적을 글쇠 이름)  background.ts(배경 이름)  measure.ts(측정 안내 문구)  markup.ts(마크업 이름과 안내 문구)  unit.ts  storage.ts  query.ts  limits.ts  fileOutput.ts(저장과 공유의 알림 문구)  help.ts(도움말 주제와 낱말 설명 문구)  dwgFormat.ts(형식과 AutoCAD 연도 표)  objectLabel.ts(객체 종류의 이름)  app.ts(소스 코드 주소, 안드로이드 앱의 패키지 이름)  licenses.ts(앱에 든 부품의 라이선스)  backup.ts(백업의 오류 문구)
  types/           drawing.ts  folder.ts  setting.ts  storage.ts  engine.ts  pdf.ts  measure.ts  markup.ts  annotation.ts  command.ts(점을 받는 동안의 안내)  export.ts(내보낼 때의 선택)  backup.ts(백업 파일의 모양과 미리보기)  help.ts  device.ts  env.d.ts(빌드할 때 넣는 값의 타입)
  providers/       queryProvider.tsx
  test/            setup.ts  screenWidth.ts(테스트에서 화면 폭 바꾸기)  storage.ts(메모리에서 도는 저장소와 시험 자료)  dwg.ts(테스트에서 2000 형식의 작은 DWG 만들기)  fixtures/(직접 만든 작은 DXF)
public/
  cad-data/fonts/  도면 폰트(noto-sans-kr.woff)와 fonts.json
  workers/         엔진의 워커 둘과 wasm. 스크립트로 복사
  favicon.svg  apple-touch-icon.png  icon-*.png    앱 아이콘
  shareTarget.js   공유로 받은 파일을 앱이 열릴 때까지 맡아 두는 서비스 워커 코드
  .well-known/assetlinks.json  안드로이드 앱의 패키지 이름과 서명 키의 지문
android/           안드로이드 앱(APK)에만 있는 것: twa-manifest.json(Bubblewrap 설정)  OpenFileActivity.java, OpenFileActivity.xml(파일을 받는 액티비티와 인텐트 필터)
e2e/               Playwright 화면 흐름 테스트. 설정은 맨 위의 playwright.config.ts
scripts/           한 번씩 돌리는 스크립트: 도면 폰트 만들기, 워커와 wasm 복사, 안드로이드 앱 만들기
vercel.json        배포 설정: 검색 차단 헤더, 화면 주소 규칙
components.json    shadcn 설정(프로젝트 맨 위). 기반 부품 Base UI, 아이콘 Phosphor, ui 경로
pnpm-workspace.yaml  함께 설치되는 엔진 부품의 버전 고정
samples/           시험 도면을 두는 자리. 저장소에 올리지 않음(무시 목록)
```

위 트리는 파일을 둘 자리와 이름. 파일은 그 기능을 만드는 작업에서 만들고, 빈 파일을 미리 만들지 않음.

## 주소

| 주소 | 화면 |
|---|---|
| `/` | 도면 목록. 폴더 위치는 `?folder=<폴더 ID>` |
| `/viewer/<도면 ID>` | 뷰어. 도면 ID는 파일 내용의 해시. 폴더 위치(`?folder=`)를 그대로 가지고 있어 돌아오면 같은 폴더가 보임 |
| `/settings` | 설정. 폴더 위치(`?folder=`)는 뷰어와 같음 |
| `/share` | 화면 없음. 다른 앱이 공유로 보낸 파일이 들어오는 주소이고, 서비스 워커가 받아 도면 목록(`/?shared`)을 엶. `shared`는 파일을 꺼내면서 바로 지움 |
| `/?opened` | 도면 목록. 안드로이드 앱이 받은 파일을 열 때의 주소. 크롬은 주소가 그대로인 화면에만 파일을 전달하므로 `opened`는 받은 뒤에 지움 |
| 그 밖 | 페이지를 찾을 수 없다는 안내와 도면 목록으로 가는 버튼 |

- 주소 문자열은 `constants/routes.ts`에만 적음. 서비스 워커에 들어가는 `public/shareTarget.js`는 import를 쓸 수 없어 같은 값을 다시 적음. 안드로이드 앱에 넣는 주소는 `scripts/buildAndroidApp.ts`에 적음

## 규칙

| 구분 | 규칙 |
|---|---|
| 의존 방향 | pages → components, hooks, queries → services, engine, pdf → utils, types. 거꾸로 참조하지 않음. `pdf/`는 `engine/`의 공용 함수를 가져다 쓰고, `engine/`은 `pdf/`를 모름 |
| 페이지 경계 | `pages/` 아래의 영역 폴더끼리 서로 import하지 않음. `components/common/`은 `pages/`를 import하지 않음. `components/ui/`는 `pages/`와 `common/`을 import하지 않음. 린트의 금지 경로 규칙으로 강제. `../viewer`처럼 한 단계 상대 경로로 쓴 것은 린트가 잡지 못함 |
| `ui/` 폴더 | shadcn 명령으로 추가한 파일만 둠. 클래스(모양)만 시안에 맞게 고치고 동작은 고치지 않음. 페이지는 `ui/`를 직접 쓰거나 `common/`의 조합을 씀 |
| 두는 곳 | 화면 조각과 그 화면 전용 훅은 그 페이지 폴더에. 페이지를 지울 때 폴더 하나만 지우면 되게. 여러 페이지가 쓰는 화면 조각은 `components/common/`에, 로직은 최상위에 |
| 공통화 | 화면 조각은 미리 공통으로 묶지 않음. 화면마다 달라질 여지가 있으면 중복을 둠. 다른 페이지에서도 필요해지면 그때 `common/`이나 최상위로 올림 |
| 컴포넌트 | 폴더 단위. `index.tsx`는 그리기, `use이름.ts`는 상태와 로직, `components/`는 전용 하위 조각. 훅이 하나면 `index.tsx` 옆에 두고, 둘 이상이면 `hooks/`에 모음. 파일 하나에 컴포넌트 하나. 페이지는 `pages/<영역>/index.tsx`가 `<이름>Page`를 내보냄 |
| 내보내기 방식 | named export만. 모아서 다시 내보내는 `index.ts`를 두지 않음. props 타입은 `type Props` |
| 경로 | `@/` 별칭. 상위 폴더로 두 단계 이상 올라가는 상대 경로를 쓰지 않음 |
| 이름 | 페이지 폴더는 소문자(`library`, `not-found`), 컴포넌트 폴더는 PascalCase, 그 외 파일은 camelCase. 상수는 UPPER_SNAKE와 `as const`. `ui/`만 shadcn이 만든 이름 그대로(`alert-dialog.tsx`) |
| 순수 함수 | `utils/`에 두고 React를 import하지 않음. 테스트를 바로 옆에 두고 이름은 한국어 문장 |
| 훅 | 책임 하나씩. 레이어, 배치, 측정 상태를 훅 하나에 합치지 않음 |
| 숫자 기준값 | 큰 도면 경고 크기, 캡처 해상도, 토스트 시간 등은 `constants/limits.ts`에 이름을 붙여 둠 |
| 함수 이름과 반환 | 엔진 함수를 감싼 함수는 엔진과 다른 이름. 같은 종류는 반환 형태 통일(내보내기 함수는 모두 Blob) |
| 숨은 동작 | 저장, 토스트 같은 부수 동작을 계산 함수 안에 숨기지 않고 부르는 쪽에 드러냄 |
| 상태 | 전역 스토어를 두지 않음. 저장된 자료는 쿼리 캐시, 엔진 상태는 구독 훅, 화면 상태는 주소와 컴포넌트 |
| 확인 창 | `alert`, `confirm`을 쓰지 않음. 확인 창과 다이얼로그는 `ui/`의 부품으로 그림. 확인 창의 실행 버튼은 창을 저절로 닫지 않으므로 작업이 끝난 뒤 닫음 |
| 엔진 | 엔진 내부 구조에 기대는 코드는 `engine/`, PDF.js에 기대는 코드는 `pdf/` 한 곳에만 둠 |

## 조회와 변경

기기에 저장된 자료는 화면 → `queries/`의 훅 → `services/storage/`의 함수 순서로만 읽고 씀. 화면이 `services/storage/`를 직접 부르지 않음.

내보내기, 공유, 인쇄, 파일 열기처럼 저장된 자료가 아닌 동작(`services/export/`, `share.ts`, `print.ts`, `files.ts`)은 화면의 훅(`use이름.ts`)에서 바로 부름.

| 자리 | 내용 |
|---|---|
| `services/storage/db.ts` | IndexedDB 연결 하나. 구조 버전과 올림 처리. 저장소는 `withDb`로만 씀 |
| `services/storage/<대상>.ts` | 대상마다 객체 하나로 묶은 비동기 함수. 이름은 `drawingService`, `folderService`, `settingService`. 함수는 `getList`, `getDetail`, `create`, `update`, `remove`. 여러 대상을 한꺼번에 지우는 것은 `libraryService.clear` |
| `services/storageError.ts` | 저장소 오류를 한 가지 타입(`StorageError`)으로 바꿔 던짐. 이유는 공간 부족(`full`), 다른 창에서 먼저 바뀜(`outdated`), 같은 위치에 같은 이름(`invalidName`), 그 밖에 저장소를 쓸 수 없음(`unavailable`) |
| `queries/<대상>/queries.ts` | 키 상수(`as const`), `queryOptions`를 돌려주는 `<대상>Queries`, 그것을 쓰는 `useGet…` 훅 |
| `queries/<대상>/mutations.ts` | 변경 훅(`useCreateFolder`, `useUpdateDrawing`). 끝나면(실패해도) 관련 키를 무효화하고, 성공하면 바뀐 한 건은 캐시에 바로 넣음 |
| `queries/queryClient.ts` | `createQueryClient()`. 기본 옵션 값은 `constants/query.ts`의 `QUERY_CONFIG`. 인터넷이 없어도 읽고 쓰도록 `networkMode`는 `always` |
| `providers/queryProvider.tsx` | `QueryProvider`. 테스트에서는 클라이언트를 넘겨 받음 |

```ts
// services/storage/folder.ts
export const folderService = {
  getList: (): Promise<Folder[]> => withDb((db) => db.getAll('folders')),

  create: (input: FolderInput): Promise<Folder> =>
    withDb(async (db) => {
      // ...
    }),
}

// queries/folder/queries.ts
export const FOLDER_QUERY_KEY = {
  LIST: 'getFolderList',
} as const

export const folderQueries = {
  getList: () =>
    queryOptions({
      queryKey: [FOLDER_QUERY_KEY.LIST],
      queryFn: folderService.getList,
    }),
}

export function useGetFolderList() {
  return useSuspenseQuery(folderQueries.getList())
}

// queries/folder/mutations.ts
export function useCreateFolder() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: folderService.create,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [FOLDER_QUERY_KEY.LIST] })
    },
  })
}
```

## 컴포넌트 파일을 나누는 기준

줄 수가 아니라 역할로 나눔. 아래 신호가 보이면 나눔.

| 신호 | 나누는 방법 |
|---|---|
| `index.tsx`에 상태, 효과, 쿼리가 생김 | `use이름.ts`로 옮김. `index.tsx`는 그리기만. 그리는 데만 쓰는 `useMediaQuery`와 `useId`, 엔진의 값 하나를 읽는 `useEngineState`, 로직 없는 ref와 경로를 읽는 훅은 남겨 둠 |
| 한 폴더에 훅이 둘 이상이 됨 | `hooks/`를 만들어 모두 옮김 |
| 한 파일에 컴포넌트가 둘 이상이 됨 | 그 파일의 이름이 아닌 것을 `components/이름/`으로 옮김 |
| 화면에서 이름을 붙일 수 있는 덩어리(행, 표, 메뉴, 패널)이고 자기 props만으로 설명됨 | `components/이름/`으로 뺌 |
| 조건에 따라 통째로 바뀌는 부분(도면 표시와 빈 상태와 오류, 휴대폰과 PC가 다른 배치) | 경우마다 컴포넌트를 따로 둠 |
| 훅 하나가 서로 다른 이유로 바뀌는 상태를 둘 이상 가짐 | 책임별로 훅을 나눔 |
| React 없이 되는 계산, 판정, 변환 | `utils/`로 옮기고 테스트를 붙임 |
| 다른 페이지에서도 필요해짐 | 그때 `common/`이나 최상위로 올림. 미리 올리지 않음 |

나누지 않는 경우
- 한 곳에서만 쓰는 20줄 안팎의 조각을 파일로 빼서 props만 늘어나는 경우
- 줄 수를 맞추려고 뜻 없는 단위로 자르는 경우

줄 수는 나누는 이유가 아니라 다시 보라는 신호로만 씀. 린트의 파일 길이 규칙을 오류가 아닌 경고로 켬.

| 파일 | 기준(빈 줄과 주석 제외) | 넘으면 |
|---|---|---|
| 컴포넌트(`.tsx`) | 150줄 | 위 표로 다시 봄 |
| 훅(`use이름.ts`) | 100줄 | 위 표로 다시 봄 |
| 그 외 `.ts` | 200줄 | 위 표로 다시 봄 |

문구나 표만 담은 자료 파일(`constants/help.ts` 등)과 테스트, shadcn이 만든 `components/ui/`는 제외.

## 코드 규칙

- 방어 로직: 타입으로 보장된 null 체크, 일어나지 않는 경우의 try-catch, 빈 catch를 쓰지 않음
- 오류 우회: `any`, `@ts-ignore`, `oxlint-disable`을 쓰지 않음. 못 고치면 멈추고 알림
- 훅 안 순서: 훅 호출 → 상태(`useState`) → 계산 값 → 처리 함수 → `useEffect` → return. 훅, 상태, 계산 값 묶음 사이는 빈 줄
- 구조분해: 훅이 돌려준 값과 props는 받는 자리에서 풂(`const { mutate, isPending } = useRemoveFolder()`). 변경 훅이 둘 이상이면 하는 일로 이름을 붙임(`const { mutate: updateDrawing } = useUpdateDrawing()`). 통째로 넘기는 묶음은 그대로 받고, 필요한 값만 다음 줄에서 풂(`const { folderId } = location`). 값 하나를 돌려주는 훅, ref, `queryClient`는 그대로 둠
- `useEffect`: 바깥 시스템과 맞추는 일(타이머, 브라우저 API, 엔진, 쿼리 캐시)에만. 렌더 중 계산할 값과 사용자 동작으로 생기는 일은 효과로 처리하지 않음
- 주석: 코드만 봐서는 모르는 이유만 적고 명사로 끊음. 출처와 이력은 커밋 메시지에

## 테스트

| 구분 | 방법 | 언제 |
|---|---|---|
| 순수 함수 | 단위 테스트(Vitest). 문자 정규화, 거리와 면적, 단위 환산, 도곽 인식, 파일 이름, 폴더 트리(경로, 안의 개수, 옮길 수 있는 위치), 백업 형식과 합치는 계획, 2000 형식의 DWG 읽기 | 작업마다 |
| 화면 조각 | Testing Library. 직접 만든 부품의 키보드 동작과 화면 폭별 모양, 화면 흐름으로 만들기 어려운 상태 | 그 조각을 만들 때 |
| 화면 흐름 | Playwright로 도면을 여는 자동 테스트. 열기 → 폴더로 이동 → 레이어 → 측정 → 저장. PDF 열어 보기를 끈 상태에서 전체, 켠 상태에서 달라지는 화면만 | 화면 동작을 바꿀 때, 단계 끝 |
| 화면 폭 | 360, 390, 가로 모드, 768, 1024, 1280, 1440, 1920px에서 넘침과 오류 확인 | 화면 작업마다 |
| 엔진 회귀 | `docs/spec/stack.md`의 버전 절에 적힌 확인 항목 | 엔진 버전을 올릴 때 |
| 에뮬레이터 | 안드로이드 에뮬레이터의 크롬과 아이폰 시뮬레이터의 사파리에서 그 단계의 기능을 써 봄 | 단계 끝 |

- 자동 테스트가 쓰는 도면은 직접 만든 작은 DXF(`src/test/fixtures/`). 저장소에 넣는 도면은 이것뿐. DWG를 읽는 함수의 테스트는 `src/test/dwg.ts`가 그때그때 만든 파일을 씀
- 실제 도면으로 하는 확인은 `samples/`의 도면으로 함. `samples/`가 비어 있으면 사용자에게 도면을 요청하고, 받지 못하면 그 확인을 건너뛰고 사용자에게 알림
- 화면 흐름 테스트는 `e2e/`에 두고 설정은 `playwright.config.ts`. `pdfView*.spec.ts`는 PDF 열어 보기를 켠 상태에서만, `library.spec.ts`와 `flow.spec.ts`는 두 상태 모두, `pdfViewOff.spec.ts`와 나머지는 끈 상태에서만 돎. 켜고 끄는 데 따라 달라지는 화면의 테스트를 더하면 켠 상태의 목록에도 넣음. 시험용 PDF는 `e2e/pdfFile.ts`가 그때그때 만듦
- 에뮬레이터로 볼 때는 `pnpm build` 뒤 `pnpm preview`로 띄운 `http://localhost:4173`을 엶. 안드로이드는 `adb reverse tcp:4173 tcp:4173`을 먼저 실행함
- 안드로이드 에뮬레이터는 `-gpu swiftshader`로 켬. 다른 방식에서는 도면이 비거나 에뮬레이터가 꺼짐. 그래픽이 느리므로 시간은 재지 않음
- 같은 규칙을 두 번 확인하지 않음. 규칙의 경계값은 순수 함수 테스트에서 확인
- UI 라이브러리가 맡은 동작(열기와 닫기, 포커스 복귀)이나 고정된 문구만 보는 테스트는 만들지 않음

## 린트

oxlint와 Prettier. 아래 설정은 oxlint 1.93.0, Prettier 3.10.1, `prettier-plugin-tailwindcss` 0.8.1에서 동작함.

| 묶음 | 내용 |
|---|---|
| 기본 검사(correctness) = 오류 | 확실히 틀린 코드. 안 쓰는 변수, key 없는 목록, alt 없는 이미지 등 |
| 의심(suspicious), 성능(perf) = 경고 | 틀렸을 가능성이 큰 코드, 느려지는 코드 |
| 플러그인 | typescript, react, jsx-a11y, import, unicorn, oxc, vitest |
| 훅 규칙 | rules-of-hooks(오류), exhaustive-deps(경고). 같은 검사를 하는 새 규칙(react/hooks, react/exhaustive-effect-dependencies)은 같은 자리를 두 번 알리므로 끔 |
| 낱개 규칙 | eqeqeq, no-var, prefer-const, no-console(warn과 error만 허용), no-explicit-any, consistent-type-imports, button-has-type, no-array-index-key |
| 프로젝트 규칙 | no-alert, no-default-export, no-cycle, 상위 폴더 두 단계 import 금지, 페이지 경계, 의존 방향, 엔진, pdf, utils의 React import 금지, 파일 길이 경고 |

켜지 않는 것
- 모양 규칙(style 묶음). 모양은 Prettier가 맡음
- pedantic, restriction, nursery 묶음. 필요한 것만 낱개로 켬
- 타입 정보가 필요한 규칙(no-floating-promises 등)
- 커밋 전 자동 검사. 명령으로 실행

`src/components/ui/`의 예외
- 끄는 것: 파일 길이 경고, `react/only-export-components`, `react/no-object-type-as-default-prop`. 생성 파일을 원본과 가깝게 둠
- 켜 두는 것: 경계 규칙. `ui/`는 `pages/`와 `common/`을 import하지 않음. `pages/`와 `common/`은 `ui/`를 import할 수 있고, `utils/`와 `services/` 등은 할 수 없음
- 푸는 것: 이 폴더에서만 `eqeqeq`가 `== null`을 허용(생성 파일이 쓰는 표현). 그 밖의 폴더에서는 `==`가 모두 오류

금지 경로 패턴은 `*`와 `**`를 함께 적음. `../../*`만 쓰면 `../../x`만 막히고 `../../utils/x`는 통과함.

페이지 폴더를 막을 때는 폴더 자체(`@/pages/viewer`)와 그 아래(`@/pages/viewer/**`)를 함께 적음. `/**`만 적으면 폴더 자체를 가리키는 import가 통과함. 페이지 영역을 더하면 영역마다의 줄에 그 이름을 더함.

`.oxlintrc.json`

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["eslint", "typescript", "react", "jsx-a11y", "import", "unicorn", "oxc", "vitest"],
  "env": { "browser": true },
  "categories": { "correctness": "error", "suspicious": "warn", "perf": "warn" },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/exhaustive-deps": "warn",
    "react/hooks": "off",
    "react/exhaustive-effect-dependencies": "off",
    "react/only-export-components": ["warn", { "allowConstantExport": true }],
    "react/react-in-jsx-scope": "off",
    "react/no-array-index-key": "warn",
    "react/button-has-type": "warn",
    "eqeqeq": "error",
    "no-var": "error",
    "prefer-const": "error",
    "no-console": ["warn", { "allow": ["warn", "error"] }],
    "no-alert": "error",
    "typescript/no-explicit-any": "error",
    "typescript/ban-ts-comment": "error",
    "typescript/consistent-type-imports": "error",
    "import/no-cycle": "error",
    "import/no-duplicates": "error",
    "import/no-self-import": "error",
    "import/first": "error",
    "import/no-default-export": "error",
    "import/no-unassigned-import": ["warn", { "allow": ["**/*.css", "@testing-library/jest-dom/vitest", "fake-indexeddb/auto"] }],
    "no-restricted-imports": ["error", { "patterns": [{ "group": ["../../*", "../../**"], "message": "상위 폴더 두 단계 이상은 @/ 경로로" }] }],
    "max-lines": ["warn", { "max": 200, "skipBlankLines": true, "skipComments": true }]
  },
  "overrides": [
    { "files": ["*.config.ts"], "rules": { "import/no-default-export": "off" } },
    { "files": ["**/*.tsx"], "rules": { "max-lines": ["warn", { "max": 150, "skipBlankLines": true, "skipComments": true }] } },
    { "files": ["**/use*.ts"], "rules": { "max-lines": ["warn", { "max": 100, "skipBlankLines": true, "skipComments": true }] } },
    { "files": ["src/constants/help.ts", "**/*.test.ts", "**/*.test.tsx"], "rules": { "max-lines": "off" } },
    { "files": ["src/pages/library/**"], "rules": { "no-restricted-imports": ["error", { "patterns": [{ "group": ["../../*", "../../**"], "message": "상위 폴더 두 단계 이상은 @/ 경로로" }, { "group": ["@/pages/viewer", "@/pages/viewer/**", "@/pages/settings", "@/pages/settings/**", "@/pages/not-found", "@/pages/not-found/**"], "message": "페이지 폴더끼리는 import하지 않음. 이동은 주소로" }] }] } },
    { "files": ["src/pages/viewer/**"], "rules": { "no-restricted-imports": ["error", { "patterns": [{ "group": ["../../*", "../../**"], "message": "상위 폴더 두 단계 이상은 @/ 경로로" }, { "group": ["@/pages/library", "@/pages/library/**", "@/pages/settings", "@/pages/settings/**", "@/pages/not-found", "@/pages/not-found/**"], "message": "페이지 폴더끼리는 import하지 않음. 이동은 주소로" }] }] } },
    { "files": ["src/pages/settings/**"], "rules": { "no-restricted-imports": ["error", { "patterns": [{ "group": ["../../*", "../../**"], "message": "상위 폴더 두 단계 이상은 @/ 경로로" }, { "group": ["@/pages/library", "@/pages/library/**", "@/pages/viewer", "@/pages/viewer/**", "@/pages/not-found", "@/pages/not-found/**"], "message": "페이지 폴더끼리는 import하지 않음. 이동은 주소로" }] }] } },
    { "files": ["src/pages/not-found/**"], "rules": { "no-restricted-imports": ["error", { "patterns": [{ "group": ["../../*", "../../**"], "message": "상위 폴더 두 단계 이상은 @/ 경로로" }, { "group": ["@/pages/library", "@/pages/library/**", "@/pages/viewer", "@/pages/viewer/**", "@/pages/settings", "@/pages/settings/**"], "message": "페이지 폴더끼리는 import하지 않음. 이동은 주소로" }] }] } },
    { "files": ["src/components/ui/**"], "rules": { "eqeqeq": ["error", "always", { "null": "ignore" }], "max-lines": "off", "react/only-export-components": "off", "react/no-object-type-as-default-prop": "off", "no-restricted-imports": ["error", { "patterns": [{ "group": ["../../*", "../../**"], "message": "상위 폴더 두 단계 이상은 @/ 경로로" }, { "group": ["@/pages/**", "@/components/common/**"], "message": "ui 조각은 페이지와 common을 import하지 않음" }] }] } },
    { "files": ["src/components/common/**"], "rules": { "no-restricted-imports": ["error", { "patterns": [{ "group": ["../../*", "../../**"], "message": "상위 폴더 두 단계 이상은 @/ 경로로" }, { "group": ["@/pages/**"], "message": "공용 조각은 페이지를 import하지 않음" }] }] } },
    { "files": ["src/engine/**", "src/pdf/**", "src/services/**", "src/queries/**", "src/hooks/**", "src/utils/**", "src/constants/**", "src/types/**"], "rules": { "no-restricted-imports": ["error", { "patterns": [{ "group": ["../../*", "../../**"], "message": "상위 폴더 두 단계 이상은 @/ 경로로" }, { "group": ["@/components/**", "@/pages/**"], "message": "화면 조각을 거꾸로 import하지 않음" }] }] } },
    { "files": ["src/engine/**", "src/pdf/**", "src/utils/**"], "rules": { "no-restricted-imports": ["error", { "paths": [{ "name": "react", "message": "엔진과 순수 함수는 React를 import하지 않음" }], "patterns": [{ "group": ["../../*", "../../**"], "message": "상위 폴더 두 단계 이상은 @/ 경로로" }, { "group": ["@/components/**", "@/pages/**"], "message": "화면 조각을 거꾸로 import하지 않음" }] }] } }
  ]
}
```

## 포매터

`.prettierrc.json`

```json
{
  "semi": false,
  "singleQuote": true,
  "printWidth": 120,
  "trailingComma": "all",
  "plugins": ["prettier-plugin-tailwindcss"],
  "tailwindStylesheet": "./src/index.css",
  "tailwindFunctions": ["cn", "cva"]
}
```

- Tailwind 클래스 순서는 정렬 플러그인에 맡김
- `tailwindFunctions`에 `cn`, `cva`를 적음. 적지 않으면 `cva()`처럼 `className` 바깥에서 쓴 클래스 문자열이 정렬되지 않음
- shadcn이 만든 파일도 이 포매터로 한 번 정리해서 둠

`.prettierignore`

```
docs/
dist/
public/*
!public/shareTarget.js
samples/
pnpm-lock.yaml
AGENTS.md
CLAUDE.md
```

문서와 시안, 복사해 온 엔진 파일은 포매터가 건드리지 않음.

## 명령

`package.json`의 스크립트. 타입 검사만 따로 할 때는 `pnpm exec tsc -b`.

| 명령 | 하는 일 |
|---|---|
| `pnpm dev` | 워커 복사와 개발 서버 |
| `pnpm build` | 워커 복사, 타입 검사, 빌드 |
| `pnpm preview` | 빌드 결과 실행. 이전 빌드가 보이면 새 버전 알림의 "업데이트"를 누름 |
| `pnpm lint` | oxlint |
| `pnpm format` | prettier --write . |
| `pnpm format:check` | prettier --check . |
| `pnpm test` | Vitest. 한 파일은 `pnpm test <경로>` |
| `pnpm test:e2e` | Playwright 화면 흐름 테스트. 빌드한 결과를 4173 포트에 띄워 설치된 크롬으로 엶. `pnpm preview`를 종료하고 실행. 한 파일은 `pnpm test:e2e <파일 이름>` |
| `pnpm copy:workers` | 엔진의 워커 둘과 wasm을 `public/workers/`에 복사. `dev`와 `build`가 먼저 부름 |
| `node scripts/buildAndroidApp.ts` | 안드로이드 앱의 설치 파일(APK) 만들기. 준비할 것은 `docs/spec/deploy.md` |

`dev`, `build`, `test:e2e` 앞에 `PDF_VIEW=on`을 붙이면 PDF 열어 보기를 켠 상태로 돎(`PDF_VIEW=on pnpm test:e2e`).
