# AI 취재노트 — AI 6인의 편집국 데스크

> **GenRank.com 개발·영상 공모전 2027 · 개발 트랙 출품작** (참가번호 0092 · 한정환)
> 라이브: <https://ai-chwijae-note.amplify.app> · 저장소: <https://github.com/woodeastern2-pixel/ai-chwijae-note>
> GenRank.com API v2 · Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Noto Serif KR + Pretendard Variable + JetBrains Mono · 로그인 없음

2026-12-21에 GenRank 2027 개발 트랙에 처음 제출했고, 12-24 1차 예선 결과(**35.8 / 80**, 예선 통과·공개)를 받은 뒤 같은 날 **v5 「AI 6인의 편집국 데스크」로 전면 개편**했다. 1차 예선은 “브랜드 AI 노출 진단 화면”이라는 흔한 형식 때문에 독창성 0.0/10, 제목·배지 앞 이모지와 네온 유리 장식 때문에 디자인 0.8/10을 받았다. 그래서 v5는 숫자를 나열하는 진단 화면을 버리고, **진짜 탐사보도 신문사 편집국의 교차취재 사건 파일 + 주간 기사 마감장**으로 컨셉·문구·디자인·분석 엔진을 통째로 바꿨다.

왜 교차취재 편집국인가. 가게 주인이 “AI에게 물어봤더니 우리 가게가 안 나온다”는 사실만 알면 다음에 무엇을 해야 할지 모른다. AI 취재노트는 ChatGPT·네이버 AI 브리핑·Claude·Gemini·구글 AI 개요·네이버 AI탭 — **AI 6인의 답변을 서로 대조하는 기자**처럼 행동한다. AI 1~2곳만 우리를 부른 **단독 보도 질문**, AI마다 1위가 다른 **진술 불일치**, 인용이 한 도메인에 쏠린 **취재원 집중 경보(SPOF·HHI)**, 같은 답변에 함께 불리는 **공동 출연**을 찾아 이번 주 1면 톱기사로 쓴다. 그 위에 기존의 강점인 1:1 질문별 승패 대조, 인용 출처 분석, 초안 생성, 실시간 페이지 AI 가독성 진단을 편집국 지면으로 다시 엮었다. 모든 데이터는 GenRank.com API v2 응답만으로 계산하며, 서버에서만 호출한다.

![AI 취재노트 1면](docs/screenshots/01-home-light.png)

---

## 한 번 눌러 바로 열어 보기 (심사위원용)

홈(`/`)의 “한 번 눌러 바로 열어 보기” 칩은 `2026-52주(2026-12-20)` 에디션 공개 응답을 저장한 **주간 스냅샷(`data/seed/`)** 으로 열린다(API 키·검색 불필요, API 호출 0회). 검색창에서 다른 브랜드를 찾으면 서버가 GenRank.com API v2를 실시간으로 읽는다.

| 버튼 | 주소 | 보여 주는 것 |
|---|---|---|
| 유디치과 (치과 2위) | `/note/42b4fe17-bb5f-47cf-b74a-ddcb6737f80f?demo=1` | 1면 톱기사(Gemini 단독 보도) · 단독 보도·진술 엇갈림·취재원 집중도·공동 출연 브리핑 · 6개 지면 · 주간 마감표 |
| 서울대학교치과병원 (치과 1위) | `/note/985a9c57-39ac-4444-9259-99c371000639?demo=1` | 1위 브랜드의 1면과 1:1 대조 |
| 준오헤어 (미용실 1위) | `/note/61887c16-3078-4d3f-aab1-24fce6e19c63?demo=1` | 미용실 편 1면·교차취재 |
| 컴포즈커피 (카페 및 베이커리 1위) | `/note/2c441e63-29f9-4098-ad0e-30a228c02e07?demo=1` | 카페 편 1면 |
| 치과 업종 취재지도 | `/industry/services-health-dental?demo=1` | 순위 호외 · AI 6인 교차표 · 취재원 지도 · 질문·진술 기록 |
| 미용실 / 카페 업종 | `/industry/services-beauty-hair?demo=1` · `/industry/places-cafes?demo=1` | 같은 구성의 업종 취재지도 |

### 스크린샷

