# 검증 로그 — AI 취재노트 (GenRank.com 공모전 2027 · 개발 트랙)

검증일: **2026-12-21(월)** · 환경: Node.js 24.24.0, npm 11.21.3, Next.js 16.5.3 (Turbopack), React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.5 · 헤드리스 Chromium(playwright-core 1.55) · GenRank.com API v2.11.2 (`2026-52주` · Methodology 7.2)

> 비밀값은 모두 vault 이름 `GENRANK_API_KEY`로만 셸에 주입했으며, 이 문서·저장소·스냅샷 어디에도 키 원문이 없습니다.

## v7.0 「70점대 돌파 전면 업그레이드」 검증 — 2026-12-24

대표님 지시: “그럼 70점대 이상 받도록 다시 수정해. 자체 평가로도 맥스가 68점이면 문제가 커”. 1차 예선 감점표 8항목을 기준으로 다섯 가지를 넣었다: ① 고친 초안 실시간 빨간펜 재첨삭(X→O) ② 파생 지표 3종(요약 줄 1줄 칩 + 펼침 시각 카드) ③ `.ics` 리마인더·리포트 `.md`·공유 URL·수첩 지난 열람 배지 ④ 교정지 안 슬림 `/api/audit` 진입점 ⑤ 브랜드별 동적 `og:image`(`/api/og`)·`JSON-LD`.

환경: Node.js 24.24.0, Next.js 16.5.3 (Turbopack), React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.5 · 헤드리스 Chromium 140 (Playwright 1.55) · `next start -p 3123`, `GENRANK_API_KEY` 없이 저장된 2026-52주 스냅샷 모드 · 실행 스크립트 `scripts/shoot-v7.mjs` · `scripts/verify-v7-errors.mjs` · 결과 원문 `docs/screenshots-v7/verify-log.txt`, `docs/screenshots-v7/verify-errors-log.txt` · 자체 재채점 `docs/SELF_AUDIT_V7.md`

| 항목 | 결과 |
|---|---|
| `npm run typecheck` | 통과 (오류 0) |
| `npm test` | **67 / 67 통과** — 기존 50 + v7 신규 17 (`derived`·`draftcheck`·`ics`(리포트 .md 포함)·`v7`) |
| `npm run build` | 통과 — `/`, `/api/search`, `/api/audit`, `/api/compare`, `/api/og`, `/note/[id]`, `/industry/[key]`, `/opengraph-image`, `/robots.txt`, `/sitemap.xml` |
| 동적 OG `/api/og` | 유디치과 200 `image/png` 63,904B · 서울대 71,481B · 미지 브랜드 폴백 71,920B · 모두 1200×630 · 한글 글리프 정상(KS X 1001 서브셋 1.48MB 런타임 로드) · 증빙 `07-og-brand-udi.png` |
| 홈 기본 OG | `/opengraph-image` 200 `image/png` 75,305B · `<meta property="og:image">` 절대 URL 확인 |
| JSON-LD | `script[type="application/ld+json"]` 1개 — `@graph` `WebApplication` + `SoftwareApplication` (`app/layout.tsx:49`) |
| 공유 URL | `/?brand=유디치과&q=health-dental-best-wisdom-tooth` → 해당 질문 교정지(`사랑니 발치 잘하는 치과 추천해 줘`)·질문 선택 일치·동적 `og:image`·넘침 0 |
| `?tab=audit` | `/note/{id}?demo=1&tab=audit` 현장검증 탭 바로 열림 · 교정지 슬림 진단의 `전체 진단 열기` → 탭 전환(`note.openAuditFromSheet: true`) |
| 초안 충족도 X→O | 유디치과 기본 질문: 자동 초안 `2/5`(브랜드명·네트워크) → `합리적인`·`goodhosrank.com`·대괄호 4개 채움 → `초안 충족도: 2/5 → 5/5` · 동그라미 체크 획 10개 · 자리표시자 0개 |
| 수첩 배지 | 첫 방문 `수첩 첫 기록 저장됨 · 2위 · 언급 32/104회 · 충족도 2/5` → 새로고침 후 `지난 열람과 같음 · 충족도 5/5` → 본문을 줄이면 `수첩 지난 열람 대비 · 충족도 5/5→2/5` → 다시 채우면 `같음` |
| 파생 지표 | 칩 `일관성 100 · 출처 쟁탈 5곳 · 주간 변동 없음(2위)` · 카드: 일관성 100/100(식 공개) · 출처 쟁탈 `goodhosrank.com 10회` 등 TOP 3 + `서울대학교치과병원 GenRank 원문 ↗` · 주간 `지난주와 같은 2위 · 4주 평균 2.25위` + 스파크라인 + `4주 포함률 30.8%(4주 합산)` |
| 교정지 안 URL 진단 | `https://example.com` 실시간 실측 `9점 · D` → `보강 후 63점 (+54)` · 통과 2 · 누락 16 · 누락 3건 요약 · `04-url-audit-redpen.png` |
| 내보내기 | 공유 URL 클립보드 일치(`?brand=유디치과&q=dental-network-brands-affordable`) · `.md` 3,284자(초안 충족도 5/5·편집 본문 포함) · `.ics` 963자 `DTSTART:20261226T150000Z` · `RRULE:FREQ=WEEKLY` · `SUMMARY:AI 취재노트 새 발행호 확인 — 유디치과` |
| 오류 4상태 (mock 업서버) | 키 없음 `MISSING_KEY` + 스냅샷 폴백 · 429 `RATE_LIMITED` + `약 12초 뒤` + 검색 폴백 · 타임아웃(9.0초) `TIMEOUT` · 검색 결과 없음 “찾지 못했습니다” + 업종 지도 링크 — `hardFails 0`, 콘솔 오류 0 · 증빙 `08`~`11` |
| 모바일 390×844 | 빨간펜(동그라미 6·메모 6) · 고친 초안 · 원본 모두 가로 넘침 0 · 파생 칩 표시 · 금지 문구·이모지 0 · `05-mobile.png` |
| `prefers-reduced-motion` | 획 즉시 완성(dashoffset 0)·메모 opacity 1 |
| 콘솔 오류 · 실패 요청 | **0 · 0** |
| 금지 문구·직역투·이모지 | 렌더 0건 · `app/ components/ lib/` grep 0건 · README 0건 |
| 비밀값 | `GENRANK_API_KEY` 클라이언트 번들(`.next/static`) grep 0건 · mock 검증은 더미 키 `mock-key-for-local-test` 사용 |
| 스크린샷 | `docs/screenshots-v7/` 필수 6장(`01`~`06`) + before/after 원본(`02b`·`02c`) + OG 3장(`07`) + 오류 4장(`08`~`11`) + `demo-report.md`·`demo-reminder.ics` + 로그 2개 |
| 자체 재채점 | v4 35.8 → **v7 중심 추정 72.5 / 80** (보수 67.7 ~ 낙관 76.8) — `docs/SELF_AUDIT_V7.md` |

---

## v6.3 「빨간펜 손맛 리파인」 검증 — 2026-12-24

대표님 피드백: “좀 더 잘 고쳐봐 어색한데?”. v6.2 데모 GIF(`docs/screenshots-v6-2/redpen-motion-demo.gif`)에서 16프레임을 추출해 눈으로 확인한 뒤 아래를 고쳤다(새 dependency 없음).

- **프레임에서 본 것**: ① 타원이 `유디치과와`의 `와`·`유디치과부터`의 `부`·`준오헤어가`의 `가`를 뚫고 지나감 — 타원 상자 `left:-0.45em; width:calc(100%+0.95em)`에 줄 높이(1.85) 기준 높이 → 실측: SVG 끝 789.4px가 다음 글자 박스 787.6px 안으로 1.8px 침범. ② 대칭 타원이 오른쪽 중간에서 시작해 위에서 닫힘, 기울기·overshoot 없음. ③ 6장 전부 95ms 등간격으로 1.1초에 몰아 그림(화면 밖 3장 포함). ④ 메모는 획 종료 뒤 +180ms에 따로 등장. ⑤ `고친 초안` 클릭 시 패널이 1,590px → 335px로 순간 점프. ⑥ GIF 12.5fps(80~90ms)라 0.55s 획이 6~7프레임뿐이고, 1440×1000을 1024×712로 줄여 찍어 글자가 7px 수준.
- **코드**: `components/redpen/PenMarks.tsx`(동그라미 path 를 왼쪽 위 시작 반시계 + overshoot 꼬리로 재작성, 취소선·밑줄·누락 바 획 다듬음, `tilt` prop), `components/redpen/RedPenDesk.tsx`(140ms 리듬·70% 메모 타이밍·IntersectionObserver 잠금/해제·높이 잠금 전환), `app/globals.css`(`--pen-ease: cubic-bezier(0.32, 0.72, 0, 1)`, `.pen-marked` 여백·높이 재조정, `pen-pending` 잠금 규칙, 메모 `translateX(4px)+scale(0.97)`).

환경: Node.js 24.24.0, Next.js 16.5.3 (Turbopack), React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.5 · 헤드리스 Chromium 140 (Playwright 1.55) · `next start -p 3123`, `GENRANK_API_KEY` 없이 저장된 2026-52주 스냅샷 모드 · 실행 스크립트 `scripts/shoot-v6-3.mjs` · 데모 녹화 `scripts/record-v6-3-gif.mjs` · 결과 원문 `docs/screenshots-v6-3/verify-log.txt`

| 항목 | 결과 |
|---|---|
| `npm run typecheck` | 통과 (오류 0) |
| `npm test` | **50 / 50 통과** (기존 그대로) |
| `npm run build` | 통과 — 라우트 전부 |
| 드로잉 리듬 | 상위 3장 `0 → 140 → 280ms` · 동그라미 `560ms` · 밑줄 `360ms` · 취소선 `380ms` · 누락 바 `480ms` · 이징 `cubic-bezier(0.32, 0.72, 0, 1)` · 상위 3장 최장 `840ms` |
| 화면 밖 잠금 | 초기 드러남 3장 / 잠금 3장(`animationName: none`, dashoffset 1, 메모 opacity 0) |
| 스크롤 진입 | `scrollTo(0,500)` 즉시 → 3·4번 카드 `0 → 140ms`로 깨고 5번은 잠금. 맨 아래에서 6장 모두 드러나 메모 6개 |
| 메모 타이밍 | 획의 70% — 메모 지연 `392 / 532 / 672ms`(= 카드 지연 + 0.56s×0.7) · `pen-note-in 0.3s` |
| 실제 진행(rAF) | 71샘플 · 중간 상태 32프레임 · `liveDuration 667ms` |
| 드로잉 도중(320ms) | 오프셋 1번 0.03 / 2번 0.13 / 3번 0.82 / 잠긴 3장 1 그대로 · 메모 전부 opacity 0 |
| 메모 등장 모션 | noteDelay+110ms 시점 opacity 0.900 · scale 0.997 · translateX 0.40px |
| 타이포 여유(실측) | 타원 스트로크 외곽 790.1px vs 다음 글자 `와` 박스 왼쪽 791.2px(박스 밖 1.1px) · v6.2는 SVG 끝 789.4px가 박스 787.6px 안으로 1.8px · `pen-marked` 여백 0.24em |
| 줄바꿈 | 준오헤어 문단 높이 redpen/original 동일 `[167,167,167,139,167,167]` |
| 브랜드 전환(서울대) | 패널 remount(`old 0`) · running 6 · 마크 `strike 1 + circle 1` · 누락 바 2 · 화면 안 3장만 드러남 · 잠긴 메모 0 · `pen-panel-in 0.22s` |
| 질문 전환(서울대 사랑니·4주 통계) | `old 0` · running 16 · 누락 바 5 · 마크 0 · `4주 통계 · AI 6곳 중 1곳 언급` |
| 유디치과 사랑니(원문 0/6) | 취소선 3 · 누락 바 6 |
| 준오헤어(낮은 순위) | 밑줄 2 · 동그라미 2 |
| 3단 스위치 인디케이터 | `transform 0.3s cubic-bezier(0.32, 0.72, 0, 1)` · 배경 `rgb(184, 50, 39)` · 원본 `388.0..609.3` · 빨간펜 `609.3..830.7` · 초안 `830.7..1052.0`(버튼 경계와 1.2px 이내) |
| 높이 안정화 | 고친 초안 클릭: 첫 샘플 1,590px → 0.34s에 307px(39 rAF 샘플 중 22단계 높이·푸터 22단계) → 종료 후 `style.height` 제거, wrap 301.3px = inner 301.3px |
| 원본 → 빨간펜 복귀 | 301px → 1,485px로 늘며 재실행 · 위 3장만 드러남 · 잠긴 메모 0 · 종료 후 초기 1,590px 복귀 |
| 문장 복사 피드백 | `복사됨 — 붙여넣으세요` + 체크 획 `pen-stroke-draw 0.38s` · 클립보드 일치 · 2.3초 뒤 `문장 복사` 복귀 |
| `prefers-reduced-motion` | 잠긴 카드 포함 획 `animation: none`·dashoffset 0 · 메모 opacity 1 · 패널 opacity 1 · 인디케이터 transition 0s · 높이 잠금 없음(`style.height` 빈 값) |
| 상세 `/note/{유디치과}?demo=1` | 빨간펜 첨삭기 안에서도 드로잉 재실행(marks 6) · 넘침 0 |
| 모바일 390×844 | 동그라미 6 · 드러남 2 / 잠금 4 · 넘침 0 · 금지 문구·이모지 0 |
| 가로 넘침 | 데스크톱 1440×1000 · 모바일 390×844 전 모드 **0** |
| 콘솔 오류 · 실패 요청 | **0 · 0** |
| 금지 문구·이모지 | 렌더 화면 **0건** · 소스 grep **0건** · `꼽았다`/`언급한` 유지 |
| 데모 GIF | `docs/screenshots-v6-3/redpen-motion-demo.gif` · 720×500 · **20fps**(전 프레임 50ms) · 6.2초 · 124프레임 · 2,512,311B (2.40MB) |
| 스크린샷 | `docs/screenshots-v6-3/` 11장 + `frames/` 연속 프레임 10장 + `verify-log.txt` |

