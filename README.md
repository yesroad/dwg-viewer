# dwg-viewer

현장에서 휴대폰으로 캐드 도면(DWG, DXF)을 보고 확인하는 웹 앱. PC 브라우저에서도 됨.
서버 없이 기기 안에서만 동작하고 도면을 편집하지 않음.

## 실행

Node 26과 pnpm 11이 필요함.

```sh
pnpm install
pnpm dev
```

빌드 결과를 볼 때는 `pnpm build` 다음에 `pnpm preview`.

## 문서

- 무엇을 만드는지: [docs/spec/overview.md](docs/spec/overview.md)
- 단계와 순서: [docs/plan/plan.md](docs/plan/plan.md)

## 코드를 나눈 기준과 이유

자세한 규칙은 [docs/spec/architecture.md](docs/spec/architecture.md).

| 나눈 것       | 기준                                                                                          | 이유                                                                                |
| ------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 화면 영역     | `pages/`의 영역 폴더(목록, 뷰어, 설정, 없는 주소). 영역끼리 import하지 않고 주소로 이동       | 영역 하나를 고칠 때 그 폴더만 보면 됨. 린트로 막음                                  |
| 공용 조각     | 여러 영역이 쓰는 것만 `components/common/`. shadcn 부품은 `components/ui/`에 두고 모양만 고침 | 미리 공용으로 묶지 않아 화면마다 달라질 여지를 남김. 부품을 다시 받아도 동작이 같음 |
| 뷰와 로직     | `index.tsx`는 그리기, `use이름.ts`는 상태와 처리, `components/`는 그 컴포넌트 전용 조각       | 마크업과 로직을 따로 읽고 고칠 수 있음                                              |
| 엔진          | 도면 엔진을 부르는 코드는 `engine/`에만 둠. React를 import하지 않음                           | 엔진 버전을 올릴 때 고칠 곳이 한 폴더. 화면은 엔진의 내부 구조를 모름               |
| 저장          | 화면 → `queries/`의 훅 → `services/storage/`(IndexedDB)                                       | 서버 없이 기기에 저장한 자료를 쿼리 캐시로 읽고, 바꾼 뒤에는 무효화로 다시 읽음     |
| 그 밖의 동작  | 내보내기, 공유, 인쇄, 파일 열기는 화면의 훅에서 `services/`를 바로 부름                       | 저장된 자료가 아니어서 캐시가 필요 없음                                             |
| 계산          | 계산, 판정, 변환은 `utils/`의 순수 함수. 테스트를 바로 옆에 둠                                | 화면과 엔진 없이 테스트함                                                           |
| 기준값과 문구 | 숫자 기준값은 `constants/limits.ts`, 도움말 문구는 `constants/help.ts`                        | 값을 바꿀 때 찾을 곳이 하나                                                         |
| 상태          | 전역 스토어 없음. 저장된 자료는 쿼리 캐시, 엔진 상태는 구독 훅, 화면 상태는 주소와 컴포넌트   | 보던 폴더가 주소에 있어 뒤로 가기와 새로고침에도 남음                               |

## 부품과 라이선스

이 저장소는 GPL-3.0-or-later. 전문은 [LICENSE](LICENSE). 부품의 버전은 [docs/spec/stack.md](docs/spec/stack.md).

| 부품                                                                     | 라이선스   |
| ------------------------------------------------------------------------ | ---------- |
| React, React DOM                                                         | MIT        |
| React Router                                                             | MIT        |
| Tailwind CSS, `@tailwindcss/vite`, `tw-animate-css`                      | MIT        |
| shadcn/ui, Base UI, `cn`                                                 | MIT        |
| `class-variance-authority`                                               | Apache-2.0 |
| Phosphor Icons                                                           | MIT        |
| TanStack Query                                                           | MIT        |
| `idb`                                                                    | ISC        |
| 도면 엔진 `@mlightcad/cad-simple-viewer`, `data-model`, `three-renderer` | MIT        |
| PDF 저장 `@mlightcad/cad-pdf-core`, `pdf-renderer`                       | MIT        |
| 도곽별 PDF `pdf-lib`, PDF 부품 안에 묶인 `pdf-lib`, `@pdf-lib/fontkit`   | MIT        |
| ZIP 묶기 `fflate`                                                        | MIT        |
| PDF 열기(꺼 둠) `pdfjs-dist`                                             | Apache-2.0 |
| PDF 열기에 함께 쓰는 Adobe CMap, Foxit 기호 폰트, JBIG2, OpenJPEG        | BSD        |
| PDF 부품 안에 묶인 `pako`                                                | MIT, Zlib  |
| DWG 읽기 `@mlightcad/libredwg-converter`, `libredwg-web`                 | GPL-3.0    |
| Pretendard(폰트)                                                         | OFL-1.1    |
| Noto Sans KR(도면 폰트)                                                  | OFL-1.1    |
| `vite-plugin-pwa`, Workbox                                               | MIT        |
| Vite, `@vitejs/plugin-react`                                             | MIT        |
| TypeScript                                                               | Apache-2.0 |
| `@types/node`, `@types/react`, `@types/react-dom`                        | MIT        |
| oxlint                                                                   | MIT        |
| Prettier, `prettier-plugin-tailwindcss`                                  | MIT        |
| Vitest, Testing Library, jsdom                                           | MIT        |
| `fake-indexeddb`                                                         | Apache-2.0 |
| Playwright                                                               | Apache-2.0 |