| 1면(라이트) · 내 취재수첩 | 1면 톱기사 | 교차취재 브리핑 |
|---|---|---|
| ![1면](docs/screenshots/02-home-notebook-light.png) | ![1면 톱기사](docs/screenshots/04-note-front-light.png) | ![교차취재 브리핑](docs/screenshots/05-note-briefing-light.png) |

| 교차취재 · AI 6인 | 1:1 대조 · 승패 | 취재원 · 인용 출처 |
|---|---|---|
| ![AI 6인](docs/screenshots/06-note-cross-light.png) | ![1:1 대조](docs/screenshots/07-note-duel-light.png) | ![취재원](docs/screenshots/08-note-sources-light.png) |

| 교정지 · 초안·마감표 | 현장검증 · 페이지 진단 | 야간 편집국(다크) |
|---|---|---|
| ![교정지](docs/screenshots/09-note-desk-light.png) | ![현장검증](docs/screenshots/11-note-audit-light.png) | ![다크](docs/screenshots/12-note-dark.png) |

| 순위 호외 | AI 6인 교차표 | 질문·진술 기록 |
|---|---|---|
| ![순위 호외](docs/screenshots/13-industry-ranking-light.png) | ![교차표](docs/screenshots/14-industry-matrix-light.png) | ![질문·진술](docs/screenshots/15-industry-questions-light.png) |

| 오류 화면 (`/note/not-a-real-id`) | 모바일 390px 1면 | 모바일 마감표 |
|---|---|---|
| ![오류 화면](docs/screenshots/16-error-note-not-real.png) | ![모바일 1면](docs/screenshots/18-mobile-note-front-light.png) | ![모바일 마감표](docs/screenshots/19-mobile-note-desk-light.png) |

| 모바일 업종 | 모바일 야간 | OG 이미지 1200×630 |
|---|---|---|
| ![모바일 업종](docs/screenshots/21-mobile-industry-light.png) | ![모바일 야간](docs/screenshots/22-mobile-home-dark.png) | ![OG 이미지](docs/screenshots/23-og-image.png) |

전체 스크린샷 목록: [`docs/screenshots/`](docs/screenshots) (23장) · 검증 로그: [`docs/VERIFICATION.md`](docs/VERIFICATION.md)

---

## v5 「AI 6인의 편집국 데스크」 구성

### 지면(탭)

- **브랜드 노트 — 6개 지면** (모바일 390px에서 가로 스크롤)
  1. `1면 · 취재 요약` — 1면 톱기사, 데스크 브리핑, 교차취재 브리핑(단독 보도·진술 불일치·취재원 집중도·공동 출연), 차트 데이터판, 이번 주에 고칠 페이지 3장, 순위표
  2. `교차취재 · AI 6인` — AI 6인 실제 답변 인스펙터(부른 순위·인용 URL·원문), 질문 카드, 업종 AI별 언급 교차표
  3. `1:1 대조 · 승패` — 1위·경쟁사와 질문별 1:1 승패, 역전 후보 Top 3
  4. `취재원 · 인용 출처` — 우리 답변의 인용 도메인·유형, 업종 인용 지도, AI 서비스별 취재 경로
  5. `교정지 · 초안·마감표` — 주간 마감 체크리스트·재방문 변화 추적, 네이버 블로그·FAQ·JSON-LD·체크리스트 초안 생성기
  6. `현장검증 · 페이지 진단` — 실시간 URL/HTML AI 가독성 진단, 미언급 질문 커버리지, Before → After 시뮬레이션
- **업종 취재지도 — 4개 지면**: `순위 호외` · `AI 6인 교차표` · `취재원 지도` · `질문·진술 기록`

### 새 발견 엔진 — `lib/report/newsroom.ts` (순수 함수 + 단위 테스트)