---

## v6.2 「빨간펜 드로잉 모션」 검증 — 2026-12-24

대표님 요청: “뭔가 애니메이션? 이나 동적으로 보이는 그런 효과가 있으면 좋겠어 너무 밋밋하지 않아??”. 새 dependency 없이 **순수 CSS keyframes + SVG `stroke-dasharray/stroke-dashoffset`**만으로 빨간펜 드로잉(동그라미·밑줄·취소선·누락 바)·카드별 시차·전환 재실행·3단 스위치 슬라이딩 인디케이터·패널 전환·복사 피드백을 추가했다(네온·글로우·바운스·패럴랙스 없음).

환경: Node.js 24.24.0, Next.js 16.5.3 (Turbopack), React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.5 · 헤드리스 Chromium 140 (Playwright 1.55) · `next start -p 3123`, `GENRANK_API_KEY` 없이 저장된 2026-52주 스냅샷 모드 · 실행 스크립트 `scripts/shoot-v6-2.mjs` · 데모 녹화 `scripts/record-v6-2-gif.mjs` · 결과 원문 `docs/screenshots-v6-2/verify-log.txt`

| 항목 | 결과 |
|---|---|
| `npm run typecheck` | 통과 (오류 0) |
| `npm test` | **50 / 50 통과** (기존 그대로) |
| `npm run build` | 통과 — `/`, `/api/search`, `/api/audit`, `/api/compare`, `/note/[id]`, `/industry/[key]`, `/opengraph-image`, `/robots.txt`, `/sitemap.xml`, `/icon.svg`, `/_not-found` |
| 빨간펜 타임라인 | 동그라미 `550ms` · 밑줄 `380ms` · 취소선 `420ms` · 누락 바 `500ms` · 시차 `95ms`(60,155,250,345,440,535ms) · 최장 종료 `1085ms` ≤ 1100ms · 이징 `cubic-bezier(0.22, 1, 0.36, 1)` · 메모 `+180ms` 뒤(790…1265ms) |
| 실제 진행(rAF 샘플) | 첫 획 `76ms` → 완료 `1065ms`, 중간 상태 43프레임 포착 (`liveDuration 989ms`) |
| 드로잉 도중 프레임(320ms) | 동그라미 일부만 그려짐(오프셋 0.05 / 0.17 / 0.51 / 1 / 1 / 1) · 메모 opacity 0 |
| 메모 등장 모션 | noteDelay+120ms 시점 opacity 0.884 · translateX 0.70px (6px→0) |
| 브랜드 전환(서울대학교치과병원) | 패널 remount(`old 0`) · running 11 · 마크 `strike 1 + circle 1` · 누락 바 2 · 메모 초기 opacity 0 |
| 질문 전환(서울대 사랑니·4주 통계) | `old 0` · running 16 · 누락 바 5 · 메모 초기 opacity 0 · `4주 통계 · AI 6곳 중 1곳 언급` |
| 유디치과 사랑니(원문 0/6) | 취소선 3 · 누락 바 6 · `AI 6곳 중 0곳 언급 · 전부 누락` |
| 준오헤어(낮은 순위 언급) | 밑줄 2 · 동그라미 2 |
| 3단 스위치 | 인디케이터 `transform 0.26s cubic-bezier(0.22, 1, 0.36, 1)` · 원본(0) → 고친 초안(2) 중간 슬라이드 `tx 378px`, 최종 `442.7px`(= 2×221.3) · 배경 `rgb(184, 50, 39)` |
| 패널 전환 | `pen-panel-in 0.24s` · 초기 opacity 0 → 1 · `translateY 6px → 0` |
| 문장 복사 피드백 | `복사됨 — 붙여넣으세요` + 체크 획 `pen-stroke-draw 0.38s` · 클립보드 일치 · 2.3초 뒤 `문장 복사` 복귀 |
| `prefers-reduced-motion` | 획 `animation: none`·dashoffset 0 · 메모 opacity 1 · 패널 opacity 1 · 인디케이터 transition 0s · 우리 모션 running 0 |
| 상세 `/note/{유디치과}?demo=1` | 빨간펜 첨삭기 안에서도 동그라미 6개 드로잉 재실행 · 넘침 0 |
| 가로 넘침 | 데스크톱 1440×1000 · 모바일 390×844 전 모드 **0** |
| 콘솔 오류 · 페이지 오류 · 실패 요청 | **0 · 0 · 0** |
| 금지 문구·이모지 | 렌더 화면 **0건** · 소스(`app/ components/ lib/`) grep **0건** |
| 데모 GIF | `docs/screenshots-v6-2/redpen-motion-demo.gif` · 720×500 · 12fps · 7.33초 · 1,812,911B (1.81MB) |
| 스크린샷 | `docs/screenshots-v6-2/` 10장 (`01-home-redpen-mid-draw.png` 드로잉 도중 · `02-home-redpen-settled.png` 완료 상태 포함) + `verify-log.txt` |

---

## v6.1 「빨간펜 한 장에 시선 집중」 미니멀 리디자인 검증 — 2026-12-24

대표님 피드백: “아직 부족해. 사람이 볼 때 시선이 이것저것 너무 많아서 분산되잖아? 진짜 필요한것만 딱 뽑아서 볼 수 있도록 다시 디자인 해봐. 너무 난잡해”. v6의 데이터 정확성·발견 엔진·`localStorage` 교정수첩·딥링크·OG 이미지·테스트 50개·금지 문구 0건은 그대로 보존하고, 첫 화면의 7층을 **3덩어리**로 덜어냈다.

환경: Node.js 24.24.0, Next.js 16.5.3 (Turbopack), React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.5 · 헤드리스 Chromium 140 (Playwright 1.55) · `next start -p 3123`, `GENRANK_API_KEY` 없이 저장된 2026-52주 스냅샷 모드 · 실행 스크립트 `scripts/shoot-v6-1.mjs` · 합성 `scripts/compose-v6-1.py` · 결과 원문 `docs/screenshots-v6-1/verify-log.txt`

| 항목 | 결과 |
|---|---|
| `npm run typecheck` | 통과 (오류 0) |
| `npm test` | **50 / 50 통과** (기존 그대로) |
| `npm run build` | 통과 — `/`, `/api/search`, `/api/audit`, `/api/compare`, `/note/[id]`, `/industry/[key]`, `/opengraph-image`, `/robots.txt`, `/sitemap.xml`, `/icon.svg`, `/_not-found` |
| 상단 헤더 | 50px 한 줄 — 로고 · 컴팩트 검색 · 라이트/다크만. 업종 취재지도 · 편집국 소개 · GenRank.com · 에디션 표기는 푸터/접힌 지면 안내로 이동 |
| 브랜드·질문 바 | 브랜드 4개(순위 배지·`교정지 인쇄대` 라벨 제거) + 질문 드롭다운 하나. 2줄 질문 칩 뭉치 제거 |
| 3단 스위치 | `원본 | 빨간펜 | 고친 초안` 한 단어씩. 탭 안 부제·하단 설명 문장 제거 |
| 한 줄 요약 | 유디치과 기본 `AI 6곳 중 6곳 언급 · 6곳 모두 1위` · 서울대 `AI 6곳 중 4곳 언급 · Claude·네이버 AI 브리핑 누락 · 1위 진술 2갈래` · 사랑니 발치 `AI 6곳 중 0곳 언급 · 전부 누락 · 1위 진술 4갈래` |
| 콜아웃 3박스 | 제거. `근거 더 보기`를 펼치면 `6곳 모두 유디치과를 1위로 불렀다 — 근거 있음` · `취재원 30곳 분산 — HHI 532` · `1위 서울대학교치과병원만 인용받은 사각지대 5곳` · `4주 언급률 80.8%` · 브랜드 순위 근거 노출 |
| 줄별 칩 | `부른 브랜드` · `인용` · `4주 언급`은 줄마다 `출처·순위 보기` `<details>`로 기본 숨김. 첫 화면에는 원문 + 손그림 빨간펜 동그라미 + 우측 한 줄 메모만 |
| 첫 화면 빨간펜 노출 | 데스크톱 1440×1000 첫 동그라미 `bottom 392px` · 모바일 390×844 `bottom 454px` (스크롤 없이 보임) · 빨간펜 획 SVG 15개 |
| ③ 고친 초안 | FAQ 문장 1박스 + `문장 복사` + `교정수첩에 저장`. 복사 클립보드 일치 · `localStorage['ai-chwijae-note:notebook:v1']`의 `redpen:dental-network-brands-affordable` 저장 · 버튼 `교정수첩에 저장됨` · 수첩 바 즉시 반영 · 근거는 `근거 더 보기`로 접힘 |
| 헤더 검색 | `유디` 입력 → 드롭다운에 `유디치과` → 클릭 → `/note/{유디치과}` 이동 · 모바일은 헤더 아래 전체 폭 오버레이 |
| 상세 `/note/{유디치과}?demo=1` | 얇은 머리말(h1 34px) · 첫 탭 `빨간펜 첨삭기` · 질문 드롭다운 · 기존 6개 지면 순회 정상 · 딥링크 `/ko-kr/e/유디치과` · `/ko-kr/q/dental-network-brands-affordable` |
| 가로 넘침 · 10px 미만 글자 | 데스크톱 1440×1000 · 모바일 390×844 전부 **0 · 0** |
| 콘솔 오류 · 페이지 오류 · 실패 요청 | **0 · 0 · 0** |
| 금지 문구·이모지 | 소스(`app/ components/ lib/`) grep **0건** · 렌더 화면 텍스트 **0건** |
| 라우트 스모크 | `/industry/services-health-dental?demo=1` 200 · `/note/not-a-real-id` 200(오류 패널) |
| OG 이미지 | 1200×630 `image/png` 75,305B (v6 그대로) |
| v6.1 스크린샷 | `docs/screenshots-v6-1/` 13장 (`00-before-after-redpen-desktop.png` v6↔v6.1 나란히 비교 포함) |

---

## v6 「AI 답변 빨간펜 첨삭기 (Red-Pen Proofreader)」 검증 — 2026-12-24

