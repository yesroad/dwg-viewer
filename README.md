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
