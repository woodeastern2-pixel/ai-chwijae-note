# 검증 로그 — AI 취재노트 (GenRank.com 공모전 2027 · 개발 트랙)

검증일: **2026-12-21(월)** · 환경: Node.js 24.24.0, npm 11.21.3, Next.js 16.5.3 (Turbopack), React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.5 · 헤드리스 Chromium(playwright-core 1.55) · GenRank.com API v2.11.2 (`2026-52주` · Methodology 7.2)

> 비밀값은 모두 vault 이름 `GENRANK_API_KEY`로만 셸에 주입했으며, 이 문서·저장소·스냅샷 어디에도 키 원문이 없습니다.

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