환경: Node.js 24.24.0, Next.js 16.5.3 (Turbopack), React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.5 · 헤드리스 Chromium 140 (Playwright 1.55) · `next start -p 3123`, `GENRANK_API_KEY` 없이 저장된 2026-52주 스냅샷 모드 · 실행 스크립트 `scripts/shoot-v6.mjs` · 결과 원문 `docs/screenshots-v6/verify-log.txt`

| 항목 | 결과 |
|---|---|
| `npm run typecheck` | 통과 (오류 0) |
| `npm test` | **50 / 50 통과** — 기존 38 + `tests/redpen.test.ts` 12 (실제 시드 응답으로 계산한 첨삭 마크·초안·수첩 저장 검증) |
| `npm run build` | 통과 — `/`, `/api/search`, `/api/audit`, `/api/compare`, `/note/[id]`, `/industry/[key]`, `/opengraph-image`, `/robots.txt`, `/sitemap.xml`, `/icon.svg`, `/_not-found` |
| 홈 `/` | 200 · `h1=AI 답변에 빨간펜을 대다` · 기본 ② 빨간펜 첨삭 · 빨간펜 획 SVG 15개 · `출처: GenRank.com` · `2026-52주 (2026.12.20)` · `Methodology 7.2` · `다음 에디션 2026.12.27 · v7.3` · 콘솔 오류 0 · 실패 요청 0 |
| ① 원본 응답 | 실제 시드 `response_text` 발췌(마크다운만 정리) + AI가 부른 브랜드·순위 + 인용 도메인 6줄 |
| ② 빨간펜 첨삭 | 유디치과 기본 질문: `6곳 모두 유디치과를 1위로 불렀다 — 근거 있음` · `취재원 30곳 분산 — HHI 532` · `1위 서울대학교치과병원만 인용받은 사각지대 5곳` · 원문 속 `유디치과`에 손그림 타원 |
| 질문 칩 전환 | `사랑니 발치 잘하는 치과 추천해 줘`(0/6) → `6곳 모두 유디치과 누락 — 0/6` · `유디치과 누락 — 1위 서울대학교치과병원` · `AI마다 1위가 4갈래 — 진술 불일치` · `디지털 임플란트로 유명한 치과 어디야?`(1/6, 4주 통계 시트) |
| 브랜드 탭 전환 | `서울대학교치과병원` → `6곳 중 4곳만 불렀다 — Claude · 네이버 AI 브리핑 누락` · `AI마다 1위가 2갈래 — 진술 불일치` · Claude 줄 `1위 연세대학교 치과대학병원` |
| ③ 고친 후 초안 | `Q. 합리적인 가격의 네트워크 치과 브랜드는? / A. 유디치과는 … [주소]·[영업·진료 시간]·[대표 항목과 가격] …` · `문장 복사` → 클립보드 일치 · `교정수첩에 저장` → `localStorage['ai-chwijae-note:notebook:v1']`의 `redpen:dental-network-brands-affordable` 저장 · 홈 수첩 바 즉시 반영 |
| 상세 `/note/{유디치과}?demo=1` | 200 · 첫 탭 `빨간펜 첨삭기` · 탭 13개(빨간펜·1면·교차취재·1:1 대조·취재원·교정지·현장검증) · 기존 6개 지면 순회 정상 · 딥링크 `https://www.genrank.com/ko-kr/e/%EC%9C%A0%EB%94%94%EC%B9%98%EA%B3%BC` · `…/q/dental-network-brands-affordable` |
| 가로 넘침 · 10px 미만 글자 | 데스크톱 1440×1000 · 모바일 390×844 (홈 ②·③·질문 전환 / 상세) 전부 **0 · 0** |
| 콘솔 오류 · 페이지 오류 · 실패 요청 | **0 · 0 · 0** |
| 라우트 스모크 | `/` · 데모 노트 4곳 · 업종 3곳 · `/note/not-a-real-id` · `/sitemap.xml` · `/robots.txt` · `/opengraph-image` 모두 200, 임의 경로 404 |
| OG 이미지 v6 | 1200×630 `image/png` 75,305B · `AI 답변에 빨간펜을 대다` + 빨간펜 타원 (Noto Serif KR 142자 서브셋) |
| 금지 문구·이모지 | `app/ components/ lib/` grep 0건 (`한눈에 보기`·`인사이트`·`AI 코파일럿`·`대시보드`·이모지 없음) |
| v6 스크린샷 | `docs/screenshots-v6/` 9장 (`00-home-compare-3modes.png` 합성 포함) |

---

## 1. 정적 검사 · 단위 테스트

| 명령 | 결과 |
|---|---|
| `npx tsc --noEmit` (+ `--noUnusedLocals --noUnusedParameters`) | 통과(오류 0, 미사용 코드 0) |
| `npm run build` | 통과 — 라우트 `/`, `/api/search`, `/note/[id]`, `/industry/[key]`, `/icon.svg`, `/_not-found` |
| `npm test` | **10 / 10 통과** (`tests/format.test.ts` 5, `tests/rules.test.ts` 5) |
| 저장소 키 검사 | 키 원문 없음(`grk_` 원문 0건, `.env*`·`.cache/` gitignore). `prefetch-seed.ts`가 시드 복사 전에 키 문자열 포함 시 중단 |

단위 테스트가 고정하는 것:

- 주차 라벨: `2026-12-20 → 2026-52주`, `2026-12-13 → 2026-51주`, `2025-12-28 → 2026-01주` (일요일 시작 주 → 그 안의 월요일이 속한 ISO 주 번호, GenRank 표기와 일치)
- 조사 처리(을/를·이/가·와/과·으로/로), 퍼센트·날짜·자르기
- 캐시 키 정규화(쿼리 순서·undefined 무시), 해시 길이, 신선도 분류(live/cache/snapshot/stale/mixed)
- 규칙 엔진: 언급 상태 3카드(출처 공백 → 최다 인용 채널 → 질문 방어), 서피스 공백 카드, 질문 증인(부른 AI vs 안 부른 AI), 미언급 상태 3카드(첫 등록·첫 페이지·첫 질문), 집계 함수

## 2. 주간 스냅샷 수집 (`npm run prefetch:seed`)

`GENRANK_API_KEY` 주입 + `GENRANK_MIN_INTERVAL_MS=2100`(30회/분 한도 아래로 간격 강제). 실행 결과:

```
edition 2026-52주 (2026-12-20) · methodology 7.2 · categories 622
brand 유디치과: category=services-health-dental rank=2 actions=[source-gap, channel, question-witness] questions=1 citations=ok freshness=live
brand 서울대학교치과병원: category=services-health-dental rank=1 actions=[channel, question-witness, citation-pages] questions=2 citations=ok freshness=live
brand 준오헤어: category=services-beauty-hair rank=1 actions=[channel, question-witness, citation-pages] questions=2 citations=ok freshness=live
brand 컴포즈커피: category=places-cafes rank=1 actions=[channel, question-witness, citation-pages] questions=2 citations=ok freshness=live
industry 치과 (services-health-dental): brands=216 questions=12 top=health-dental-best-wisdom-tooth
industry 미용실 (services-beauty-hair): brands=411 questions=10 top=beauty-hair-best-barber-shop
industry 카페 및 베이커리 (places-cafes): brands=361 questions=8 top=cafes-best-general
seed written: 41 responses, 1208 KB -> data/seed/responses
```

## 3. 키 없는 스냅샷 모드 (배포 기본 상태와 동일 조건)

`next start`를 `GENRANK_API_KEY` 없이, 빈 `GENRANK_CACHE_DIR`로 띄워 확인.

| 경로 | HTTP | 확인 문구(발췌) |
|---|---|---|
| `/` | 200 | “AI가 우리 가게를 부를 때”, 데모 버튼 4개, 업종 3개, `출처: GenRank.com`, `2026-52주`, `Methodology 7.2`, “측정 완료 · 질문 2,938개 × 6개 AI” |
| `/note/{유디치과}?demo=1` | 200 | “저장된 주간 스냅샷으로 열었습니다 · GenRank.com API 호출 없음”, ①~⑥ 전 섹션, 카드 3장(출처 공백·최다 인용 채널·질문 방어) |
| `/note/{서울대학교치과병원}?demo=1` | 200 | “우리가 1위입니다 — 2위 유디치과와 비교”, “질문 증인”, hira.or.kr 채널 카드 |
| `/note/{준오헤어}?demo=1` | 200 | “우리가 1위입니다 — 2위 리안헤어와 비교” |
| `/note/{컴포즈커피}?demo=1` | 200 | “우리가 1위입니다 — 2위 투썸과 비교” |
| `/note/{유디치과}?demo=1&category=services-health-implant` | 200 | 임플란트 편(업종 탭 전환, `출처: GenRank.com`) |
| `/industry/services-health-dental?demo=1` | 200 | 순위 Top 10·언급 매트릭스·인용 출처 지도·질문·대표 질문 실제 답변 |
| `/industry/services-beauty-hair?demo=1`, `/industry/places-cafes?demo=1` | 200 | 각 업종 |
| `/note/{리안헤어}`(데모 아님, 키 없음) | 200 | 스냅샷된 업종 데이터로 리포트(신선도 라벨 = 스냅샷) |
| `/note/{없는 id}`(키 없음) | 200 | 오류 패널 `MISSING_KEY` — “서버에 GenRank.com API 키가 설정되지 않았습니다” + 다시 시도·홈 |
| `/industry/does-not-exist-key`(키 없음) | 200 | 오류 패널 `MISSING_KEY` |
| `/api/search?q=유디치과` (키 없음) | 200 | `mode: fallback`, `entities: [유디치과]`(“저장된 스냅샷으로 열기”), `error.code: MISSING_KEY` |
| `/api/search?q=가나다라마바` (키 없음) | 200 | `mode: error`, `entities: []`, `error.code: MISSING_KEY` |
| `/this-route-does-not-exist` | 404 | 커스텀 404 (“그 페이지는 노트에 없습니다”) |

추가: 검색창 드롭다운에서 `유디` 입력 → 폴백 안내와 함께 유디치과 후보 표시 → 클릭 → `/note/42b4…` 이동·`h1=유디치과` 렌더 확인(헤드리스 Chromium).

## 4. 키를 주입한 실시간 API 모드

`next start` + `GENRANK_API_KEY` + 빈 캐시로 확인.

| 단계 | 결과 |
|---|---|
| `/` 첫 요청 | 200 · 캐시 파일 2개 생성(`/methodology`, `/runs?weeks=2`) · “측정 완료” 표시 |
| `/api/search?q=리안헤어` | `mode: live` · 8건 반환(리안헤어 73/186회, 지점 7곳) · `matchKind` 표시 |
| `/note/{리안헤어}` 첫 요청(실시간) | 200 · **1.53초** · 캐시 파일 2 → 13개(+11) · 신선도 “GenRank.com API에서 방금 받았습니다” · 카드 3장(최다 인용 채널 youtube.com — 우리 13회 vs 1위 16회 / 질문 방어 / 인용된 페이지) |
| `/note/{리안헤어}` 두 번째 요청 | 200 · **0.03초** · 캐시 파일 13개 그대로(호출 0) · “서버 캐시에서 읽었습니다” |
| `/industry/services-health-dental`(실시간) | 200 · 0.70초 · 캐시 13 → 18개(+5) · “GenRank.com API에서 방금 받았습니다” |
| `/note/{유디치과}?demo=1` (키가 있어도) | 200 · 0.03초 · 캐시 파일 18개 그대로(호출 0) · “저장된 주간 스냅샷으로 열었습니다” · “데모 · 저장된 2026-52주 스냅샷” 배지 |
| `/note/{없는 UUID}` (키 있음) | 200 · 오류 패널 `NOT_FOUND` · “요청한 데이터를 GenRank.com 지수에서 찾지 못했습니다” + 다시 시도 |
| `/api/search?q=zzqqxxyywwvv` | `mode: live` · `entities: []` · 오류 없음 |
| `/note/{리안헤어 계양구청점}` (업종 미분류) | 200 · 0.91초 · “업종 미분류 · 아직 리안헤어 계양구청점에 순위가 매겨진 업종이 없습니다” + 업종 지도 바로가기 3개 · 캐시 4개(`overview`, `categories`, `methodology`, `runs`) · 주차 라벨은 최신 런(2026-52주)에서 보완 |

