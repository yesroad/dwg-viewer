# dwg-viewer

캐드 도면(DWG, DXF) 웹 뷰어

## 주요 기능

- 뷰어: 레이어 on/off, 모형/배치 전환, 배경 변경, 도면 내 문자 검색
- 측정: 거리, 연속 거리, 면적. 객체 스냅 지원
- 마크업: 구름, 화살표, 문자 등
- 내보내기: PNG, 벡터 PDF, 원본 파일 저장, 공유, 인쇄. 도곽별 내보내기 지원
- 로컬 저장: IndexedDB에 도면 저장, 폴더 관리, ZIP 백업과 복원
- PWA: 홈 화면 설치, 오프라인 지원
- 안드로이드 앱(TWA): 파일 앱에서 도면을 눌러 열기

## 기술 스택

| 구분             | 기술                                |
| ---------------- | ----------------------------------- |
| 프레임워크, 언어 | React 19, TypeScript 7              |
| 빌드             | Vite 8, `vite-plugin-pwa`           |
| 라우팅           | React Router 8                      |
| CAD 엔진         | MLightCAD(three.js), LibreDWG(wasm) |
| 로컬 데이터      | IndexedDB(`idb`), TanStack Query 5  |
| 스타일           | Tailwind CSS 4, shadcn/ui(Base UI)  |
| PDF, ZIP         | `pdf-lib`, `fflate`                 |
| 테스트           | Vitest, Testing Library, Playwright |
| 린트, 포맷       | oxlint, Prettier                    |
| 배포             | Vercel                              |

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
- [안드로이드 앱 설치 가이드](docs/guide/android-install.md)
- 폴더 구조와 코드 규칙: [docs/spec/architecture.md](docs/spec/architecture.md)

## 라이선스

GPL-3.0-or-later. 전문은 [LICENSE](LICENSE), 의존성별 라이선스는 [docs/spec/stack.md](docs/spec/stack.md#버전).