| 발견 | 함수 | 계산 방식 (GenRank API 응답만 사용) |
|---|---|---|
| 단독 보도 · AI 간 진술 불일치 | `computeExclusiveMentions` | 질문별 AI 언급 통계(`/entities/{id}/overview` + `/categories/{key}/questions`)에서 응답 AI 3곳 이상 중 **1~2곳만 우리를 부른 질문**을 찾아 “ChatGPT 단독 보도” 카드로. `/questions/{slug}/results`의 AI별 1위 엔티티가 서로 다른 질문은 “AI 6인 진술 엇갈림”으로 정리(우리 미언급 질문 우선) |
| 단일 출처 의존도 경고 (SPOF) | `computeSourceConcentration` | 우리를 부른 답변의 인용 도메인(`/entities/{id}/graph` sources)에서 상위 1개 비중·상위 3개 비중·HHI(0~10000)를 계산해 `취재원 1곳 집중 경보`(1곳 ≥50% 또는 HHI ≥4000) / `취재원 편중 주의`(≥30% 또는 ≥2500) / `취재원 분산 양호` 판정. 1위만 인용하고 우리 답변엔 없는 **사각지대 도메인**을 교정 빨간펜으로 표시 |
| 공동 출연 / 반사 노출 | `computeCoMentionBrief` | `co_mentions`에서 같은 답변에 가장 자주 함께 불린 브랜드와 횟수, 업종 1위와 `동반 노출`/`분리 노출` 관계를 문장으로 설명 |
| 1면 톱기사 | `buildLeadStory` / `buildNewsroom` | 위 발견을 우선순위(단독 보도 → 진술 엇갈림 → 취재원 집중 경보 → 공동 출연 → 일반)로 종합해 kicker·headline·deck·body·숫자판을 생성 |

### 내 취재수첩 — `lib/report/notebook.ts` + `components/notebook/*` (브라우저 `localStorage`)

- 저장 키: **`ai-chwijae-note:notebook:v1`** (브라우저에만 저장, 서버 전송 없음)
- 브랜드 열람 시 `buildChecklist(report)`가 이번 주 발행·수정할 **취재원(사각지대 도메인)·초안(미언급 질문)·페이지(홈페이지 진단)** 체크리스트를 만들고, 마지막으로 저장된 주차·순위·점수·언급률 스냅샷과 현재 값을 비교(`diffSnapshots`)해 변화(순위 ▲▼·점수·언급률 %p)를 보여 준다. 같은 주 재열람이면 직전 에디션 추이(`trendDelta`)를 함께 표시.
- 홈(`/`) 상단 **「내 취재수첩」 바**: 최근 열람 브랜드(발행호·순위·마감 진행률 n/n) + **다음 에디션 발행 D-N**(일요일 00:00 KST 기준, 12-24 기준 D-3). 처음 방문자는 비어 있을 때 유디치과 1면 기사로 바로 진입.

### GenRank.com 개별 페이지 딥링크 — `lib/genrank/links.ts`

2026-12-24 실제 `https://www.genrank.com/ko-kr/e/유디치과` 페이지에서 검증된 패턴만 사용한다. 모든 값은 `encodeURIComponent`로 경로 세그먼트를 인코딩한다.

| 대상 | 패턴 | 붙는 곳 |
|---|---|---|
| 브랜드 | `https://www.genrank.com/ko-kr/e/{slug 또는 이름}` | 브랜드 헤더, 순위표 행, 순위 호외 카드 |
| 업종 | `https://www.genrank.com/ko-kr/c/{categoryKey}` | 업종 헤더, 출처 바 |
| 질문 | `https://www.genrank.com/ko-kr/q/{questionSlug}` | 질문 카드, 업종 질문 기록, 1:1 승패 행, AI 6인 인스펙터, 교차취재 브리핑 |

딥링크 라벨은 `GenRank 원문 ↗`로 통일했다(`GENRANK_LINK_LABEL`). 유디치과 데모 노트 HTML에는 `/ko-kr/` 딥링크가 30개, 치과 업종 페이지에는 22개 들어 있다.

### 디자인 시스템 — 한국 탐사보도 브로드시트(Editorial Print)

- **라이트(기본)**: 신문 용지 `#f7f4ee`, 카드 `#fffdf9`, 잉크 `#171614`, 보조 잉크 `#4b4842`, 뮤트 `#6d685f`, 1px 룰라인 `#d3cdc2`·진한 룰라인 `#171614`, 교정 빨간펜 `#b83227`, 딥 틸 `#1f4e5f`, 딥 포레스트 `#1f5a3e`, 앰버 `#8f5e0a`
- **다크(야간 편집국)**: 캔버스 `#141311`, 카드 `#1c1b18`, 잉크 `#eee9df`, 교정 빨간펜 `#e05a4d`, 틸 `#6ab0c2`, 룰라인 `#34322d`
- **타이포그래피**: 헤드라인·기사 제목 **Noto Serif KR**(Google Fonts) + 본문 **Pretendard Variable** + 발행호·수치·증거번호 **JetBrains Mono**(`tabular-nums`)
- **마스트헤드**: `AI 취재노트 | 2026-52호 · GenRank.com 지수 기반 편집국` + 3px 이중 괘선(`.masthead-rule`), 라이트/다크 토글(모바일은 `낮`/`밤`), 첫 페인트 전 테마 적용으로 FOUC 없음
- **제거한 것**: 이모지(탭·제목·배지 앞), 유리 효과 카드, 네온 빛 배경, 그리드 배경, 텍스트 그라데이션, 네온 인디고/시안 그라데이션, 상투적인 화면 문구 — 저장소 `app/ components/ lib/` 전체 grep 0건
- 인쇄(`@media print`)는 다크 모드에서도 흰 종이·검은 잉크로 출력하고 헤더·버튼(`.no-print`)을 숨긴다.

