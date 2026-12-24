# dwg-viewer

현장에서 휴대폰으로 캐드 도면(DWG, DXF)을 보고 확인하는 사람을 위한 웹 앱(PWA). PC 브라우저도 지원. 백엔드 없이 클라이언트에서만 동작하고, 편집이나 캐드 작업용 기능은 넣지 않음.

## 명령
- 설치: `pnpm install`
- 개발 서버: `pnpm dev`
- 검증: `pnpm lint && pnpm exec tsc -b && pnpm format:check && pnpm test`
- E2E 테스트: `pnpm test:e2e`. 로컬에 설치된 Chrome 사용. 빌드 후 4173 포트에 띄우므로 `pnpm preview`를 종료하고 실행
- 단일 테스트: `pnpm test <경로>`, `pnpm test:e2e <파일 이름>`
- 포맷: `pnpm format`
- 빌드: `pnpm build`(타입 체크 포함). 결과 확인은 `pnpm preview`
- PDF 열어 보기: 빌드 플래그로 켜는 기능. 기본 off. `pnpm dev`, `pnpm build`, `pnpm test:e2e` 앞에 `PDF_VIEW=on`을 붙이면 on. `pdfView*.spec.ts`는 on, `pdfViewOff.spec.ts`는 off일 때만 실행됨

## 완료 조건
- 코드 변경: 검증 명령 통과
- UI 동작 변경: `pnpm test:e2e`와 `PDF_VIEW=on pnpm test:e2e` 모두 통과
- 레이아웃 변경: `docs/spec/architecture.md`의 테스트 절에 적힌 화면 폭에서 overflow와 오류 확인
- 기능 변경: 도움말(`src/constants/help.ts`)을 실제 동작에 맞게 수정
- 결정 변경: 스펙 문서와 `docs/task/tasks.json`을 같은 커밋에서 수정
- 저장 구조 변경(store, 필드 추가 포함): 백업 포맷에도 반영하고 스키마 버전(`DB_VERSION`)을 올림. 기존 IndexedDB와 이전 버전 백업의 마이그레이션도 함께 작성
- 의존성 추가, 제거: `docs/spec/stack.md`와 README의 라이선스 표 수정. 앱 번들에 포함되면 `src/constants/licenses.ts`도 수정

## 금지 사항
- 외부 요청: 런타임에 외부 주소로 요청하지 않음. 엔진, 폰트, 아이콘은 앱에 포함해 same-origin으로 서빙. CDN, 분석 도구 금지
- 원본 파일: 사용자가 연 도면 파일을 수정하지 않음
- 실제 도면: 커밋하지 않음. 로컬 테스트용은 gitignore된 `samples/`에 둠. 커밋하는 도면은 직접 만든 `src/test/fixtures/`의 DXF뿐
- 배포 URL: 저장소 파일과 커밋 메시지에 적지 않음
- 앱 표시 이름과 아이콘: AutoCAD, Autodesk, DWG를 넣지 않음
- 엔진 폰트 저장소의 폰트(romans.shx 등): 앱에 포함하지 않고, 런타임에 다운로드하지도 않음
- IndexedDB 이름: `cad-util`(`src/constants/storage.ts`)을 변경하지 않음. 변경하면 기존 사용자의 데이터를 읽지 못함

## 사전 승인 필요
- 스펙과 `docs/task/tasks.json`에 없는 기능, 결정: 멈추고 선택지, 차이, 추천을 제시
- 의존성: `docs/spec/stack.md`에 없는 패키지 추가, 엔진 패키지(`@mlightcad/*`) 버전 변경
- 파일 다운로드: 패키지 설치 외의 파일(폰트 원본, 테스트용 도면). 파일 이름, 출처, 크기를 제시
- 계정이 필요한 작업: 로그인, 프로젝트 생성
- 푸시: 커밋과 푸시 절에 적힌 시점이 아닌 경우

