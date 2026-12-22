# 오프라인, 배포, 라이선스

## 오프라인

- 서비스 워커가 앱, 엔진, wasm, 워커, 폰트를 미리 캐시함. 한 번 연 뒤에는 인터넷 없이 실행되고 도면이 열림
- 캐시 설정(`vite-plugin-pwa`): `registerType: 'prompt'`, workbox의 `globPatterns`는 `['**/*.{js,mjs,css,html,wasm,woff,woff2,json,txt,bcmap,pfb}']`(`mjs`, `bcmap`, `pfb`는 PDF 열어 보기를 켠 빌드에만 있음), `maximumFileSizeToCacheInBytes`는 15MB(엔진의 wasm이 7.5MB). 도면 폰트가 이보다 크면 그 크기에 맞춰 올림. `clientsClaim`을 켜서 처음 연 화면도 새로 고치지 않고 오프라인에서 쓸 수 있게 함
- 공유로 받기(안드로이드): 앱 정보 파일의 `share_target`이 받은 파일을 `/share`로 보냄. 서비스 워커가 그 요청을 받아 파일을 임시 캐시에 맡기고 도면 목록을 열면, 목록이 꺼내 열고 임시 캐시를 지움. 파일은 서버로 나가지 않고 인터넷이 없어도 받음
- 공유를 받는 서비스 워커 코드는 `public/shareTarget.js`. workbox의 `importScripts`에 적어 빌드가 만드는 서비스 워커에 넣음
- 새 버전이 있으면 알림을 띄우고 사용자가 "업데이트"를 누를 때 교체함. 저절로 바꾸지 않음. 닫으면 다음에 열 때 다시 알림. 교체하면 앱을 연 다른 탭도 함께 새로 고쳐짐
- 홈 화면 설치: 설정의 "홈 화면에 추가"(PC에서는 "앱 설치"). 브라우저가 설치 창을 주면 누를 때 바로 띄우고, 주지 않으면 그 기기에서 추가하는 순서를 알림. 아이폰은 늘 순서(공유 → 홈 화면에 추가)를 알림. 설치한 앱에서는 이 행이 보이지 않음
- 앱 정보 파일(manifest)의 이름과 아이콘은 `docs/spec/overview.md`의 앱 표시 이름을 따름

## 바깥으로 나가는 요청

- 외부 주소 요청 0건. 엔진, 워커, wasm, 폰트, 아이콘을 모두 앱 안에 넣어 직접 올림
- 폰트 CDN, 방문 분석 도구, 오류 수집 도구를 넣지 않음
- 파일과 기록을 서버로 보내지 않음
- 확인: 빌드한 앱에서 도면을 열고 내보낼 때까지의 네트워크 요청이 모두 같은 출처

## 배포

- 방식: 저장소를 Vercel에 연결해 둠. `main`에 푸시하면 Vercel이 그 커밋을 빌드해 바로 배포함. 올라가는 것은 정적 파일뿐
- 시점: 푸시할 때마다. 푸시는 작업이 끝나고 확인을 마친 뒤에만 함
- 건너뛰는 때: 마지막으로 배포한 커밋 뒤로 `docs/`, `e2e/`, 맨 위의 `*.md`만 바뀌었으면 배포하지 않음(`vercel.json`의 `ignoreCommand`). 설정에 나오는 빌드 날짜가 앱 파일에 들어 있어, 배포하면 앱이 그대로여도 새 버전 알림이 뜨기 때문
- 확인: 배포한 주소를 두 에뮬레이터에서 봄(작업 `device-check`). 실제 휴대폰은 2단계 끝에 배포한 주소에서 짧게 봄(작업 `phase2-check`)
- 푸시한 뒤: 배포가 끝났는지, 배포한 앱이 방금 푸시한 커밋의 것인지 확인함
- 설정은 맨 위의 `vercel.json`. 화면 주소는 모두 `index.html`로 답하고, `assets/`, `workers/`, `cad-data/`에 없는 파일은 404로 답함. 화면으로 답하면 서비스 워커가 그 내용을 파일로 잘못 캐시함
- 주소: Vercel이 준 vercel.app 주소를 그대로 씀. 공개 저장소의 웹사이트 칸에 보여도 됨. 직접 산 도메인을 붙이지 않음
- 주소를 바꾸지 않음. 저장한 도면과 설치한 앱은 주소마다 따로라서 바꾸면 도면을 다시 넣어야 함
- 모든 경로에 `X-Robots-Tag: noindex, nofollow` 헤더를 붙이고 페이지에도 같은 메타 태그를 넣음
- `robots.txt`로 막지 않음. 막으면 검색 로봇이 noindex를 읽지 못함
- 배포 주소를 저장소의 어떤 파일에도 적지 않음(README, 문서, 설정, 커밋 메시지)
- `.vercel/`은 무시 목록에 넣음
- 교차 출처 격리 헤더는 필요 없음

## PDF 열어 보기 켜기와 끄기

- 빌드할 때의 환경 변수 `PDF_VIEW` 하나로 정함. `on`이면 켜지고, 없거나 다른 값이면 꺼짐(`vite.config.ts`)
- 이 컴퓨터에서: `PDF_VIEW=on pnpm dev`, `PDF_VIEW=on pnpm build`
- 배포한 앱: Vercel에 이 값을 넣지 않아 꺼져 있음. 켤 때는 Vercel 프로젝트의 환경 변수에 `PDF_VIEW`를 `on`으로 넣고 다시 배포함
- 켠 빌드는 오프라인 캐시가 3.4MB 늘어남

## 라이선스 표기

- 저장소 라이선스는 GPL-3.0-or-later. DWG를 읽는 부품(LibreDWG)이 GPL-3.0
- `LICENSE`: GPL-3.0 전문. GNU 사이트의 원문(`https://www.gnu.org/licenses/gpl-3.0.txt`)을 받아 그대로 넣음
- `package.json`: `name`은 `dwg-viewer`, `license`는 `GPL-3.0-or-later`
- README: 쓴 부품과 라이선스 표(`docs/spec/stack.md`의 버전 표가 바탕)
- 폰트 둘(Pretendard, Noto Sans KR)의 OFL 1.1 전문을 폰트 파일과 함께 실음
- 앱 설정 화면: 소스 코드 링크, 오픈소스 라이선스 목록(`constants/licenses.ts`), "DWG는 Autodesk의 파일 형식이며 이 앱은 Autodesk와 관계없음"
- 라이선스 전문: 빌드할 때 앱에 든 부품의 전문을 `licenses.txt` 하나로 모으고(`vite.config.ts`의 `build.license`) 폰트 둘의 전문을 덧붙여 함께 올림. PDF 열어 보기를 켠 빌드는 PDF.js가 쓰는 자료(Adobe CMap, Foxit 폰트, JBIG2, OpenJPEG)의 전문도 덧붙임. 화면에서 링크하지 않음. 아이폰 홈 화면 앱은 같은 출처의 파일을 앱 창 안에서 열어 돌아올 버튼이 없음
- 앱 표시 이름과 아이콘에 AutoCAD, Autodesk, DWG를 쓰지 않음. 저장소 이름은 해당하지 않음
- 앱 주소를 다른 사람에게 주기 전에 저장소가 공개 상태이고 앱의 소스 코드 링크가 열리는지 확인함

## 저장소에 넣지 않는 것

- 시험 도면과 사용자의 도면. 두는 자리는 무시 목록의 `samples/`
- 엔진의 폰트 저장소에 있는 폰트 파일(romans.shx, arial.woff 등)
- 배포 주소, 계정 이름, `.vercel/`
- 빌드 결과(`dist/`), 테스트 결과물