### 검색 노출(SEO)

- `app/opengraph-image.tsx` — Next.js `ImageResponse`로 만든 **1200×630 PNG**. 따뜻한 신문 용지 톤 + `AI 취재노트` 제호 + `AI 6인의 교차취재 편집국` 카피. 한글 글리프는 Noto Serif KR TTF 서브셋(117자, 73KB)을 `lib/og-font-data.ts`에 base64로 심어 서버리스에서도 항상 렌더된다(재생성 명령은 파일 주석).
- `app/note/[id]/page.tsx`·`app/industry/[key]/page.tsx`의 `generateMetadata` — 동적 `title`, `description`, `openGraph`(이미지 포함), `twitter: { card: 'summary_large_image' }`, `alternates.canonical`
- `app/sitemap.ts`(홈·업종 3곳·데모 브랜드 4곳 = 8 URL), `app/robots.ts`(전체 허용, `/api/` 제외, sitemap·host)
- `app/layout.tsx` — `metadataBase: new URL('https://ai-chwijae-note.amplify.app')`, `openGraph.images`, `twitter.card: 'summary_large_image'`

---

## 로컬 실행

```bash
git clone https://github.com/woodeastern2-pixel/ai-chwijae-note.git && cd ai-chwijae-note
npm install
npm run dev        # http://localhost:3000 (키 없이도 저장된 스냅샷으로 모든 데모 열림)
```

```bash
npm test           # node --import tsx --test tests/*.test.ts — 38개 단위 테스트
npm run typecheck  # tsc --noEmit
npm run build      # next build (production)
npm start          # next start -p 3000
```

### 환경변수

| 변수 | 필수 | 설명 |
|---|---|---|
| `GENRANK_API_KEY` | 실시간 기능에 필요 | GenRank.com API v2 키. **없어도** 저장된 주간 스냅샷(`data/seed/`)으로 데모가 열리고, 키가 필요한 기능(새 브랜드 검색·노트)은 `MISSING_KEY` 오류 화면을 낸다. 값은 저장소·로그·스냅샷 어디에도 저장하지 않는다 |
| `GENRANK_API_BASE` | 아니오 | 기본 `https://www.genrank.com/api/v2` |
| `GENRANK_CACHE_DIR` | 아니오 | 서버 디스크 캐시 경로(기본 `.cache/genrank`) |
| `GENRANK_SEED_DIR` | 아니오 | 스냅샷 경로(기본 `data/seed/responses`) |
| `GENRANK_MIN_INTERVAL_MS` | 아니오 | 업스트림 요청 간격(기본 0). `npm run prefetch:seed`가 2100ms로 켜서 30회/분 한도 아래로 유지 |
| `PORT` | 아니오 | `next start` 포트 |

서버 캐시 TTL: 에디션 응답 6시간, 카테고리 목록·방법론·검색 24시간, 런 상태 1시간. ETag `If-None-Match` 재검증, 30일 이내 저장본은 stale 폴백, 시드 스냅샷은 최후 폴백.

---

## API 엔드포인트

세 엔드포인트 모두 Node.js 런타임·`dynamic = 'force-dynamic'`, JSON 응답. **인증 없음**(공개 조회용)이며 GenRank.com API 키는 서버 환경변수로만 사용한다.

### `GET /api/search`

GenRank.com 지수에서 브랜드 이름으로 엔티티를 찾는다.