실측 API 호출: 이 테스트 동안 검색 2 + 노트 11 + 업종 5 + 404 1 + 업종 미분류 1 + 홈 2 ≈ 22회. 같은 날 오전 등록·조사·시드 수집을 합친 사용량은 **101/1,000(일) · 100/10,000(월)** (`X-Quota-Remaining: 899`).

## 5. “아직 안 불리는 가게” 상태 검증

실제 0회 브랜드의 공개 응답은 없어서(업종이 붙은 브랜드는 최소 1회 언급), 유디치과의 스냅샷 `overview`만 `mentions_4w=0, questions=[]`로 바꾼 **검증용 사본**(`GENRANK_SEED_DIR=/workspace/tmp/zero-seed/responses`, 저장소 밖)으로 렌더 확인:

- 200 · “아직 AI 답변에 이름이 없습니다” 배너(같은 업종 1위 서울대학교치과병원과 인용처 안내)
- ⑥ 이번 주 고칠 페이지 3장: **첫 등록**(포털·블로그 유형 — ‘기타’ 제외한 실행 가능 유형 우선), **첫 페이지**(blog.naver.com 6건 + 예시 페이지), **첫 질문**(‘사랑니 발치 잘하는 치과 추천해 줘’)
- 같은 업종 순위 Top 10 표, ④ 인용 출처 지도, ⑤ 질문 미리보기 + 대표 질문 실제 답변
- 콘솔 오류 0 · 가로 넘침 없음

## 6. 헤드리스 Chromium 화면 검증 (1440×1000 / 390×844)

| 페이지 | HTTP | 가로 넘침 | 10px 미만 글자 | 콘솔/페이지 오류 |
|---|---|---|---|---|
| `/` 데스크톱 | 200 | 없음 | — | 0 / 0 |
| `/note/{유디치과}?demo=1` 데스크톱 | 200 | 없음 | — | 0 / 0 |
| `/note/{서울대학교치과병원}?demo=1` 데스크톱 | 200 | — | — | 0 / 0 |
| `/industry/services-health-dental?demo=1` 데스크톱 | 200 | — | — | 0 / 0 |
| `/` 모바일 390px | 200 | 없음 | 0 | 0 / 0 |
| `/note/{유디치과}?demo=1` 모바일 390px | 200 | 없음 | 0 | 0 / 0 |
| `/industry/services-health-dental?demo=1` 모바일 390px | 200 | 없음 | 0 | 0 / 0 |
| 검색 `유디` → 첫 후보 클릭 → 노트 이동 | 200 | — | — | 0 / 0 |

스크린샷은 `docs/screenshots/`에 저장(README 참조). 인쇄용 CSS(`@media print`, `PrintButton`)로 브라우저 인쇄·PDF 저장 시 헤더·버튼이 빠지고 카드가 쪽 경계에서 쪼개지지 않도록 했습니다.

## 7. 실제 데이터 대조(스냅샷이 API 응답과 일치하는지 표본 확인)

| 값 | 화면 표시 | GenRank.com API/사이트 |
|---|---|---|
| 유디치과 치과 순위 | 2위 / 216곳 · 89.0점 | `/categories/services-health-dental/rankings` rank 2, score 89.0372, total 216 |
| 1위 서울대학교치과병원 | 1위 · 106.6점 | 같은 응답 rank 1, score 106.6235 |
| 유디치과 4주 언급 | 32/104회 | overview `score_summary` mentions_4w 32, trials_4w 104 |
| 유디치과 AI별 언급(4주) | ChatGPT 4/20 · 네이버 AI 브리핑 4/20 · Claude 4/20 · Gemini 3/20 · 구글 AI 개요 2/20 · 네이버 AI탭 3/20 | matrix pin row cells (360591ff… pin=42b4fe17…) |
| 유디치과 답변 인용 유형 | 기타(지역·자사) 65 · 포털·블로그 7 · 소셜·영상 6 · 공공기관 5 · 리뷰·중개 4 | `/entities/{id}/graph` sources 합계 |
| 1위에게 있고 우리에겐 없는 유형 | 커뮤니티(82cook.com·cafe.naver.com 6회) · 언론(mdtoday.co.kr 3회) | 서울대학교치과병원 graph sources |
| 치과 최다 인용 사이트 | blog.naver.com 6건(인용 답변의 약 21%, 5개 질문) · 우리 3회 vs 1위 14회 | `/categories/services-health-dental/citations` + 양쪽 graph |
| 질문 “합리적인 가격의 네트워크 치과 브랜드는?” | 6곳 모두 유디치과를 1위로 부름 · 인용 1위 AI는 udc-bg.kr·guro-ud.co.kr·genrank.com | `/questions/dental-network-brands-affordable/results` |
| 에디션·방법론 | 2026-52주 (2026.12.20) · Methodology 7.2 · 다음 2026.12.27 v7.3 | `meta.week_start`, `/methodology`, `/runs` |

## 8. 배포 상태

- GitHub 공개 저장소: <https://github.com/woodeastern2-pixel/ai-chwijae-note> (`main`)
- 첫 푸시: `main` 6개 커밋 (scaffold → API client → report/rules+tests → UI → snapshot → docs) → `6a9ce7d`, 이어서 Deploy 버튼·클론 검증 기록 커밋 `7f22f55`.
- 신규 클론 검증: `git clone --depth 1` → `npm ci` → `npm test` 10/10 → `npx tsc --noEmit` → `npm run build` 모두 통과(시드 응답 41개 동봉 확인).
- **AWS Amplify Hosting 라이브 배포 완료 (2026-12-21)**: <https://ai-chwijae-note.amplify.app> — Amplify Gen3 `us-east-1`, 앱 `ai-chwijae-note`, `production` 환경, DeploymentID `9xtvqb8ytj` (빌드 20s·배포 9.3s). `amplify.jsonc`로 Next.js 16.5.3 네이티브 어댑터(`@aws-amplifygen3/adapter-nextjs`) 빌드, `GENRANK_API_KEY`는 Amplify secret(production·preview). 현재 Source는 Manual upload(AWS CloudShell `aws amplifygen3 deploy -e production`); GitHub `main` 푸시 자동 배포 연결은 Amplify GitHub App 설치 후 `aws amplifygen3 app edit --git …`로 이어서 설정.

### 8.1 라이브 검증 (2026-12-21, https://ai-chwijae-note.amplify.app)

| 항목 | 결과 |
|---|---|
| `/` 데스크톱 1440px | 200 · `유디치과` 등 데모 버튼 4개·업종 지도 3개 렌더 · `출처: GenRank.com` 표시 · 가로 넘침 0 · 콘솔 오류 0 |
| 데모 `유디치과` 클릭 | `/note/42b4fe17-bb5f-47cf-b74a-ddcb6737f80f?demo=1` · “데모 · 저장된 2026-52주 스냅샷”·“저장된 주간 스냅샷으로 열었습니다” · ①~⑥ 전 섹션(액션 카드 3장 포함) · `출처: GenRank.com` |
| 실시간 검색 `리안헤어` | 드롭다운에 정확 일치 1건 + 지점 7곳 등 8건(라이브 API) · 첫 결과 클릭 → `/note/a0e968fa-5550-48c0-910f-9a2abdb37126` · “✓ GenRank.com API에서 방금 받았습니다 (12. 21. 12:57 KST)” · 재요청 시 “서버 캐시에서 읽었습니다” · `출처: GenRank.com` |
| 업종 지도 `/industry/services-health-dental?demo=1` | 200 · 치과 216곳 Top 10(1위 서울대학교치과병원 106.6·2위 유디치과 89.0) · 스냅샷 배지 · `출처: GenRank.com` |
| `/api/search?q=리안헤어` | `mode: live` · 엔티티 8건 반환(GENRANK_API_KEY 동작 확인) |
| 모바일 390×844 (`/`, 유디치과 노트, 치과 업종 지도) | 가로 넘침 0 · 10px 미만 글자 0 · 콘솔/페이지 오류 0 · `출처: GenRank.com` 표시 |
| 콘솔/페이지 오류 | 데스크톱·모바일 모두 **0** (중단된 `_rsc` 프리페치 요청은 정상적인 라우팅 취소) |

스크린샷·요약: `work/genrank-2027/evidence/amplify-live-2026-12-21/` (`01-home-desktop.png` ~ `10-industry-dental-mobile.png`, `live-verification.txt`)

- Vercel 배포: 미사용(대안으로 README에 절차 유지).

---

## 9. UI·AX 전면 리디자인 검증 (2026-12-21)

사용자 피드백(“UI가 구식 신문지 같음 · AX 고려 전혀 없음 · 폰트도 예쁜 걸로 · 레퍼런스 많이 검색”)에 따라 **모던 AI 가시성 대시보드**로 전면 교체했습니다. (커밋 `5722bdf` → AWS Amplify 재배포 DeploymentID `05b6wvk8zr`, 빌드 11s·배포 6.7s, 200 response 1s)

### 9.1 참고한 레퍼런스 (web_search)
- AI 검색 가시성 대시보드: **Profound**(Visibility Score + 경쟁사 랭킹·Citations 탭·Topic Prioritization 매트릭스), **Peec AI**(KPI 카드·가시성 차트·Top brands·source distribution·recommended actions), **Otterly.AI**(Share of Voice·Gap Analyzer·Citation Tracking), **Scrunch AI**, Zeo Radar(레이더·도넛·게이지), Prefer/GrackerAI(도넛 SoV·Citation source types).
- UI 톤: **Linear / Vercel** 계열 다크 SaaS(near-black `#08090a`, 1px hairline, indigo/cyan 스포트라이트, 마스크된 그리드, 그라데이션 보더 히어로 카드, bento 그리드, glass nav), “Night Glass” 다크 글래스모피즘(네이비/바이올렛/시안), Ledger 다크 대시보드(모노 숫자·tabular-nums·절제된 액센트).
- 한글 타이포그래피: **Pretendard Variable**(dynamic unicode-range subset, jsDelivr CDN) + 라틴 디스플레이 **Plus Jakarta Sans** + 라벨·코드 **JetBrains Mono**(Google Fonts, `display=swap`), `@theme` 토큰으로 `font-sans`/`font-display`/`font-mono`, 숫자는 `.tnum`(tabular-nums).

### 9.2 구현 요약
- **다크 대시보드 UI**: 베이지/신문지 스타일·명조체·굵은 테두리 완전 폐기 → `#07080c` 캔버스, 오로라 글로우 + 마스크 그리드, 글래스 카드, 인디고/시안 포인트. (globals.css·layout.tsx·전 컴포넌트)
- **SVG 데이터 시각화**: `components/charts/` — ScoreGauge(원형 게이지), RadarChart(6개 AI 언급률 레이더), TrendChart(4주 순위 추이), SourceGapChart(1위 vs 우리 출처 유형 갭 비교 바), SurfaceCompare(AI별 언급 비교), DonutChart(출처 유형 분포), Sparkline(KPI 칩).
- **AX 액션 워크벤치**: `lib/ax/context.ts`·`lib/ax/drafts.ts`(순수 함수) + `components/AXWorkbench.tsx`. 처방 카드·질문 갭마다 [✨ AI 맞춤 초안 생성] → 네이버 블로그 초안 / 공식 FAQ / JSON-LD(LocalBusiness+FAQPage) / AI 검색 최적화 체크리스트를 실제 수치(커뮤니티·언론 공백, 82cook.com·mdtoday.co.kr 등 1위 인용처, 미언급 질문)로 생성 → 편집 가능 textarea·복사·파일 저장·형식 전환(우측 sticky 패널 / 모바일 바텀 드로어), [📋 프롬프트 복사].
- **AI 답변 인스펙터**: `components/AIAnswerInspector.tsx` — 질문 전환, 6개 AI 칩 전환, 부른 순위·이름 순서·인용 URL·유형·원문 하이라이트 비교.
- **AI 코파일럿 인사이트 배너**: `buildCopilotInsight()` — “지금 이 브랜드가 1위를 따라잡으려면 딱 이것부터” + 핵심 수치 칩 + 원클릭 초안 생성.
- **구조**: 홈 한 화면 히어로(실시간 검색·데모 칩·업종 지도·기능 3줄·유디치과 스냅샷 라이브 미리보기) / 브랜드 노트 = 상단 고정 KPI 스코어보드 + 4탭(`📊 한눈에 보기 (차트·1위 갭)` · `🤖 AI 6곳 실제 답변` · `✨ AX 처방 & 초안 생성기` · `🗺️ 인용 출처 맵`) / 업종 지도 = 랭킹 보드(검색·▲▼NEW 필터·최대 3곳 비교 뷰) + 히트맵·인용 지도·질문 인스펙터 탭.
- **유지 항목**: `출처: GenRank.com`, `2026-52주 (2026.12.20 에디션) · Methodology 7.2`, 다음 에디션, 신선도 라벨, 빈/오류 상태(업종 미분류·미언급 업종·`MISSING_KEY`/`NOT_FOUND` 오류 패널·loading·not-found), 모바일 390px, 인쇄 CSS.