## 참고 문서
수정 대상에 해당하는 문서만 먼저 읽음.
- 엔진: `docs/spec/engine.md`. 엔진의 알려진 문제와 우회 방법
- UI와 문구: `docs/spec/screens.md`. 시안은 `docs/spec/mockup.html`
- 기능과 기기별 차이: `docs/spec/features.md`. 제외한 기능은 `docs/spec/overview.md`
- 저장과 백업: `docs/spec/storage.md`
- 폴더 구조, 컴포넌트 분리 기준, 테스트, 린트: `docs/spec/architecture.md`
- 의존성과 버전, 엔진 업그레이드 체크리스트: `docs/spec/stack.md`
- 오프라인, 배포, 라이선스: `docs/spec/deploy.md`

## 주의할 점
- 엔진 패치: `src/engine/`의 prototype, 인스턴스 메서드 오버라이드는 엔진 버그의 workaround이거나 엔진 동작을 앱에 맞춘 것. 불필요해 보여도 제거하지 않음. 이유는 해당 주석과 `docs/spec/engine.md`
- 다시 그리기: 배치 전환이나 검정/흰 배경 변경 후 `redrawDrawing()`(`src/engine/view.ts`)을 호출하지 않으면 흰색 문자의 색이 갱신되지 않아 배경에 묻힘. 엔진 명령 `regen`은 완료 시점을 알 수 없어 사용하지 않음
- 서비스 워커 캐시: `pnpm preview`에서 이전 빌드가 보일 수 있음. 새 버전 알림의 "업데이트"를 누른 뒤 확인
- `public/shareTarget.js`: 서비스 워커라 import를 쓸 수 없어 `src/constants/routes.ts`, `src/services/sharedFiles.ts`의 값을 중복 정의. 한쪽을 수정하면 함께 수정

## 아키텍처
린트는 `@/` 경로의 페이지 간 import와 `pages/`, `components/` 역방향 import, `engine/`, `pdf/`, `utils/`의 React import, default export를 차단함. 상대 경로로 쓴 역방향 import와 아래 나머지 규칙은 잡지 못함.
- 의존 방향: pages → components, hooks, queries → services, engine, pdf → utils, types. 역방향 import 금지. 페이지끼리도 import하지 않고 URL로 이동
- 엔진과 PDF: `@mlightcad/*`는 `src/engine/`, PDF.js는 `src/pdf/`에서만 import. `pdf/`는 `engine/`을 참조할 수 있고, `engine/`은 `pdf/`를 참조하지 않음
- 저장 데이터: UI → `queries/`의 훅 → `services/storage/`. UI에서 `services/storage/`를 직접 호출하지 않음
- 그 외 서비스: 내보내기, 공유, 인쇄, 파일 열기는 `queries/`를 거치지 않고 페이지에서 `services/`를 직접 호출
- 상태 관리: 전역 스토어를 두지 않음. 저장 데이터는 쿼리 캐시, 엔진 상태는 `useEngineState` 구독, UI 상태는 URL과 컴포넌트
- 컴포넌트: 폴더당 하나. `index.tsx`(렌더링), `use이름.ts`(상태와 로직), `components/`(전용 하위 컴포넌트). 훅이 둘 이상이면 모두 `hooks/`에 둠
- 컴포넌트 예시: 훅이 하나면 `src/pages/viewer/components/SearchPanel/`, 둘 이상이면 `src/pages/settings/components/BackupRows/`
- 공용 컴포넌트: 여러 페이지에서 쓰는 것만 `src/components/common/`에 둠. 미리 공통화하지 않음
- `src/components/ui/`: shadcn CLI로 추가한 컴포넌트만. 스타일만 수정하고 동작은 수정하지 않음
- barrel file: re-export용 `index.ts`를 만들지 않음