| 항목 | 내용 |
|---|---|
| 요청 | `GET /api/search?q=<이름 2~100자>` |
| 성공 응답 200 | `{ q, mode: 'live' \| 'seed', entities: [{ id, slug, name, type, categories:[{key,name}], inclusionRate, trials, mentions, questions, matchKind, matchScore, fallback:false }], error: null }` |
| 짧은 입력 | `q`가 2자 미만이면 `{ q, mode: 'idle', entities: [], error: null }` (200) |
| 오류 시 200 | `{ q, mode: 'fallback' \| 'error', entities: [...저장된 데모 브랜드 일치분], error: { code, message } }` — `mode:'fallback'`이면 스냅샷으로 열 수 있는 브랜드를 돌려준다 |
| 오류 코드 | `MISSING_KEY`, `RATE_LIMITED`, `QUOTA_EXCEEDED`, `UNAVAILABLE`, `TIMEOUT`, `NETWORK`, `UNAUTHORIZED` |
| 레이트 리밋 | 자체 제한 없음. 업스트림 GenRank.com 한도(분 30·일 1,000·월 10,000)에 걸리면 위 오류 코드로 안내. 결과는 24시간 캐시 |

### `POST /api/audit`

실시간 URL·HTML 페이지의 AI 가독성 진단 + 보강 시뮬레이션.

| 항목 | 내용 |
|---|---|
| 요청 본문 (JSON) | `{ mode?: 'url' \| 'html' \| 'sample', url?, html?, htmlBase64?, sample?: 'before' \| 'after', context?: { brand?, category?, website?, questions?: [{ slug?, text }] } }` — `context.questions`는 최대 12개·각 200자. HTML은 UTF-8을 base64로 감싼 `htmlBase64`로 보내는 것을 권장(AWS WAF의 HTML 본문 검사 403 우회, 일반 `html`도 하위 호환) |
| 성공 응답 200 | `{ ok: true, mode: 'url' \| 'html' \| 'sample', sample?, fetch: { url, finalUrl, status, contentType, charset, bytes, truncated, elapsedMs } \| null, analysis: { score(0~100), grade, checks[17], coverage[], coverageSummary, summary[], ... }, after: { score, grade, jsonLdCode, faqHtml, replacements[], ... } \| null }`. `sample` 모드는 `fetch: null` |
| 오류 응답 | `{ ok: false, error: { code, message, hint, fallback: ['html','sample'], upstreamStatus?, finalUrl? } }` |
| 상태 코드 | `405 METHOD_NOT_ALLOWED`(GET 등) · `400 INVALID_INPUT`/`INVALID_URL`/`SSRF_BLOCKED` · `413 PAYLOAD_TOO_LARGE`(요청 1.5MB 초과, HTML 1MB 초과) · `429 RATE_LIMITED`(IP당 분 20회) · `200 ok:false`에 `BOT_BLOCKED`(401/403/429/503·챌린지 페이지, `fallback:['html','sample']`), `TIMEOUT`(8초), `NETWORK`, `HTTP_ERROR`, `NOT_HTML`, `TOO_MANY_REDIRECTS`(최대 3회) |
| 레이트 리밋 | IP당 **분 20회**(메모리 맵, 1분 창) · 요청 본문 1.5MB · 응답 1MB 절삭 · 타임아웃 8초 |
| SSRF 가드 | http/https만, 포트 80/443만, URL 자격증명 금지, localhost·`*.local`·`*.internal`·메타데이터 호스트 차단, 사설·루프백·링크로컬·CGNAT·벤치마크·멀티캐스트·IPv6 ULA/링크로컬/IPv4-mapped/NAT64 차단, **DNS 응답 전체 검증 후 검증된 IP로 연결 고정**(리바인딩 방지), 리다이렉트 매 홉 재검증 |

### `GET /api/compare`

1:1 질문별 승패 비교에서 다른 경쟁사를 고를 때 그 브랜드의 질문별 4주 통계만 돌려준다(우리 쪽 계산은 브라우저에서 같은 순수 함수 `lib/report/headToHead.ts`로 수행).