### 9.3 빌드·테스트
- `npm test`: **15/15 통과** (기존 format·rules·cache 10 + `tests/ax.test.ts` 5: 초안 결정성·실데이터 반영, JSON-LD 유효성, 질문 타깃·프롬프트, 코파일럿 인사이트, 시드 스냅샷 통합)
- `npx tsc --noEmit`: 통과 · `npm run build`: 통과 · `npx @aws-amplifygen3/adapter-nextjs`: `.amplify` 번들 생성 성공

### 9.4 헤드리스 Chromium 검증 — 로컬(시드 전용·API 키 없음) & **라이브 https://ai-chwijae-note.amplify.app**

| 항목 | 로컬 | 라이브 |
|---|---|---|
| 홈 `/` 1440px: 200 · h1 · `출처: GenRank.com` · 에디션/방법론 · 데모 링크 · 라이브 미리보기 게이지 · 가로 넘침 0 · 10px 미만 0 | ✅ | ✅ |
| 폰트 로드: `Pretendard Variable`(body) · `Plus Jakarta Sans`(h1) · `JetBrains Mono`(라벨·코드, 400/600 로드) | ✅ | ✅ |
| 유디치과 데모 노트: 고정 KPI 4+1칩 · 4탭 · 스냅샷 배지 · 인사이트 배너 · 게이지/레이더/추이 SVG · 넘침 0 · 10px 미만 0 | ✅ | ✅ |
| 🤖 AI 답변 인스펙터: 6칩 · ChatGPT→Claude 전환 시 상세 변경 · 인용 링크 · 질문 2개 전환(서울대병원) | ✅ | ✅ |
| ✨ AX 워크벤치: 처방 카드 3장 · 초안 생성(1,707자, 브랜드·커뮤니티·82cook.com 포함) · textarea 편집 반영 · 형식 전환(블로그→JSON-LD `FAQPage`+`LocalBusiness`→FAQ `Q1.`→체크리스트 `☐`) · 초안 복사(클립보드 930자·✓ 복사됨) · 프롬프트 복사·토스트 · 질문 갭 버튼 6개 · 질문 초안 생성 | ✅ | ✅ |
| 🗺️ 인용 출처 맵: 도넛 1개 · 도메인·출처 유형 분포·AI별 취재 경로 | ✅ | ✅ |
| 업종 지도 `/industry/services-health-dental?demo=1`: KPI 216곳 · 4탭 · 이름 필터(`유디`→1곳) · 2곳 비교 패널 · 히트맵 10행 · 도넛 · 질문 인스펙터 6칩 · 넘침 0 | ✅ | ✅ |
| 실시간 검색 `리안헤어`: 드롭다운 8건(정확 일치 1 + 지점 7) → 노트 이동 → “GenRank.com API에서 방금 받았습니다 (12. 21. 14:18 KST)” · 미용실 2위 110.5점 · 준오헤어 24.0점 차이 · AI 6/6곳 | — (키 없음) | ✅ |
| 오류 상태: 존재하지 않는 업종·브랜드 → 오류 코드(`NOT_FOUND`/`MISSING_KEY`) + “다시 시도” | ✅ | ✅ (`NOT_FOUND`) |
| 미언급(0회) 상태 검증용 시드 사본: 배너 · 인사이트 · 시작 페이지 3장 · 랭킹 · AX 초안(1,602자) · 답변/인용 탭 · 콘솔 오류 0 | ✅ | — |
| 모바일 390×844: 홈 · 노트(한눈에 보기/답변) · AX 바텀 드로어 · 업종 지도 — 가로 넘침 0 · 10px 미만 0 | ✅ | ✅ |
| 콘솔/페이지 오류 · 실패 요청 | **0 · 0** | **0 · 0** |

라이브 스크린샷·요약: `work/genrank-2027/evidence/amplify-live-v2/` (`01-home-desktop.png`·`02-home-search.png`·`03-note-live-search.png`·`04-note-udi-overview.png`·`05-note-udi-overview-full.png`·`06-note-udi-answers.png`·`07-note-udi-ax-empty.png`·`08-note-udi-ax-blog.png`·`09-note-udi-ax-checklist.png`·`10-note-udi-ax-question-draft.png`·`11-note-udi-citations.png`·`12-note-snu-answers.png`·`13-industry-dental-ranking.png`·`14-industry-dental-compare.png`·`15-industry-dental-matrix.png`·`16-industry-dental-citations.png`·`17-industry-dental-questions.png`·`18-note-error-state.png`·`19-home-mobile.png`~`23-industry-dental-mobile.png`·`verification.txt`). README용 최신 스크린샷은 `docs/screenshots/`에 반영.

---

## 10. 라이트·다크 모드 지원 검증 (2026-12-21)

사용자 요청(“라이트모드 다크모드 고려 필요”)에 따라 **라이트 모드 + 다크 모드 완벽 지원**을 추가했습니다. (커밋 `ae94e69` → AWS Amplify 재배포 DeploymentID `xd3t019xgo`, 빌드 13s·배포 6.4s·200 응답 1s)

### 10.1 구현 요약
- **CSS 변수 시맨틱 테마 (`app/globals.css`)**: `@theme inline`으로 Tailwind 색상을 `--bg`·`--surface`·`--surface-2`·`--surface-3`·`--border`·`--border-strong`·`--text-primary`·`--text-secondary`·`--text-muted`·`--accent`·`--data`·`--pos`·`--neg`·`--warn`·`--violet`·차트(`--chart-grid`·`--chart-axis`·`--chart-label*`·`--chart-cyan` 등)·출처 유형 9종·AI 서피스 6종·히트맵·그림자·오로라까지 전부 변수로 정리. 화면의 하드코딩된 `bg-white/[0.0x]`, `text-cyan-200`, `rgba(255,255,255,…)` 등을 전량 시맨틱 토큰(`bg-fill-1/2/3`, `bg-data-soft`, `text-data-text`, `border-*-line` 등)으로 교체.
- **라이트 모드(기본)**: `#f8fafc`/`#ffffff` 배경, 1px `#e2e8f0` 보더, 딥 슬레이트 `#0f172a`/`#475569` 텍스트, 인디고 `#4f46e5`·시안 `#0e7490`·에메랄드 `#047857` 포인트의 하이콘트라스트 화이트 SaaS UI(Linear/Vercel/Stripe 톤). 차트·배지·히트맵은 라이트에서도 대비가 유지되도록 별도 색상(예: 75% 히트 셀 = 진한 티얼 + 흰 글씨).
- **다크 모드**: 기존 `#07080c` 네이비·인디고·시안 UI 값 그대로 유지(`@media screen { html[data-theme="dark"] { … } }`).
- **테마 전환 UX**: 헤더 우측 `업종별 지도 · 읽는 법 · GenRank.com` 옆에 `☀️ 라이트 / 🌙 다크` 세그먼트 토글(`components/ThemeToggle.tsx`, 모바일에서는 아이콘만). `localStorage['ai-chwijae-note-theme']`에 저장하고, `app/layout.tsx`의 `<head>` 인라인 스크립트가 첫 페인트 전에 저장값 또는 `prefers-color-scheme`를 적용해 **FOUC 0**. 시스템 설정 변경도 저장값이 없을 때만 따라감. `theme-color` 메타도 테마에 맞춰 갱신.
- **차트·컴포넌트**: SVG 레이더(레이더 링·축·그리드·라벨·점 테두리), 원형 스코어 게이지(트랙·틱 링·숫자·캡션), 4주 순위 추이, 출처 유형 갭 비교 바, 도넛 차트, 스파크라인, AI 서피스 칩(라이트에서는 진한 배경 + 흰 글리프), 히트맵 4단계, 출처 유형 배지, AX 워크벤치 textarea/토스트/드로어, AI 답변 인스펙터 하이라이트(`bg-mark`)까지 CSS 변수 연동.
- **인쇄**: 다크 변수 블록을 `@media screen` 안에만 두어 `@media print`에서는 항상 라이트 토큰(흰 배경·`#111` 글씨)으로 출력. 헤더·토글·버튼은 `.no-print`로 숨김.

### 10.2 빌드·테스트
- `npm test`: **15 / 15 통과**
- `npx tsc --noEmit`: 통과
- `npm run build`: 통과 (`/`, `/api/search`, `/note/[id]`, `/industry/[key]`, `/icon.svg`, `/_not-found`)
- `npx @aws-amplifygen3/adapter-nextjs`: `.amplify` 번들 생성 성공

### 10.3 라이브 검증 (https://ai-chwijae-note.amplify.app, DeploymentID `xd3t019xgo`)

| 항목 | 결과 |
|---|---|
| 홈 `/` 라이트(시스템 light) | 200 · `html[data-theme=light]` · body `rgb(248, 250, 252)` · 토글 존재 · `출처: GenRank.com` · 넘침 0 · 10px 미만 0 |
| `🌙 다크` 토글 클릭 | `data-theme=dark` · body `rgb(7, 8, 12)` · `localStorage=dark` · 넘침 0 |
| 새로고침 후 유지 | `DOMContentLoaded` 시점에 이미 `data-theme=dark`·body `rgb(7, 8, 12)` (FOUC 없음) · `localStorage=dark` |
| `☀️ 라이트` 다시 클릭 | `data-theme=light` · `localStorage=light` |
| 유디치과 데모 노트 `/note/42b4…?demo=1` 라이트·다크 | 200 · 게이지 1 · 레이더 1 · 추이 1 · AI 답변 칩 2종 · 인용 도넛 1 · **AX 초안 1,707자 생성**(브랜드 포함) · **JSON-LD(LocalBusiness+FAQPage) 전환** · 저대비 텍스트 0 · 넘침 0 · 10px 미만 0 |
| 치과 업종 지도 `/industry/services-health-dental?demo=1` 라이트·다크 | 200 · 히트맵 10행 · 질문 인스펙터 2칩 · 저대비 텍스트 0 · 넘침 0 · 10px 미만 0 |
| 모바일 390×844 (홈·유디치과 노트·업종 지도, 라이트·다크) | 넘침 0 · 10px 미만 0 · 헤더 토글 표시 |
| 인쇄 에뮬레이션(다크 저장 상태) | body `rgb(255, 255, 255)` · 글씨 `rgb(17, 17, 17)` · 헤더 `display:none` |
| 콘솔/페이지 오류 · 실패 요청 | **0 · 0** |

스크린샷 24장 + 요약: `work/genrank-2027/evidence/amplify-live-v3/` (`light-01-home-desktop.png` ~ `light-11-mobile-industry.png`, `dark-01-home-desktop.png` ~ `dark-11-mobile-industry.png`, `verification.txt`). README용 대표 스크린샷은 `docs/screenshots/13-landing-light.png`·`14-note-udi-light.png`·`15-note-udi-dark.png`·`16-industry-dental-light.png`.


---

## 11. 최종 라이브 실시간 검증·한글 조사 교정 (2026-12-21, DeploymentID `9hag2xsjca`)

