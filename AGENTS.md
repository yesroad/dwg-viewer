# dwg-viewer

현장에서 휴대폰으로 캐드 도면(DWG, DXF)을 보고 확인하는 웹 앱(PWA). 백엔드 없음.

## 문서
- 코드: `docs/spec/architecture.md`(폴더 구조, 의존 방향, 코드 규칙, 테스트, 명령)
- 화면, 문구: `docs/spec/screens.md`(화면별 규칙, 디자인 값), 시안은 `docs/spec/mockup.html`
- 기능: `docs/spec/features.md`, 넣지 않는 기능은 `docs/spec/overview.md`
- 엔진: `docs/spec/engine.md`(`src/engine/` 사용법, 알려진 문제와 우회 방법)
- 저장, 백업: `docs/spec/storage.md`
- 의존성, 버전: `docs/spec/stack.md`
- 배포, 오프라인, 라이선스: `docs/spec/deploy.md`
- 성능, 기기별 동작: `docs/plan/check-results.md`(새로 잰 값도 여기에 기록)

## 명령
- 개발: `pnpm dev`
- 검사: `pnpm lint && pnpm exec tsc -b && pnpm format:check && pnpm test`
- 테스트 한 파일: `pnpm test <경로>`
- E2E: `pnpm test:e2e`, `PDF_VIEW=on pnpm test:e2e`(PDF 열어 보기를 켠 상태)
- 빌드: `pnpm build`
- 안드로이드 앱: `node scripts/buildAndroidApp.ts`(`docs/spec/deploy.md`)

## 작업 흐름
- 순서: 해당 문서만 읽기 → 구현 → 문서 수정 → 검사 → 커밋 → 푸시 → 배포된 앱 확인
- 동작, 결정 변경: 스펙과 도움말(`src/constants/help.ts`)을 같은 커밋에서 수정
- 화면, 문구 변경: E2E 둘 다 통과, 화면 폭별 확인(`docs/spec/architecture.md`의 테스트 절)

## 먼저 물어볼 것
- 기능: 스펙에 없거나 넣지 않기로 한 것
- 결정: 스펙에 정해지지 않은 것
- 의존성: 추가, 엔진 버전 변경
- 외부 작업: 파일 다운로드, 계정이 필요한 일
- 묻는 방법: 선택지별 차이와 추천을 적고, 답을 받은 뒤 진행

## 꼭 지킬 것
- 범위: 도면 보기와 확인만, 편집과 캐드 작업용 기능 제외
- 외부 요청: 런타임 0건, 폰트와 아이콘은 앱에 포함
- 실제 도면: `samples/`에만, 커밋 금지
- 배포 URL: 파일과 커밋 메시지에 적지 않음
- 스펙: 확정된 내용만, 검토 과정과 이력 제외
- 새 규칙: 이 파일이 아니라 해당 스펙에 추가
- 언어: 대화, 문서, 커밋, 주석, UI 문구 모두 한국어
- 용어: CAD 용어와 개발 용어는 통용 표현 그대로

## 커밋
- 형식: `<종류>: <내용>`, 끝은 명사형
- 종류: feat, fix, refactor, test, docs, chore
- 단위: 작업 하나에 하나, 한 일이 많을 때만 의미 단위로 나눔
- 제외: AI 표기(Co-Authored-By 등), 이모지, 긴 줄표, 가운뎃점, 참고한 서비스 이름
- 스테이징: 파일 경로 지정, `git add -A` 금지
- 푸시: 작업 끝에 한 번, `main` 푸시는 곧 배포(`docs/`, `e2e/`, `android/`, 루트 `*.md`만 바뀌면 제외)
- 배포 확인: 주소는 GitHub 저장소의 Website 칸