| 항목 | 내용 |
|---|---|
| 요청 | `GET /api/compare?rivalId=<UUID>&demo=1` (`demo=1`이면 스냅샷 우선) |
| 성공 응답 200 | `{ ok: true, rival: { id, slug, name }, questions: [{ slug, text, inclusionRate, meanRank, models:[{ model_id, mentions, trials }] }], cache }` |
| 오류 응답 | `400 { ok:false, error:{ code:'INVALID_INPUT', message } }` (UUID 형식 오류) · `200 { ok:false, error:{ code, message } }` — `MISSING_KEY`, `NOT_FOUND`, `RATE_LIMITED`, `QUOTA_EXCEEDED`, `UNAVAILABLE`, `TIMEOUT`, `NETWORK`, `UNKNOWN` |
| 레이트 리밋 | 자체 제한 없음. 업스트림 `/entities/{id}/overview` 1회 호출·6시간 캐시. 최근 호출은 브라우저 세션에만 저장 |

### 서버가 읽는 GenRank.com API v2 경로

| 경로 | 쓰임 |
|---|---|
| `/entities/search` | 브랜드 검색 |
| `/entities/{id}/overview` | 브랜드 순위·요약·질문별 통계·공동 언급·추이·최근 런 |
| `/entities/{id}/graph` | 브랜드를 부른 답변의 인용 출처·공동 출연 |
| `/categories/{key}/rankings` · `/matrix` · `/citations` · `/questions` | 업종 순위 호외·AI 6인 교차표·취재원 지도·질문 기록 |
| `/questions/{slug}/results` | 질문별 AI 6인 실제 답변·엔티티·인용 |
| `/categories` · `/methodology` · `/runs` | 업종 분류·방법론 버전·주간 런 상태 |

---

## 오류 화면 · 폴백

| 상태 | 어디서 | 화면·근거 | 스크린샷 |
|---|---|---|---|
| `MISSING_KEY` (키 없음) | 노트·업종·검색 | “서버에 GenRank.com API 키가 설정되지 않았습니다” + 운영자 안내 + 저장된 스냅샷은 열린다는 안내 + [다시 시도]·[홈으로]. 존재하지 않는 id도 키가 없으면 이 화면(`/note/not-a-real-id`) | [16-error-note-not-real.png](docs/screenshots/16-error-note-not-real.png) |
| `NOT_FOUND` / `GONE` | 노트·업종 | “요청한 데이터를 GenRank.com 지수에서 찾지 못했습니다” / “이 브랜드는 지수에서 제외되었습니다” (키가 있을 때) | — |
| `RATE_LIMITED` (429) | 노트·업종·비교·검색 | “잠시 요청이 몰렸습니다 (분당 호출 한도)”, `Retry-After` 초 안내, 캐시된 노트는 즉시 열림 안내 | — |
| `QUOTA_EXCEEDED` | 노트·업종·검색 | 일일 1,000건·월간 10,000건 한도 소진 + 한도 해제 시각. 그동안 저장된 스냅샷 이용 안내 | — |
| `UNAVAILABLE`·`TIMEOUT`·`NETWORK`·`BAD_RESPONSE` | 노트·업종 | 일시 장애 안내. 서버는 30일 이내 저장본·시드로 폴백하고 화면 상단 신선도 라벨을 `지연 표시`(stale)·`저장된 스냅샷`으로 바꾼다 | — |
| 업종 미분류 | 노트 | “아직 {브랜드}에 순위가 매겨진 업종이 없습니다” + 업종 취재지도 바로가기 | — |
| 미언급(0회) 상태 | 노트 1면 | “아직 AI 답변에 이름이 없습니다” 배너 + 1면 톱기사(첫 등록 전) + 같은 업종 1위 벤치마크 | — |
| 빈 검색 결과 | 검색 드롭다운 | “이 이름으로는 GenRank.com 지수에서 브랜드를 찾지 못했습니다” + 업종 취재지도 링크 | — |
| 봇 차단 `BOT_BLOCKED` | 현장검증 | 401/403/429/503·챌린지 페이지면 `fallback: ['html','sample']` — **HTML 소스 직접 붙여넣기**(base64 전송)와 **내장 샘플**(미보강/보강)로 즉시 체험 | [11-note-audit-light.png](docs/screenshots/11-note-audit-light.png) |
| 경로 없음 (404) | 임의 경로 | 커스텀 `not-found` — “그 페이지는 노트에 없습니다” + 홈·업종 링크 | — |
| 예기치 못한 오류 | 라우트 `error.tsx` | `RouteErrorView` — “노트를 그리는 중 예기치 못한 오류가 났습니다” + 오류 코드 + [다시 시도] | — |

검증 기록은 `docs/VERIFICATION.md`(v5 절)와 `work/genrank-2027/evidence/amplify-local-v5/verification.txt`에 있다.