라이브 <https://ai-chwijae-note.amplify.app>에 대해 **실시간 GenRank.com API 검색을 포함한 최종 검증**을 수행했습니다. 검증 중 발견한 한글 조사 오류를 수정·커밋·재배포했습니다.

### 11.1 발견·수정한 버그 — 한글 조사(은/는·이/가·을/를·와/과) 오류
- **증상 (라이브, AI 6곳 실제 답변 탭)**: `네이버 AI 브리핑는 …` · `네이버 AI탭는 …` · `서울대학교치과병원를 …` · `박승철헤어스투디오을 불렀습니다` 등 받침 유무와 맞지 않는 조사가 표시됨. AX 초안(FAQ의 `서울대학교치과병원는`, 블로그 제목의 `서울대학교치과병원가`), 1위 격차 문구(`서울대학교치과병원와 N점 차이`), copilot 인사이트·규칙 카드·출처 유형 갭 제목·차트 aria-label에도 같은 하드코딩 조사가 있었음.
- **원인**: 리디자인 때 문자열 템플릿/JSX에 조사를 직접 박아 넣음. 기존 `josa()` 헬퍼의 숫자 받침 판정도 반전돼 있었음(`5`→`은`, 실제 5는 '오'라 받침 없음 → `는`).
- **수정 (커밋 `9757c2f`)**:
  - `lib/report/format.ts`: `josa()` 숫자 받침 판정 수정(0·1·3·6·7·8 받침 있음 / 2·4·5·9 없음), 이름이 별도 렌더(`<strong>`·따옴표)될 때 조사만 돌려주는 `josaSuffix()` 추가.
  - `components/AIAnswerInspector.tsx`: 답변 문장의 AI 이름·브랜드·대안 브랜드 조사를 `josaSuffix()`로 계산.
  - `lib/ax/drafts.ts`(블로그·FAQ·체크리스트), `lib/ax/context.ts`(copilot 인사이트), `lib/report/rules.ts`(규칙 카드), `components/charts/ScoreGauge.tsx`·`RadarChart.tsx`, `components/note/NoteDashboard.tsx`(패널 제목).
  - `tests/format.test.ts`: `josa` 숫자 케이스 + `josaSuffix` 테스트 추가 → **16/16 통과**, `tsc --noEmit`·`next build` 통과.
- **재배포**: GitHub `main` 푸시 → CloudShell `aws amplifygen3 deploy -e production` → **DeploymentID `9hag2xsjca`** (Built in 13s · Deployed in 7.4s · 26s succeeded · 200 after 1s).

### 11.2 라이브 검증 결과 (헤드리스 Chromium, 데스크톱 1440×1000 / 모바일 390×844)

| 항목 | 결과 |
|---|---|
| 홈 `/` 검색창 `리안헤어` 입력 | `/api/search?q=리안헤어` **200 · `mode: live`** · 엔티티 8건 · 첫 결과 `리안헤어` exact (`a0e968fa-5550-48c0-910f-9a2abdb37126`, 4주 73/186회 · 질문 9개) |
| 드롭다운 | 8건 표시 · `aria-expanded=true` · 데스크톱·모바일 모두 가로 넘침 0 |
| 첫 결과 클릭 → 노트 이동 | `/note/a0e968fa-5550-48c0-910f-9a2abdb37126` · h1 `리안헤어` · 4탭 존재 · 데모 배지 없음 · `출처: GenRank.com` 표시 |
| 실시간/캐시 라벨 | 배포 직후 첫 렌더: **“GenRank.com API에서 방금 받았습니다 (12. 21. 18:43 KST)”** → 재방문: **“서버 캐시에서 읽었습니다 · 12. 21. 18:43 KST 저장본”** |
| 📊 한눈에 보기 (라이트·다크·모바일) | 게이지 1 · 레이더 1 · 4주 추이 1 · 넘침 0 · 10px 미만 0 · 저대비 0 |
| 🤖 AI 6곳 실제 답변 | 칩 6개 · ChatGPT→네이버 AI 브리핑 전환 시 상세 문장 변경 · 질문 2 전환(`모발 클리닉 잘하는 미용실 프랜차이즈 추천해 줘`) · 조사 오류 0건(`네이버 AI 브리핑은 … 리안헤어를 불렀습니다`) |
| ✨ AX 처방 & 초안 생성기 | 처방 카드 3장 · 초안 1,549자(브랜드 포함) · **FAQ 803자**(`Q1.` 포함) · **JSON-LD 1,836자**(본문 1,557자 `JSON.parse` 유효, `@graph: [LocalBusiness, FAQPage]`) · 체크리스트 712자(`☐`) · 블로그 왕복 동일 · **초안 복사** `✓ 복사됨`·토스트·클립보드 1,549자 일치(모바일 드로어 닫기 포함) |
| 🗺️ 인용 출처 맵 | 도넛 1 · ‘우리를 언급한 답변이 인용한 출처’ 렌더 · 넘침 0 |
| 데스크톱 1440px / 모바일 390px | 양쪽·라이트/다크 모두 **가로 넘침 0 · 10px 미만 글자 0 · 콘솔 오류 0 · 페이지 오류 0 · 실패 요청 0** |

- 참고: JSON-LD 초안은 안내용 HTML 주석 2줄 + JSON 본문 + `———` 푸터 구조이며, JSON 본문만 떼어 `JSON.parse`하면 유효합니다(테스트와 동일 방식).
- 스크린샷 4장 + 전체 실측 로그: `work/genrank-2027/evidence/amplify-live-v3-final/` (`01-home-search-live.png`·`02-note-live-light.png`·`03-note-live-dark-ax.png`·`04-mobile-note-live.png`·`verification.txt`).

---

## 12. 1위권 업그레이드 v4 — 실시간 URL AI 가독성 진단 + 1:1 질문별 승패 (2026-12-21, DeploymentID `zvr8jlt0wv`)

심사 기준의 독창성(20점, “대시보드·순위표·챗봇 같은 흔한 형식 0~7 vs 새로운 형식 16~20”)을 끌어올리기 위해
**실제 페이지 HTML 실측 × GenRank 데이터 교차 검증**을 결합한 `/api/audit` 진단기와 **1위·경쟁사 1:1 질문별 승패**를 추가했습니다.

### 12.1 구현 요약

- **실시간 URL AI 가독성 진단 `POST /api/audit`** (`app/api/audit/route.ts`, `lib/audit/`)
  - 입력: `mode: 'url' | 'html' | 'sample'` + `context { brand, category, website, questions[] }` (GenRank 미언급 질문, 최대 12개·각 200자).
  - **SSRF 가드** (`urlGuard.ts`): http/https만 · 포트 80/443만 · URL 자격증명 금지 · localhost/`*.local`/`*.internal`/메타데이터 호스트명 차단 · IPv4 사설(10/8·172.16/12·192.168/16)·루프백·링크로컬(169.254/16 = 메타데이터)·CGNAT(100.64/10)·벤치마크·문서·멀티캐스트·IPv6 루프백/ULA(fc00::/7)/링크로컬(fe80::/10)/IPv4-mapped/NAT64/6to4 차단 · **DNS 응답 전체 검증 후 검증된 IP로 연결 고정**(`fetchPage.ts`의 `lookup` 콜백, DNS 리바인딩 방지) · 리다이렉트 최대 3회 매 홉 재검증 · **8초 타임아웃** · **응답 1MB 절삭**(초과분은 버림) · 요청 본문 1.5MB 제한(413) · IP당 분당 20회(429) · `GET` 405.
  - **실측**(`html.ts`·`jsonld.ts`·`analyze.ts`): title·meta description·canonical·og:*·robots(noindex)·viewport · JSON-LD 파싱(유효/오류 블록, 주요 타입, `LocalBusiness` 계열 아형(Dentist·HairSalon·CafeOrCoffeeShop…), `FAQPage` Question 수, Organization/WebSite/Breadcrumb, 핵심 필드 7종 충족도) · H1~H3 개수·질문형 헤딩 비율·본문 단어 수·표/목록/이미지 alt·FAQ 마크업 · 전화번호(한국 패턴+`tel:` 링크)·주소·영업시간·가격 신호 · 100점 환산(메타 20 · 스키마 25 · 구조 15 · 신호 15 · 질문 커버리지 25) + 체크 17종 ✅/⚠️/❌ + “AI가 읽는 요약”.
  - **GenRank 교차 검증** (`coverage.ts`): 미언급 질문 문장에서 한국어 조사·수사·추천 표현을 걷어낸 키워드 씨앗을 뽑고(브랜드명·업종명 가중치 0.15) 제목·헤딩·본문·JSON-LD(FAQ Question·knowsAbout 포함) 등장 비율로 질문별 **⭕ 커버됨 / ⚠️ 부분 커버 / ❌ 미커버** 판정 + 부족 키워드·조언.
  - **Before / After 시뮬레이터** (`reinforce.ts`): *Before* 요약 카드·배지·체크 목록. *After* — 감지된 전화·주소·영업시간·가격과 질문으로 `LocalBusiness` 아형 + `FAQPage` JSON-LD와 FAQ HTML을 생성해 **원본 HTML의 `</body>` 직전에 실제로 주입한 뒤 같은 분석기를 재실행** → 질문별 Before→After 전환·점수 변화·복사/저장 가능한 코드·`[대괄호]` 치환 목록·meta 제안.
  - **폴백**: 401/403/429/503·챌린지 페이지 → `BOT_BLOCKED` 안내와 함께 **HTML 붙여넣기 모드 · 내장 샘플**(`sample.ts` 미보강 페이지 → `reinforce` 보강 페이지) 버튼. 붙여넣기 HTML은 `htmlBase64`(UTF-8→base64)로 전송.
  - **UI** (`components/PageAuditPanel.tsx`, 5번째 탭 `🔬 내 페이지 진단`): URL 입력·실시간 진단, GenRank 인용 URL/공식 사이트 원클릭 칩(실제 `questionResults` citations + 업종 citations), HTML 붙여넣기, 샘플(미보강/보강) 토글, Before 요약·체크 카드, 커버리지 카드, After 전환·코드 탭(JSON-LD | FAQ HTML)·복사/저장. 탭 첫 진입 시 내장 샘플을 자동 진단해 빈 화면이 없고, 다른 탭을 갔다 와도 결과 유지.
- **1위·경쟁사 1:1 질문별 승패** (`lib/report/headToHead.ts`, `components/QuestionHeadToHead.tsx`, `GET /api/compare`)
  - `buildNote`가 비교 브랜드의 `/entities/{id}/overview`(질문별 4주 통계)를 추가로 읽어 `rivalQuestions`, 상위 경쟁사 8곳 `contenders`를 노트에 담습니다. 시드 스냅샷에 리안헤어·투썸 overview를 추가(총 43개 응답).
  - 같은 질문 목록에서 두 브랜드의 `inclusion_rate_4w`를 비교해 **우리 우세(win) / 비김(tie: 동률·둘 다 0회) / 1위만 불림(rival-only) / 1위 우세(rival-ahead)** 분류. AI 서피스별 언급 횟수 칩(`ChatGPT 4:1`), AI별 질문 승패 집계.
  - **역전 후보 Top 3**: 경쟁사가 앞선 질문 중 `(이미 일부 AI가 우리를 부름 30) + (1−격차)×40 + 질문 랭킹×0.2 + AI별 우위 비율×10` 점수 순. 각 카드에 [✨ 초안 생성](AX 워크벤치 질문 타깃) · [🔬 이 질문으로 페이지 진단].
  - 경쟁사 드롭다운(1위·상위 8곳) → `GET /api/compare?rivalId=<uuid>&demo=` (UUID 검증, 해당 브랜드 overview 1회·6시간 캐시) → 브라우저에서 같은 순수 함수로 재계산. 순수 함수라 서버·브라우저 결과가 동일합니다.
- **랜딩·메타**: 홈 기능 요약 5줄(🔬 Live Audit · ⚔️ 1:1 Duel 추가), “한눈에 구조” 5탭, `layout.tsx` description 갱신.

### 12.2 정적 검사 · 단위 테스트