## 코드 컨벤션
- 훅 내부 순서: 훅 호출 → 상태(`useState`) → 파생 값 → 핸들러 → `useEffect` → return
- 구조분해: 훅의 반환값과 props는 받는 자리에서 구조분해. mutation 훅이 둘 이상이면 역할로 이름을 붙임(`const { mutate: updateDrawing } = useUpdateDrawing()`). 통째로 전달하는 객체, 값 하나를 반환하는 훅, ref는 예외
- `useEffect`: 외부 시스템(타이머, 브라우저 API, 엔진, 쿼리 캐시) 동기화에만 사용
- 방어 로직: 타입으로 보장된 null 체크, 발생하지 않는 경우의 try-catch, 빈 catch 금지
- 린트와 타입 오류: `any`, `@ts-ignore`, `oxlint-disable`로 우회하지 않음. 해결하지 못하면 멈추고 알림
- 순수 함수: 계산, 판정, 변환은 `src/utils/`에 두고 테스트를 바로 옆에 작성. 테스트 이름은 한국어 문장
- 임계값(파일 크기 경고, 캡처 해상도, 토스트 시간 등): `src/constants/limits.ts`에 상수로 정의
- 주석: 코드만으로 알 수 없는 이유만 쓰고 명사로 끊음. 출처와 이력은 커밋 메시지에 작성

## 언어와 용어
- 언어: 대화, 문서, 커밋, 주석, UI 문구 모두 한국어
- 용어: CAD 용어(레이어, 블록, 배치, 도곽, 축척, Xref)와 개발 용어는 통용되는 표현 그대로 사용. 순화어, 번역투 금지
- UI 문구: 버튼은 동작 명사형(파일 열기). 알림, 오류, 안내는 해요체 문장. 오류는 상황, 이유, 해결 순서
- 문서: 확정된 내용만 작성. 검토 과정과 이력은 적지 않음
- 에이전트 규칙: 이 파일에만 작성. `CLAUDE.md`는 이 파일을 import하는 한 줄

## 작업 흐름
작업 목록은 `docs/task/tasks.json`. `phases` → `tasks` → `steps` → `checks` 구조.
- 다음 작업: 앞에서부터 `optional`이 아니고, `status`가 `done`이 아니며, `dependsOn`이 모두 `done`인 첫 task. 해당 task의 `spec` 문서를 먼저 읽음
- 상태: 시작할 때 task와 step을 `doing`으로 변경. `checks`를 모두 확인한 step은 `done`, step이 모두 끝나면 task도 `done`으로 변경하고 `updatedAt` 갱신
- 수동 확인: `(수동)`으로 시작하는 항목은 사용자가 확인. 확인 방법을 안내하고 답을 받은 뒤 `done` 처리
- 블로커: 상태는 유지하고 해당 step의 `note`(한 줄 문자열)에 이유를 적은 뒤 멈추고 알림. 건너뛴 확인도 `note`에 기록
- 측정값과 기기별 확인 결과: `docs/plan/check-results.md`에 기록
- phase 종료: 배포된 앱에서 확인을 마친 뒤 다음 phase로 진행

## 커밋과 푸시
- 형식: `<종류>(<task id>): <내용>`. 종류는 feat, fix, refactor, test, docs, chore. task에 속하지 않은 변경은 task id 생략(`docs: 스펙 수정`)
- 단위: task 하나에 커밋 하나가 기본. 잘게 쪼개지 않음. 제목 한 줄로 설명할 수 없을 때만 의미 단위로 분리하고, 문서 갱신, 문구와 주석 정리, 작은 설정 변경은 관련 커밋에 포함
- 문체: 명사형으로 끝냄(추가, 수정, 정리). 이모지, 긴 줄표, 가운뎃점, 참고한 서비스나 가이드 이름 금지
- AI 표기: Co-Authored-By, Generated with를 넣지 않음
- 스테이징: 파일을 경로로 지정. `git add -A`, `git add .` 금지
- 커밋 시점: 완료 조건을 충족한 뒤 에이전트가 커밋
- 푸시 시점: task의 완료 조건과 `checks`를 모두 충족한 뒤 해당 커밋을 한 번에 푸시. `main` 푸시는 곧 배포(`docs/`, `e2e/`, 루트의 `*.md`만 바뀐 푸시는 제외)