---

## 디렉토리 구조 (v5 추가분 표시)

```
app/
  layout.tsx                 메타데이터(metadataBase·OG·twitter·canonical)·폰트·테마 초기화
  globals.css                Editorial Print 토큰 (라이트 #f7f4ee / 다크 #141311)
  page.tsx                   홈 1면 + 내 취재수첩 바 + 편집국 데스크 소개 + 업종 취재지도
  opengraph-image.tsx        ★ 1200×630 OG 이미지 (ImageResponse + Noto Serif KR 서브셋)
  sitemap.ts · robots.ts     ★
  not-found.tsx · error.tsx
  note/[id]/page.tsx         generateMetadata ★ + 노트(업종 미분류 폴백)
  industry/[key]/page.tsx    generateMetadata ★ + 업종 취재지도
  api/search/route.ts · api/audit/route.ts · api/compare/route.ts
  icon.svg
components/
  SiteHeader.tsx · SiteFooter.tsx    마스트헤드(제호·이중 괘선)와 판권면
  note/NoteDashboard.tsx             ★ 6개 지면(1면·교차취재·1:1 대조·취재원·교정지·현장검증)
  newsroom/LeadStory.tsx             ★ 1면 톱기사 조판
  newsroom/NewsroomBriefing.tsx      ★ 단독 보도·진술 불일치·취재원 집중도·공동 출연
  notebook/NotebookBar.tsx           ★ 홈 「내 취재수첩」 바 (localStorage)
  notebook/WeekNotebook.tsx          ★ 주간 마감표 · 재방문 변화 추적
  IndustryDashboard.tsx              ★ 업종 4개 지면(순위 호외·AI 6인 교차표·취재원 지도·질문·진술 기록)
  QuestionHeadToHead.tsx · AIAnswerInspector.tsx · AXWorkbench.tsx · PageAuditPanel.tsx
  QuestionCards.tsx · RankingsTable.tsx · SurfaceMatrix.tsx · CitationTypes.tsx · CitationDomains.tsx
  SurfacePaths.tsx · SourceList.tsx · IndustryQuestions.tsx · charts/*
lib/
  report/newsroom.ts         ★ 발견 엔진 (exclusiveMentions·sourceConcentration·coMentionBrief·lead)
  report/notebook.ts         ★ 내 취재수첩 순수 함수 (체크리스트·스냅샷 diff·D-N)
  genrank/links.ts           ★ GenRank.com 딥링크 (/ko-kr/e/, /c/, /q/)
  og-font-data.ts            ★ OG 폰트 base64 (assets/fonts/NotoSerifKR-og-subset.ttf에서 생성)
  report/buildNote.ts · buildIndustry.ts · headToHead.ts · rules.ts · edition.ts · format.ts
  genrank/client.ts · api.ts · cache.ts · labels.ts · types.ts
  ax/context.ts · ax/drafts.ts · audit/*
tests/                       format·rules·ax·audit·headToHead + newsroom ★ (links·notebook·발견 엔진)
data/seed/                   2026-52주 주간 스냅샷 41개 응답
docs/                        VERIFICATION.md · screenshots/ (v5 23장)
assets/fonts/                OG 서브셋 폰트 + 사용 글리프(og-chars.txt)
scripts/prefetch-seed.ts     스냅샷 수집
```

---

## 검증 요약 (2026-12-24 · 로컬 프로덕션 서버)