| 명령 | 결과 |
|---|---|
| `npx tsc --noEmit` (+ `--noUnusedLocals --noUnusedParameters`) | 통과 (오류 0) |
| `npm test` | **29 / 29 통과** (기존 16 + `tests/audit.test.ts` 9 + `tests/headToHead.test.ts` 4) |
| `npm run build` | 통과 — 라우트 `/`, `/api/search`, `/api/audit`, `/api/compare`, `/note/[id]`, `/industry/[key]`, `/icon.svg`, `/_not-found` |

신규 테스트가 고정하는 것: SSRF 가드(사설·루프백·메타데이터·CGNAT·ULA·IPv4-mapped·비표준 포트·자격증명·file/ftp 25종 + 공개 URL 허용) · IPv4/IPv6 대역 판정 · localhost DNS 선차단 · HTML 파서(메타·OG·canonical·헤딩·표/목록·전화/주소/시간/가격·script 비노출) · JSON-LD(LocalBusiness 아형·필드 충족도·FAQ 질문·깨진 JSON) · 커버리지 ⭕/⚠️/❌·브랜드/업종 단어 가중치 · 점수(잘 마크업된 페이지 ≥75·noindex 차단·맨 페이지 <30 D) · 보강 시뮬레이션(점수 상승·전환·JSON 유효·결정성) · 샘플 보강 페이지 · 승패 분류·집계·역전 순위·경쟁사 데이터 없을 때 폴백 · 번들 스냅샷 통합(유디치과 vs 서울대학교치과병원, 준오헤어 vs 리안헤어).

### 12.3 로컬 API 실측 (`next start`, API 키 없음 · 시드 전용)

- `POST /api/audit` sample before: 200 · 점수 29 D · 커버리지 ❌2 · After 74–79 B(delta +45~49) · JSON-LD `[LocalBusiness, Dentist, FAQPage]`.
- `POST /api/audit` html(일반): 200 · 점수 48 D · After +26. `htmlBase64`: 200 (동일) · 잘못된 base64 → 400.
- `POST /api/audit` url `https://udc-bg.kr`: 200 · 240,820B · 0.95초 · 점수 79 B · `Dentist` 스키마 감지 · delta +11. `https://example.com`: 200 · 점수 9 D.
- SSRF: `http://127.0.0.1:3132/` · `http://localhost:3132/` · `http://169.254.169.254/latest/meta-data/` · `http://10.0.0.1/` · `http://[::1]/` · `file:///etc/passwd` · `http://example.com:8080/` → **전부 HTTP 400 `SSRF_BLOCKED`**.
- 1MB 초과 HTML → **413 `PAYLOAD_TOO_LARGE`** · `GET /api/audit` → **405** · `GET /api/compare?rivalId=not-a-uuid` → 400 · `demo=1` 시드 비교 → 200 `ok:true`(리안헤어, 질문 9) · 키 없는 미지의 rival → 200 `ok:false MISSING_KEY` 안내.
- 로컬 Playwright(시드 전용): 5탭 · 1:1 필터 행 수 10/1/4/3/2 · 경쟁사 전환 시 API 키 없음 안내 정상 표시 · 모바일 390px 가로 넘침 0(그리드 `min-w-0` 수정 후) · 콘솔 오류 0.

### 12.4 라이브 검증 (헤드리스 Chromium, 데스크톱 1440×1000 / 모바일 390×844, 라이트·다크, `https://ai-chwijae-note.amplify.app`, DeploymentID `zvr8jlt0wv`)

| 항목 | 결과 |
|---|---|
| 홈 `/` 200 · `출처: GenRank.com` · 가로 넘침 0 | ✅ |
| 검색 `리안헤어` → `/api/search` | 200 · **`mode: live`** · 엔티티 8건 · 첫 결과 `리안헤어` exact (`a0e968fa-…`, 73/186회) | 
| 첫 결과 클릭 → 노트 | `/note/a0e968fa-5550-48c0-910f-9a2abdb37126` · h1 `리안헤어` · **5탭** · 데모 배지 없음 · 넘침 0 · 10px 미만 0 |
| ⚔️ 1:1 질문별 승패 (1위 준오헤어) | 제목 “리안헤어 vs 1위 준오헤어 — 질문별 승패” · 🏆 우리 우세 1 · 🤝 비김 4(둘 다 0회 3) · 🥇 1위만 불림 3 · ⚠️ 1위 우세 2 · 필터 탭 행 수 **전체 10 / 우리가 이긴 질문 1 / 비긴 질문 4 / 1위만 불린 질문 3 / 1위 우세 2** · 역전 후보 카드 3장(“염색과 펌을 잘하는 미용실은?” · “모발 클리닉 잘하는 미용실 프랜차이즈 추천해 줘” · “남자 펌 잘하는 미용실 추천해 줘”) |
| 경쟁사 드롭다운 전환 | 옵션 8곳(1위 준오헤어 ~ 9위 네이버 예약) · `제니하우스` 선택 → `GET /api/compare` **200** `{ok:true, rival:제니하우스, questions:3, cache:network}` · 제목 “리안헤어 vs 3위 제니하우스 — 질문별 승패” · 오류 없음 · 카운트 갱신(역전 후보 2장) |
| 🔬 내 페이지 진단 — 내장 샘플(미보강) 자동 진단 | 200 · **30점 D** · 커버리지 ❌8(2~8점) · After **79점 B**(delta +49) · `LocalBusiness·HairSalon·FAQPage` · 치환 필요 4 · 페이지 내 AI 가독성 점수 링 반영 |
| ⚡ 샘플: JSON-LD·FAQ 보강 페이지 | 200 · **74점 B** · JSON-LD `[LocalBusiness, HairSalon, FAQPage]` · 커버리지 ⭕6(100점)·❌2 |
| 📋 HTML 붙여넣기 폴백(base64) | 리안헤어 강남점 가상 홈페이지 HTML → 200 · **34점 D** · After **82점 B**(delta +48) · **코드 복사 `✓ 복사됨`** · 클립보드 2,997자(`<script type="application/ld+json">` 시작) · FAQ HTML 탭에 `schema.org/FAQPage` 확인 |
| 🔗 GenRank 인용 URL 칩 → 실제 URL 진단 (유디치과 데모 노트) | 칩 `udc-bg.kr — 유디치과 브랜드` 클릭 → 200 · `https://udc-bg.kr/about/brand` · HTTP 200 · 141,524B · **1.25초** · 제목 “유디치과 브랜드 \\| 범계유디치과” · **56점 C** · 스키마 `AdministrativeArea·City·Dentist·MedicalClinic·LocalBusiness` · 커버리지 ⭕2(76·82) ⚠️2(19·48) ❌4 · **After 84점 B (delta +28)** · 치환 필요 6 |
| 기존 4탭 회귀 | 🤖 답변 인스펙터 칩 6개·ChatGPT→네이버 AI 브리핑 전환 시 문장 변경 · 🗺️ 인용 출처 맵 도넛 3 · ✨ AX 초안 1,549자 생성·브랜드 포함·초안 복사 `✓ 복사됨`·클립보드 1,549자 |
| 🌙 다크 모드 | `data-theme=dark` · body `rgb(7, 8, 12)` · 1:1 승패·진단 패널 모두 표시 · 넘침 0 · 10px 미만 0 · 저대비 0 |
| 📱 모바일 390×844 (라이트·다크) | 노트(5탭) · 1:1 승패 · 내 진단(샘플 30점 D) — **가로 넘침 0 · 10px 미만 0** |
| 콘솔/페이지 오류 · 실패 요청 | **0 · 0 · 0** |

- 스크린샷 19장(`00-cloudshell-deploy-t7i1ta61dn.png`·`00-cloudshell-deploy-zvr8jlt0wv.png`·`01-home-desktop-light.png`·`02-home-search-live.png`·`03-note-live-overview-light.png`·`04-overview-h2h-light.png`·`05-overview-h2h-competitor-switched-light.png`·`06-answers-light.png`·`07-ax-draft-light.png`·`08-audit-sample-before-light.png`·`09-audit-sample-after-light.png`·`11-audit-paste-light.png`·`12-overview-h2h-dark.png`·`13-audit-dark.png`·`14-audit-url-udi-light.png`·`15-mobile-note-overview-light.png`·`16-mobile-overview-h2h-light.png`·`17-mobile-audit-light.png`·`18-mobile-audit-dark.png`) + 실측 로그 `verification.txt`: `work/genrank-2027/evidence/amplify-live-v4-award/`. README용 대표 스크린샷은 `docs/screenshots/17-h2h-light.png`·`18-h2h-dark.png`·`19-audit-sample-before-light.png`·`20-audit-url-udi-light.png`·`21-mobile-audit-light.png`·`22-audit-sample-after-light.png`.

### 12.5 라이브 검증 중 발견·수정한 버그 — Amplify WAF의 HTML 요청 차단(403)

- **증상**: 첫 v4 배포(`t7i1ta61dn`, 커밋 `b254737`) 라이브 검증에서 `/api/audit`의 `sample`·`url` 모드는 200으로 동작했지만 **`html` 모드(붙여넣기 폴백)만 403**을 반환(“Failed to load resource: the server responded with a status of 403”).
- **원인**: 요청 본문에 `<html><head>…` 같은 HTML 마크업이 들어 있으면 **AWS WAF 관리형 규칙(XSS 본문 검사)이 Next.js에 닿기 전에 403으로 차단**했습니다. base64로 감싼 본문과 `<p>` 한 줄짜리 본문은 통과하는 것으로 확인.
- **수정(`c27780c`)**: 클라이언트가 HTML을 `TextEncoder → base64`로 `htmlBase64` 필드에 담아 보내고, 서버가 디코딩(최대 1MB 검증, 실패 시 400)하도록 변경. 일반 `html` 필드도 하위 호환으로 유지.
- **재배포·재검증**: CloudShell `aws amplifygen3 deploy -e production` → **DeploymentID `zvr8jlt0wv`**(Built 12s · Deployed 7.2s · 21s succeeded · 200 after 1s) → 라이브 `htmlBase64` 200(점수 40) · Playwright 붙여넣기 폴백 200·코드 복사·FAQ 탭 확인(위 12.4).


---

## 13. v5 「AI 6인의 편집국 데스크」 전면 개편 검증 (2026-12-24)

1차 예선 **35.8 / 80** 감점 근거를 뒤집기 위해 컨셉·문구·디자인·분석 엔진을 전면 교체했습니다(커밋은 아래 13.6). 이 절의 이전 1~12절은 v2~v4 당시의 기록입니다.

### 13.1 바뀐 것

