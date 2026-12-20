# 오프라인, 배포, 라이선스

## 오프라인

- 서비스 워커가 앱, 엔진, wasm, 워커, 폰트를 미리 캐시함. 한 번 연 뒤에는 인터넷 없이 실행되고 도면이 열림
- 캐시 설정(`vite-plugin-pwa`): `registerType: 'prompt'`, workbox의 `globPatterns`는 `['**/*.{js,css,html,wasm,woff,woff2,json,txt}']`, `maximumFileSizeToCacheInBytes`는 15MB(엔진의 wasm이 7.5MB). 도면 폰트가 이보다 크면 그 크기에 맞춰 올림. `clientsClaim`을 켜서 처음 연 화면도 새로 고치지 않고 오프라인에서 쓸 수 있게 함
- 새 버전이 있으면 알림을 띄우고 사용자가 "업데이트"를 누를 때 교체함. 저절로 바꾸지 않음. 닫으면 다음에 열 때 다시 알림. 교체하면 앱을 연 다른 탭도 함께 새로 고쳐짐
- 홈 화면 설치: 설정의 "홈 화면에 추가". 브라우저가 설치 창을 주면 누를 때 바로 띄우고, 주지 않으면 추가하는 순서를 알림. 아이폰은 늘 순서(공유 → 홈 화면에 추가)를 알림. 설치한 앱에서는 이 행이 보이지 않음
- 앱 정보 파일(manifest)의 이름과 아이콘은 `docs/spec/overview.md`의 앱 표시 이름을 따름

## 바깥으로 나가는 요청

- 외부 주소 요청 0건. 엔진, 워커, wasm, 폰트, 아이콘을 모두 앱 안에 넣어 직접 올림
- 폰트 CDN, 방문 분석 도구, 오류 수집 도구를 넣지 않음
- 파일과 기록을 서버로 보내지 않음
- 확인: 빌드한 앱에서 도면을 열고 내보낼 때까지의 네트워크 요청이 모두 같은 출처

## 배포

- 시점: 1단계 확인이 끝나면 처음 배포하고(작업 `deploy`), 그 뒤로는 단계가 끝날 때마다 다시 배포함. 실제 휴대폰 확인은 배포한 주소에서 짧게 함(작업 `device-check`)
- Vercel에 정적 파일만 올림. 명령 도구로 직접 배포함
- 명령: `vercel link` → `vercel build --prod` → `vercel deploy --prebuilt --prod`. 이 컴퓨터에서 빌드한 결과만 올라가고 소스는 올라가지 않음. `vercel link`가 저장소를 연결할지 물으면 하지 않음을 고름
- 설정은 맨 위의 `vercel.json`. 화면 주소는 모두 `index.html`로 답하고, `assets/`, `workers/`, `cad-data/`에 없는 파일은 404로 답함. 화면으로 답하면 서비스 워커가 그 내용을 파일로 잘못 캐시함
- 저장소를 Vercel에 연결하지 않음(대시보드의 저장소 가져오기 포함). 연결하면 저장소의 배포 기록에 주소가 드러남
- Vercel 프로젝트 이름은 저장소 이름과 다르게 지음. 주소는 추측하기 어려운 vercel.app 이름을 쓰고 직접 산 도메인을 붙이지 않음
- 모든 경로에 `X-Robots-Tag: noindex, nofollow` 헤더를 붙이고 페이지에도 같은 메타 태그를 넣음
- `robots.txt`로 막지 않음. 막으면 검색 로봇이 noindex를 읽지 못함
- 배포 주소를 저장소의 어떤 파일에도 적지 않음(README, 문서, 설정, 커밋 메시지)
- `.vercel/`은 무시 목록에 넣음
- 교차 출처 격리 헤더는 필요 없음

## 라이선스 표기

- 저장소 라이선스는 GPL-3.0-or-later. DWG를 읽는 부품(LibreDWG)이 GPL-3.0
- `LICENSE`: GPL-3.0 전문. GNU 사이트의 원문(`https://www.gnu.org/licenses/gpl-3.0.txt`)을 받아 그대로 넣음
- `package.json`: `name`은 `dwg-viewer`, `license`는 `GPL-3.0-or-later`
- README: 쓴 부품과 라이선스 표(`docs/spec/stack.md`의 버전 표가 바탕)
- 폰트 둘(Pretendard, Noto Sans KR)의 OFL 1.1 전문을 폰트 파일과 함께 실음
- 앱 설정 화면: 소스 코드 링크, 오픈소스 라이선스 목록(`constants/licenses.ts`), "DWG는 Autodesk의 파일 형식이며 이 앱은 Autodesk와 관계없음"
- 라이선스 전문: 빌드할 때 앱에 든 부품의 전문을 `licenses.txt` 하나로 모으고(`vite.config.ts`의 `build.license`) 폰트 둘의 전문을 덧붙여 함께 올림. 화면에서 링크하지 않음. 아이폰 홈 화면 앱은 같은 출처의 파일을 앱 창 안에서 열어 돌아올 버튼이 없음
- 앱 표시 이름과 아이콘에 AutoCAD, Autodesk, DWG를 쓰지 않음. 저장소 이름은 해당하지 않음
- 앱 주소를 다른 사람에게 주기 전에 저장소가 공개 상태이고 앱의 소스 코드 링크가 열리는지 확인함

## 저장소에 넣지 않는 것

- 시험 도면과 사용자의 도면. 두는 자리는 무시 목록의 `samples/`
- 엔진의 폰트 저장소에 있는 폰트 파일(romans.shx, arial.woff 등)
- 배포 주소, 계정 이름, `.vercel/`
- 빌드 결과(`dist/`), 테스트 결과물