| 항목 | 결과 |
|---|---|
| `npm run typecheck` | 통과 (오류 0) |
| `npm test` | **38 / 38 통과** — `tests/newsroom.test.ts` 10개(링크 패턴·단독 보도·진술 엇갈림·집중도/HHI·공동 출연·스냅샷 통합·수첩 직렬화·diff·D-N·체크리스트) 포함 |
| `npm run build` | 통과 — `/`, `/api/search`, `/api/audit`, `/api/compare`, `/note/[id]`, `/industry/[key]`, `/opengraph-image`, `/robots.txt`, `/sitemap.xml`, `/icon.svg`, `/_not-found` |
| `GET /` · `/note/{유디치과}?demo=1` · `/industry/services-health-dental?demo=1` · `/note/not-a-real-id` | 전부 200 |
| `GET /opengraph-image` | 200 · `image/png` · **1200×630** · 68,478B |
| 탭 | 노트 6개(`1면 · 취재 요약` … `현장검증 · 페이지 진단`) · 업종 4개(`순위 호외` … `질문·진술 기록`) |
| 유디치과 1면 톱기사 | “디지털 임플란트로 유명한 치과 어디야?” — AI 6인 중 Gemini 단독 보도 |
| 교차취재 브리핑 | 단독 보도 2건(ChatGPT·AI 개요만 불렀다 포함) · 진술 엇갈림 1건(사랑니 발치 질문, 1위 4곳) · 취재원 분산 양호(1위 guro-ud.co.kr 10% · HHI 532 · 도메인 30) · 공동 출연 1위 오스템임플란트 13답변 · 1위와 분리 노출 |
| 주간 마감표 | 체크박스 6개 · 체크 시 0/6 → 1/6 · `localStorage['ai-chwijae-note:notebook:v1']` 저장 확인 · D-3 |
| 홈 「내 취재수첩」 바 | 첫 방문: 빈 상태 + 데모 링크 + D-3 / 노트 열람 후: `유디치과 2026-52호 · 2위 · 마감 1/6` |
| 가로 넘침 · 10px 미만 글자 | 데스크톱·모바일(390×844) 전 페이지 **0 · 0** (모바일 탭 바 scrollWidth 685 > 358, 가로 스크롤 동작) |
| 금지 문구 잔존 | 렌더 HTML·화면 텍스트 **0건**, 소스(`app/ components/ lib/`) grep **0건** (제거 목록은 `docs/VERIFICATION.md` v5 절) |
| 이모지(탭·제목·배지) | 화면 0건 |
| 콘솔 오류 · 페이지 오류 · 실패 요청 | **0 · 0 · 0** |
| 다크 모드 | `data-theme=dark` · body `rgb(20,19,17)` · 새로고침 후 유지 · 넘침 0 |

---

## GenRank.com 연결과 데이터 윤리

- 모든 수치에 측정 주(`2026-52주` · `2026.12.20`)와 방법론 버전(`Methodology 7.2`), 다음 에디션(`2026.12.27 · v7.3`), 신선도 라벨(실시간/캐시/스냅샷/지연)을 표시한다.
- “관찰”(API 응답의 사실)과 “추천 행동·초안”(가설)을 카드에서 나눠 쓴다. AI 추천 순위는 품질·판매 순위가 아니며 인과관계를 보장하지 않는다.
- GenRank.com API는 서버에서만 호출하고, 응답 값을 원본과 다르게 바꿔 제시하지 않는다. 브랜드별 인용은 GenRank API가 제공하는 단위(도메인) 그대로 보여 준다.
- 검색어·브랜드 id는 URL 경로에만 쓰고, `context` 본문은 최대 길이로 잘라 진단에만 사용한다. `localStorage` 수첩은 브라우저 밖으로 나가지 않는다.
- GenRank.com 공모전 2027 개발 트랙 출품작이며 GenRank.com 공식 서비스가 아니다.

## 배포 — AWS Amplify Hosting

- 라이브: <https://ai-chwijae-note.amplify.app> (Amplify Gen3 `us-east-1`, 앱 `ai-chwijae-note`, `production`). Amplify는 GitHub 자동배포가 아니라 CloudShell 수동 업로드다. `amplify.jsonc`가 `npx @aws-amplifygen3/adapter-nextjs`로 `.amplify` 번들을 만든다.
- 배포 명령(CloudShell, 저장소 루트): `aws amplifygen3 deploy -e production`
- `GENRANK_API_KEY`는 Amplify secret(production·preview)에만 두고 저장소에는 넣지 않는다.

## 공모전 제출 정보

- 참가번호 **0092** · 개발 트랙 출품작 「AI 취재노트 — AI 6인의 편집국 데스크」 · 시연 영상: <https://youtu.be/lWBwk9vB2pA>
- 1차 예선 35.8 / 80(예선 통과·공개, 2026-12-24) → v5 개편 후 재제출 대상.

## 출처

- 데이터: [GenRank.com](https://www.genrank.com) API v2 (`/api/v2/docs.md`) — 한국어 지수, 매주 일요일 00:00 KST 새 에디션
- 폰트: Noto Serif KR · JetBrains Mono (Google Fonts, OFL) · Pretendard Variable (jsDelivr, OFL)