- **컨셉**: “AI 노출 진단 화면” → **「AI 6인의 편집국 데스크」** (교차취재 사건 파일 + 주간 기사 마감장).
- **디자인 시스템 — Editorial Print**: 따뜻한 신문 용지 `#f7f4ee` / 카드 `#fffdf9` / 잉크 `#171614` / 교정 빨간펜 `#b83227` / 딥 틸 `#1f4e5f` / 딥 포레스트 `#1f5a3e` / 앰버 `#8f5e0a`; 야간 편집국(다크) `#141311` / `#1c1b18` / `#eee9df` / `#e05a4d` / `#6ab0c2` / `#34322d`. 헤드라인 Noto Serif KR + 본문 Pretendard Variable + 수치 JetBrains Mono. 3px 이중 괘선 마스트헤드. 이모지·글래스·오로라·그리드·텍스트 그라데이션·네온 그라데이션 전부 제거.
- **브랜드 노트 6개 지면**: `1면 · 취재 요약` / `교차취재 · AI 6인` / `1:1 대조 · 승패` / `취재원 · 인용 출처` / `교정지 · 초안·마감표` / `현장검증 · 페이지 진단`. 1:1 승패를 별도 지면으로 분리했고 1면에 핵심 앵커 버튼을 뒀다.
- **업종 취재지도 4개 지면**: `순위 호외` / `AI 6인 교차표` / `취재원 지도` / `질문·진술 기록`.
- **새 발견 엔진 `lib/report/newsroom.ts`** (순수 함수): ① `computeExclusiveMentions` — 1~2곳 AI만 부른 단독 보도 질문, AI마다 1위가 다른 진술 엇갈림 질문(질문 수요가 높은 우리 미언급 질문을 벤치마크로 한 개 더 읽어 분석) ② `computeSourceConcentration` — 상위 1개 도메인 비중·상위 3개 비중·HHI와 `취재원 1곳 집중 경보`/`편중 주의`/`분산 양호` 판정, 1위만 인용하는 사각지대 도메인 ③ `computeCoMentionBrief` — 공동 출연 브랜드와 업종 1위와의 동반/분리 노출 ④ `buildLeadStory` — 우선순위에 따라 1면 톱기사를 조판.
- **내 취재수첩 `lib/report/notebook.ts` + `components/notebook/*`**: 브라우저 `localStorage` 키 `ai-chwijae-note:notebook:v1`. 브랜드별 주간 마감 체크리스트(취재원·초안·페이지), 마지막 스냅샷 대비 순위·점수·언급률 diff, 직전 에디션 추이, 다음 에디션 D-N. 홈 상단 「내 취재수첩」 바.
- **GenRank.com 딥링크 `lib/genrank/links.ts`**: `/ko-kr/e/{slug|name}` · `/ko-kr/c/{categoryKey}` · `/ko-kr/q/{questionSlug}` (실제 `https://www.genrank.com/ko-kr/e/유디치과` 페이지에서 검증한 패턴, `encodeURIComponent`). 브랜드 헤더·업종 헤더·질문 카드·업종 질문·1:1 승패 행·AI 6인 인스펙터·브리핑·순위표·순위 호외 카드에 `GenRank 원문 ↗`.
- **SEO**: `app/opengraph-image.tsx`(1200×630, Noto Serif KR 117자 서브셋을 base64 모듈로 내장), 노트·업종 `generateMetadata`(title·description·openGraph·twitter·canonical), `app/sitemap.ts`(8 URL), `app/robots.ts`, `layout.tsx` `metadataBase`·`twitter.card: summary_large_image`.
- **테스트**: `tests/newsroom.test.ts` 10개 추가(링크 패턴, 단독 보도·진술 엇갈림·집중도/HHI·공동 출연, 유디치과 스냅샷 통합, 수첩 직렬화·diff·D-N·체크리스트·recordVisit).

### 13.2 정적 검사 · 테스트 · 빌드

| 명령 | 결과 |
|---|---|
| `npm run typecheck` (`tsc --noEmit`) | 통과 (오류 0) |
| `npm test` | **38 / 38 통과** (신규 `tests/newsroom.test.ts` 10개 포함) |
| `npm run build` | 통과 — 경로 `/`, `/api/search`, `/api/audit`, `/api/compare`, `/note/[id]`, `/industry/[key]`, `/opengraph-image`, `/robots.txt`, `/sitemap.xml`, `/icon.svg`, `/_not-found` |
| 소스 금지 문구 grep (`app/ components/ lib/`) | **0건** (탭·제목·배지 이모지 0건) |

### 13.3 로컬 프로덕션 서버 검증 (`next start`, API 키 없음 · 시드 스냅샷 모드, 2026-12-24)

```
server: ready
HTTP home: 200 · 81642B · forbidden=0
HTTP note-udi: 200 · 233020B · forbidden=0
  note-udi tabs/links: role=tab ×6 · genrank /ko-kr/ links ×30
HTTP industry-dental: 200 · 138110B · forbidden=0
  industry-dental tabs/links: role=tab ×4 · genrank /ko-kr/ links ×22
HTTP note-bad: 200 · 32405B · forbidden=0
  note-bad error code: MISSING_KEY
  note-bad title: 취재노트 not-a-re — 데이터를 불러오지 못했습니다 · AI 취재노트
HTTP sitemap: 200 · 1649B · forbidden=0
HTTP robots: 200 · 139B · forbidden=0
home metadata: {"title":"AI 취재노트 — AI 6인의 편집국 데스크","ogImage":"https://ai-chwijae-note.amplify.app/opengraph-image?5c6b34a391ee6042","twitterCard":"summary_large_image"}
OG image: {"status":200,"contentType":"image/png","bytes":68478,"png":true,"width":1200,"height":630}
note metadata: {"title":"유디치과 — 치과 주간 취재노트 (2026-52주) · AI 취재노트","ogImage":"https://ai-chwijae-note.amplify.app/opengraph-image","twitterCard":"summary_large_image","canonical":"https://ai-chwijae-note.amplify.app/note/42b4fe17-bb5f-47cf-b74a-ddcb6737f80f"}
industry metadata: {"title":"치과 순위 호외 (2026-52주) — AI 6인 교차취재 · AI 취재노트","canonical":"https://ai-chwijae-note.amplify.app/industry/services-health-dental"}
sitemap urls: 8
robots: User-Agent: * | Allow: / | Disallow: /api/ |  | Host: https://ai-chwijae-note.amplify.app | Sitemap: https://ai-chwijae-note.amplify.app/sitemap.xml | 
home desktop: {"overflow":0,"tiny":0,"forbiddenHits":0,"emojiHits":0,"theme":"light","bodyBg":"rgb(247, 244, 238)","h1":"AI가 우리 가게를 부를 때,어떤 페이지를 읽었을까?","genrankLinks":1,"tabs":[]}
home notebook bar: 내 취재수첩 아직 기록이 없다 — 유디치과 1면 기사로 바로 시작 → 다음 에디션 2026.12.27 발행 · D-3
note front desktop: {"status":200,"overflow":0,"tiny":0,"forbiddenHits":0,"emojiHits":0,"tabs":["1면 · 취재 요약톱기사·발견","교차취재 · AI 6인답변 인스펙터","1:1 대조 · 승패역전 후보","취재원 · 인용 출처도메인·유형","교정지 · 초안·마감표초안·체크리스트","현장검증 · 페이지 진단실시간 URL·HTML"],"genrankLinks":20}
note lead headline: “디지털 임플란트로 유명한 치과 어디야?” — AI 6인 중 Gemini 단독 보도
note briefing cards: {"exclusive":true,"concentration":true,"coMention":true}
tab cross: {"panel":true,"inspector":true}
tab duel: {"panel":true,"rows":21,"text":"1:1 대조 · HEAD-TO-HEAD 질문별로 누가 이겼는지 1:1로 대조한다 1:1 QUESTION DUEL 유디치과 vs 1위 서울대학교치과병원 — 질"}
tab sources: {"panel":true,"text":"OUR CITATIONS 우리를 언급한 답변이 인용한 출처 최근 4주 동안 우리를 부른 AI 답변이 실제로 근거로 삼은 도메인입니다. 유형("}
tab desk / notebook: {"checkboxes":6,"progressBefore":"0/6","progressAfter":"1/6","storedBrand":"유디치과","storedDone":1,"category":true,"nextEdition":"D-3"}
AX draft: {"length":1707}
tab audit: {"panel":true,"hasBefore":true,"hasScore":true,"sample":true,"len":7442}
note dark: {"theme":"dark","bodyBg":"rgb(20, 19, 17)","overflow":0,"tiny":0,"forbiddenHits":0}
dark persisted after reload: dark
home notebook bar (after visit): 내 취재수첩 유디치과 2026-52호 · 2위 · 마감 1/6 다음 에디션 2026.12.27 발행 · D-3
industry desktop: {"status":200,"overflow":0,"tiny":0,"forbiddenHits":0,"tabs":["순위 호외","AI 6인 교차표","취재원 지도","질문·진술 기록"],"genrankLinks":17}
industry citations panel: true
industry questions panel: true
error page: {"overflow":0,"tiny":0,"forbiddenHits":0,"text":"AI 취재노트 · 사건 파일을 열지 못했습니다 ! MISSING_KEY 서버에 GenRank.com API 키가 설정되지 않았습니다 운영자: 배포 환경변수에 `GENRANK_API_KEY`를 설정하면 실시간 검색과 새 브랜드 노트가 열립니다. 키 없이도 홈의 \"한 번 눌러 바로 열어 보기\" 버튼은 저장된 주간 스냅샷으로 열립니다. GenRank.com 메시지: Server is missing"}
mobile home: {"overflow":0,"tiny":0,"forbiddenHits":0}
mobile note front: {"overflow":0,"tiny":0,"forbiddenHits":0,"tabScroll":{"scrollWidth":685,"clientWidth":358}}
mobile note desk: {"overflow":0,"tiny":0}
mobile note duel: {"overflow":0,"tiny":0}
mobile industry: {"overflow":0,"tiny":0,"forbiddenHits":0}
mobile home dark: {"overflow":0,"tiny":0,"bodyBg":"rgb(20, 19, 17)"}
console errors: 0
page errors: 0
failed requests: 0
```

### 13.4 헤드리스 Chromium (1440×1000 · 390×844, 라이트·다크)

- `/`: 200 · 가로 넘침 0 · 10px 미만 글자 0 · 금지 문구 0 · 이모지 0 · 「내 취재수첩」 빈 상태 + `다음 에디션 2026.12.27 발행 · D-3` → 노트 열람 후 `유디치과 2026-52호 · 2위 · 마감 1/6`.
- `/note/{유디치과}?demo=1`: 200 · 6개 탭 · 1면 톱기사 “디지털 임플란트로 유명한 치과 어디야?” — AI 6인 중 Gemini 단독 보도 · 교차취재 브리핑 3카드(단독 보도 2 · 진술 엇갈림 1 · 취재원 집중도 · 공동 출연) · 각 탭 표시 확인 · `GenRank 원문 ↗` 딥링크 20개(서버 HTML 30개) · 가로 넘침 0 · 10px 미만 0 · 금지 문구 0.
- 교정지 지면: 마감표 체크박스 6개, 1개 체크 시 0/6 → 1/6, `localStorage['ai-chwijae-note:notebook:v1']`에 유디치과 체크리스트 저장(done 1) 확인, D-3. AX 초안 1,707자 생성.
- 현장검증 지면: 내장 샘플 자동 진단 · Before/After · 점수 표시 확인.
- 다크 모드: `data-theme=dark` · body `rgb(20, 19, 17)` · 새로고침 후 유지 · 넘침 0 · 10px 미만 0.
- `/industry/services-health-dental?demo=1`: 200 · 4개 탭 · 순위 호외(호외 1~3면 카드 + 전체 보드) · AI 6인 교차표 · 취재원 지도 · 질문·진술 기록 · 딥링크 17개 · 넘침 0 · 10px 미만 0.
- `/note/not-a-real-id`: 200 · `MISSING_KEY` 오류 패널 + 다시 시도 · 넘침 0.
- 모바일 390×844: 홈·노트(1면·1:1 대조·마감표)·업종·다크 홈 모두 가로 넘침 0 · 10px 미만 0, 탭 바 scrollWidth 685 > clientWidth 358로 가로 스크롤 동작.
- 콘솔 오류 0 · 페이지 오류 0 · 실패 요청 0.
- `GET /opengraph-image`: 200 · `image/png` · 1200×630 · 68,478B.

스크린샷 26장 + 실측 로그: `work/genrank-2027/evidence/amplify-local-v5/` (`01-home-light.png` … `og-image.png`, `verification.txt`, `verification.json`). README용 대표 스크린샷은 `docs/screenshots/`에 v5 23장으로 정리(`01-home-light.png` ~ `23-og-image.png`).

### 13.5 배포

- 로컬 환경에는 `aws` CLI·`@aws-amplifygen3/adapter-nextjs`가 설치되어 있지 않아 Amplify 배포는 CloudShell에서 수행해야 합니다(이전 v4 배포와 동일한 수동 업로드 방식).
- 명령(저장소 루트, CloudShell): `aws amplifygen3 deploy -e production`
- **GenRank.com 재제출 버튼은 누르지 않았습니다.** 메인 에이전트가 결과를 사용자에게 먼저 보여 주고 확인받습니다.

### 13.6 커밋

- `9386085` `feat(v5): AI 6인의 편집국 데스크 — Editorial Print 전면 개편 (발견 엔진·딥링크·OG·재방문 수첩·SEO)` → `git push origin main` 완료 (`64cc753..9386085`). 본 절의 커밋 해시 기록만 담은 후속 docs 커밋이 이어집니다.
