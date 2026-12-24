# dwg-viewer

현장에서 휴대폰으로 캐드 도면(DWG, DXF)을 보고 확인하는 웹 앱. PC 브라우저에서도 됨.
서버 없이 기기 안에서만 동작하고 도면을 편집하지 않음.

## 주요 기능

- 뷰어: 레이어 on/off, 모형/배치 전환, 배경 변경, 도면 내 문자 검색
- 측정: 거리, 연속 거리, 면적. 객체 스냅 지원
- 마크업: 구름, 화살표, 문자 등. 원본 파일은 수정하지 않음
- 내보내기: PNG, 벡터 PDF, 원본 파일 저장, 공유, 인쇄. 도곽별 내보내기 지원. 공유 가능한 형식은 기기별로 다름
- 로컬 저장: IndexedDB에 도면 저장, 폴더 관리, ZIP 백업과 복원
- PWA: 홈 화면 설치, 오프라인 지원

## 실행

Node 26, pnpm 11 필요.

```sh
pnpm install
pnpm dev
```

| 명령                          | 내용                                              |
| ----------------------------- | ------------------------------------------------- |
| `pnpm build` → `pnpm preview` | 프로덕션 빌드와 결과 확인                         |
| `pnpm test`                   | 단위 테스트                                       |
| `pnpm test:e2e`               | 빌드 결과로 E2E 테스트. 로컬에 설치된 Chrome 필요 |

전체 명령은 [docs/spec/architecture.md](docs/spec/architecture.md#명령).

## 문서

- 무엇을 만드는지와 문서 목록: [docs/spec/overview.md](docs/spec/overview.md)
- 기능과 기기별 차이: [docs/spec/features.md](docs/spec/features.md)
- 단계와 순서: [docs/plan/plan.md](docs/plan/plan.md)

## 코드를 나눈 기준과 이유

상세 규칙은 [docs/spec/architecture.md](docs/spec/architecture.md).

| 구분          | 기준                                                                                                                                         | 이유                                                                                          |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 페이지        | `pages/` 아래 영역별 폴더(목록, 뷰어, 설정, 404). 페이지 간 import 없이 URL로 이동                                                           | 페이지 하나를 수정할 때 해당 폴더만 보면 됨. `@/` 경로 import는 린트로 차단                   |
| 공용 컴포넌트 | 여러 페이지에서 쓰는 것만 `components/common/`. shadcn 컴포넌트는 `components/ui/`에 두고 스타일만 수정                                      | 미리 공통화하지 않아 페이지별로 달라질 여지를 남김. shadcn 컴포넌트를 다시 받아도 동작이 같음 |
| 뷰와 로직     | `index.tsx`는 렌더링, `use이름.ts`는 상태와 로직, `components/`는 전용 하위 컴포넌트. 훅이 둘 이상이면 `hooks/`로 분리. 파일당 컴포넌트 하나 | UI와 로직을 따로 읽고 수정할 수 있음                                                          |
| 엔진          | CAD 엔진에 의존하는 코드는 `engine/`에만 둠. React를 import하지 않음                                                                         | 엔진 업그레이드 시 수정 범위가 한 폴더. UI는 엔진 내부 구조에 의존하지 않음                   |
| PDF 열어 보기 | PDF.js에 의존하는 코드는 `pdf/`에만 둠. `engine/`은 `pdf/`를 참조하지 않음                                                                   | 빌드 플래그로 켜는 기능(기본 off). off 빌드에는 PDF.js가 포함되지 않음                        |
| 저장 데이터   | UI → `queries/`의 훅 → `services/storage/`(IndexedDB)                                                                                        | 로컬 데이터를 쿼리 캐시로 읽고, mutation 후 캐시를 직접 갱신하거나 invalidate                 |
| 그 외 서비스  | 내보내기, 공유, 인쇄, 파일 열기는 `queries/`를 거치지 않고 페이지에서 `services/`를 직접 호출                                                | 저장 데이터가 아니라 캐시가 필요 없음                                                         |
| 순수 함수     | 계산, 판정, 변환은 `utils/`에 두고 테스트를 바로 옆에 작성                                                                                   | UI와 엔진 없이 테스트 가능                                                                    |
| 상수와 문구   | 임계값은 `constants/limits.ts`, 도움말 문구는 `constants/help.ts`                                                                            | 수정할 위치가 하나                                                                            |
| 상태 관리     | 전역 스토어 없음. 저장 데이터는 쿼리 캐시, 엔진 상태는 구독 훅, UI 상태는 URL과 컴포넌트                                                     | 현재 폴더가 URL에 있어 뒤로 가기와 새로고침에도 유지됨                                        |

## 의존성과 라이선스

이 저장소는 GPL-3.0-or-later. 전문은 [LICENSE](LICENSE). 버전은 [docs/spec/stack.md](docs/spec/stack.md). 번들에 포함된 의존성의 라이선스 전문은 빌드 시 `dist/licenses.txt`로 생성됨.

| 패키지                                                                      | 라이선스        |
| --------------------------------------------------------------------------- | --------------- |
| React, React DOM                                                            | MIT             |
| React Router                                                                | MIT             |
| Tailwind CSS, `@tailwindcss/vite`, `tw-animate-css`                         | MIT             |
| shadcn/ui, Base UI, `cn`                                                    | MIT             |
| `class-variance-authority`                                                  | Apache-2.0      |
| Phosphor Icons                                                              | MIT             |
| TanStack Query                                                              | MIT             |
| `idb`                                                                       | ISC             |
| CAD 엔진 `@mlightcad/cad-simple-viewer`, `data-model`, `three-renderer`     | MIT             |
| three.js(CAD 엔진의 의존성)                                                 | MIT             |
| PDF 내보내기 `@mlightcad/cad-pdf-core`, `pdf-renderer`                      | MIT             |
| 도곽별 PDF `pdf-lib`, `pdf-renderer`에 번들된 `pdf-lib`, `@pdf-lib/fontkit` | MIT             |
| ZIP 압축 `fflate`                                                           | MIT             |
| PDF 열어 보기(기본 off) `pdfjs-dist`                                        | Apache-2.0      |
| `pdfjs-dist`에 포함된 Adobe CMap, Foxit 기호 폰트, JBIG2, OpenJPEG          | BSD, Apache-2.0 |
| `pdf-renderer`에 번들된 `pako`                                              | MIT, Zlib       |
| DWG 파서 `@mlightcad/libredwg-converter`, `libredwg-web`                    | GPL-3.0         |
| Pretendard(폰트)                                                            | OFL-1.1         |
| Noto Sans KR(도면 폰트)                                                     | OFL-1.1         |
| `vite-plugin-pwa`, Workbox                                                  | MIT             |
| Vite, `@vitejs/plugin-react`                                                | MIT             |
| TypeScript                                                                  | Apache-2.0      |
| `@types/node`, `@types/react`, `@types/react-dom`                           | MIT             |
| oxlint                                                                      | MIT             |
| Prettier, `prettier-plugin-tailwindcss`                                     | MIT             |
| Vitest, Testing Library, jsdom                                              | MIT             |
| `fake-indexeddb`                                                            | Apache-2.0      |
| Playwright                                                                  | Apache-2.0      |
