# AI 취재노트 — AI 답변 빨간펜 첨삭기

> **GenRank.com 개발·영상 공모전 2027 · 개발 트랙 출품작** (참가번호 0092 · 한정환)
> 라이브: <https://ai-chwijae-note.amplify.app> · 저장소: <https://github.com/woodeastern2-pixel/ai-chwijae-note>
> GenRank.com API v2 · Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Noto Serif KR + Pretendard Variable + JetBrains Mono · 로그인 없음

AI 6곳(ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭)의 **실제 응답 원문**을 교정지 한 장에 펼쳐
`원본 → 빨간펜 첨삭 → 고친 초안` 세 단계로 보여 주는 도구입니다. v7은 여기에 **고친 초안을 직접 고치면 빨간펜이 즉시 다시 채점(X→O)하는 실시간 재첨삭**, GenRank 응답 밖의 **파생 지표 3종**, **재방문·공유 장치 3종**, 교정지 안 **실시간 URL AI 가독성 진단**을 더했습니다.
1차 예선(2026-12-24, 35.8/80)의 항목별 감점표를 근거로 v5(편집국) → v6(빨간펜 교정지) → v6.3(손맛 리파인) → **v7.0(70점대 돌파)**으로 이어졌습니다.

![AI 취재노트 v7 홈 — 빨간펜 교정지와 파생 지표 한 줄](docs/screenshots-v7/01-home-redpen.png)

---

## v7.0 「70점대 돌파 전면 업그레이드」 — 5가지

| # | 업그레이드 | 구현 (파일) | 확인 |
|---|---|---|---|
| 1 | **고친 초안 실시간 빨간펜 재첨삭 (X→O)** — 초안을 직접 고치면 GenRank 실제 데이터에서 뽑은 5개 기준(브랜드명·질문 핵심 기준어 2개·1위 경쟁사만 인용한 출처·자리표시자 실제 값)이 미충족 빨간 취소선/X ↔ 충족 손그림 동그라미 체크로 즉시 전환. 상단 `초안 충족도: 2/5 → 5/5` 실시간 카운터 | `lib/report/draftCheck.ts` · `components/redpen/PenMarks.tsx`(PenCircleCheck) · `components/redpen/RedPenDesk.tsx` | [02-draft-interactive-redpen.png](docs/screenshots-v7/02-draft-interactive-redpen.png) |
| 2 | **파생 지표 3종을 요약 줄에 1줄로** — `일관성 100 · 출처 쟁탈 5곳 · 주간 변동 없음(2위)` 칩을 접힘 없이 노출, 펼치면 **시각 바·스파크라인** 카드 3장 (① AI 일관성 지수 ② 출처 쟁탈전 TOP 3 + GenRank 딥링크 ③ 주간 변화폭) | `lib/report/derived.ts` · `components/redpen/DerivedMetrics.tsx` | [03-derived-metrics-expanded.png](docs/screenshots-v7/03-derived-metrics-expanded.png) |
| 3 | **재방문·공유 장치 3종** — ① 주간 캘린더 리마인더 `.ics`(다음 일요일 00:00 KST · 매주 반복 · 30분 전 알림) ② 교정 리포트 `.md` 내려받기 + `?brand=…&q=…` 공유 URL 복사 ③ 내 취재수첩 지난 열람 비교 배지(`첫 기록 저장됨` / `지난 열람 대비 충족도 5/5→2/5`) | `lib/report/ics.ts` · `lib/report/reportExport.ts` · `lib/report/notebook.ts` · `components/redpen/SheetActions.tsx` | [06-demo-export-ics.png](docs/screenshots-v7/06-demo-export-ics.png) |
| 4 | **교정지 안 슬림 현장검증** — `내 페이지도 빨간펜으로 진단`을 펼쳐 주소를 넣으면 기존 `/api/audit`이 지금 HTML을 실측 → 점수·등급·통과/주의/누락·Before→After 예측을 한 줄로. `전체 진단 열기`로 상세 페이지 현장검증 탭 이동 | `components/redpen/InlineAuditSlim.tsx` · `app/note/[id]/page.tsx`(`?tab=audit`) | [04-url-audit-redpen.png](docs/screenshots-v7/04-url-audit-redpen.png) |
| 5 | **검색 노출·구조화 데이터** — 브랜드별 동적 `og:image`(`/api/og?brand=…&q=…`, 1200×630) · `JSON-LD`(WebApplication + SoftwareApplication) · 공유 URL별 동적 메타데이터 | `app/api/og/route.tsx` · `app/layout.tsx` · `app/page.tsx` · `app/note/[id]/page.tsx` | [07-og-brand-udi.png](docs/screenshots-v7/07-og-brand-udi.png) |

> **v6.3의 깔끔한 단일 시선 미니멀 교정지와 손맛 빨간펜 드로잉 모션**(2.6px 반시계 동그라미 · 0/140/280ms 스태거 · 메모 70% 등장 · 0.34s 높이 슬라이드)은 그대로 유지했습니다. 첫 화면은 여전히 교정지 한 장이며, 새 요소는 요약 줄 아래 1줄 칩과 각주 한 줄뿐입니다.

### v7 스크린샷 (`docs/screenshots-v7/`)

| 01 홈 빨간펜 1440×1000 | 02 초안 실시간 재첨삭 (위 2/5 → 아래 5/5) | 03 파생 지표 펼침 |
|---|---|---|
| ![홈](docs/screenshots-v7/01-home-redpen.png) | ![초안](docs/screenshots-v7/02-draft-interactive-redpen.png) | ![지표](docs/screenshots-v7/03-derived-metrics-expanded.png) |

| 04 교정지 안 URL 진단 | 05 모바일 390×844 | 06 리포트·.ics 내보내기 |
|---|---|---|
| ![진단](docs/screenshots-v7/04-url-audit-redpen.png) | ![모바일](docs/screenshots-v7/05-mobile.png) | ![내보내기](docs/screenshots-v7/06-demo-export-ics.png) |

추가 증빙: 동적 OG 3장(`07-og-brand-udi.png` · `07-og-brand-snu.png` · `07-og-fallback.png`) · 오류 화면 4장(`08-error-missing-key.png` · `09-error-429.png` · `10-search-fallback-429.png` · `11-search-empty.png`) · 실제 내려받은 파일(`demo-report.md` · `demo-reminder.ics`) · 검증 로그(`verify-log.txt` · `verify-errors-log.txt`)

---

## 실행 3줄

```bash
npm install
npm run build && npm run dev        # 또는 npm run build && npm start
npm test && npm run typecheck       # 67 tests · tsc --noEmit
```

- **API 키 없이도 바로 열립니다.** `data/seed/`에 번들된 2026-52주 스냅샷(유디치과·서울대학교치과병원·준오헤어·컴포즈커피)으로 홈·노트·업종 지도가 동작합니다.
- 실시간 GenRank.com 데이터(검색·새 브랜드)를 쓰려면 `GENRANK_API_KEY` 환경변수를 설정하세요(서버 전용 · 브라우저에 노출되지 않음).
- AWS Amplify는 GitHub 자동배포가 아니라 CloudShell 수동 업로드입니다(아래 “배포” 참고).

### 환경변수

| 변수 | 기본값 | 설명 |
|---|---|---|
| `GENRANK_API_KEY` | (없음) | GenRank.com API v2 키. 없으면 저장된 스냅샷 모드로 동작 |
| `GENRANK_API_BASE` | `https://www.genrank.com/api/v2` | 업서버 주소 (오류 상태 검증용 mock 서버로 교체 가능) |
| `GENRANK_CACHE_DIR` | `.cache/genrank` (`VERCEL`이면 `/tmp/genrank-cache`) | 디스크 캐시 폴더 |
| `GENRANK_SEED_DIR` | `data/seed/responses` | 번들 스냅샷 폴더 |
| `GENRANK_MIN_INTERVAL_MS` | `0` | 업서버 호출 간격(스냅샷 생성 스크립트에서 사용) |

---

## API 엔드포인트

| 경로 | 메서드 | 하는 일 | 입력 → 출력 | 한도·보호 |
|---|---|---|---|---|
| `/api/search` | GET | GenRank.com 지수에서 브랜드 실시간 검색. 실패 시 저장된 스냅샷 브랜드로 폴백 | `?q=유디치과` → `{ q, mode: 'live'\|'seed'\|'fallback'\|'error', entities[], error }` | 2자 이상, 100자 제한 · 오류 코드별 한글 안내 |
| `/api/audit` | POST | 실시간 URL/HTML **AI 가독성 진단** + GenRank 질문 커버리지 + Before→After 보강 예측 | `{ mode: 'url'\|'html'\|'sample', url?, html?, htmlBase64?, sample?, context }` → `{ ok: true, analysis, after }` | SSRF 가드(사설 IP·localhost·메타데이터 IP 차단 · DNS 검증 후 IP 고정) · 8초 타임아웃 · 최대 1MB · IP당 분당 20회 · 요청 본문 1.5MB |
| `/api/compare` | GET | 1:1 질문별 승패 비교에서 다른 경쟁사의 질문별 4주 통계 | `?rivalId=<uuid>&demo=1` → `{ ok: true, rival, questions[], cache }` | UUID 검증 · 오류 코드별 한글 안내 |
| `/api/og` | GET | **v7** 브랜드별 동적 `og:image` (1200×630 PNG) | `?brand=<id\|slug\|name>&q=<questionSlug>` → `image/png` | 스냅샷에 없는 브랜드는 일반 카드로 폴백 · `Cache-Control: public, max-age=3600, s-maxage=86400` |
| `/opengraph-image` | GET | 사이트 기본 OG 이미지(정적 ImageResponse) | — → `image/png` | — |
| `/note/[id]` | GET | 브랜드 취재노트(기본 탭: 빨간펜 첨삭기 · `?tab=audit`로 현장검증 바로 열기) | `?demo=1&category=…&tab=…` | 오류 시 `ErrorPanel` + 재시도 버튼 |
| `/industry/[key]` | GET | 업종 순위 호외(AI 6인 교차표·인용 출처 지도) | `?demo=1` | — |
| `/robots.txt` · `/sitemap.xml` | GET | 검색 색인용 (`/api/` 제외, 홈·업종 3곳·브랜드 4곳) | — | — |

---

## v7 새 지표 계산식 (전부 GenRank.com 응답에서만)

### 1. AI 일관성 지수 (0~100)

```
일관성 = 100 × (1 − H / ln N),  H = −Σ p ln p
```
- `N` = 판정에 참여한 AI 수(6), `p` = 각 판정 카테고리의 비율.
- 판정 카테고리는 응답 한 줄에서 파생: `1위` / `N위` / `언급`(4주 통계만 있을 때) / `누락` / `응답 없음` / `기록 없음` (`verdictCategory`, `lib/report/derived.ts`).
- 6곳이 모두 같은 판정 → `H=0` → **100**. 모두 다른 판정 6가지 → `H=ln 6` → **0**.
- 예: 유디치과 기본 질문 `6곳 모두 1위 → 100` · 서울대 기본 질문(`1위 4 · 누락 2`) `→ 64` · 준오헤어(`1위 3 · 7위 2 · 5위 1`, 3갈래) `→ 44`.
- 화면에 계산식과 분포(`1위 6`, `누락 2` …)를 그대로 표시합니다. 일관성은 “얼마나 같은 판정인가”이며 좋고 나쁨과 별개입니다(6곳 모두 누락도 100).

### 2. 출처 쟁탈전 — 경쟁사만 인용된 곳 N곳

- `computeSourceConcentration`(뉴스룸 HHI 엔진)의 **사각지대 도메인**(1위 경쟁사 답변에만 인용되고 우리 답변에는 0회)을 그대로 재사용합니다.
- 인용 횟수 내림차순 TOP 3 도메인 + 유형 + 횟수 + `1위 {경쟁사} GenRank 원문 ↗` 딥링크(`/ko-kr/e/{경쟁사 slug}`)와 `업종 인용 원문 ↗`(`/ko-kr/c/{categoryKey}`).
- 예: 유디치과 → `goodhosrank.com 10회 · 리뷰·중개`, `dental.severance.healthcare 7회`, `kuh.ac.kr 4회`.

### 3. 주간 변화폭 (4주 추이)

- `/entities/{id}/overview`의 `trend[].points[]{week_start, rank, total}` 최근 4주에서:
  - `rankDelta = previous.rank − latest.rank` (양수 = 상승)
  - `avgRank` = 4주 순위 평균(소수 둘째 자리), `vsAvg = avgRank − latest.rank`
  - `spark[i] = (total − rank) / (total − 1)` → 스파크라인
- **포함률 주간 변화는 계산하지 않습니다.** GenRank API는 포함률을 **4주 합산**(`inclusion_rate_4w`, `from_week`~`to_week`)으로만 제공하므로, `4주 포함률 30.8% (2026.11.29 ~ 2026.12.20)`처럼 측정 가능한 값만 표시하고 그 사실을 카드에 1줄로 밝힙니다(`inclusionWeeklyComparable: false`).
- 예: 유디치과 `지난주와 같은 2위 · 4주 평균 2.25위` (추이 `2→3→2→2`).

### 4. 고친 초안 충족도 (X→O 재첨삭)

`buildDraftCriteria`가 GenRank 실제 데이터에서 기준을 만듭니다.

| 기준 | 재료 | 충족 판정 |
|---|---|---|
| 브랜드명 | GenRank.com 브랜드 공식 이름 (예: `유디치과`) | 본문에 이름 포함 |
| 핵심 기준어 ①·② | AI가 받은 질문 원문에서 조사·서술어를 뗀 구체 단어 (예: `네트워크`, `합리적`) | 본문에 어간 포함 |
| 경쟁사만 인용한 출처 | 1위 경쟁사 답변에만 인용된 도메인 TOP 3 (예: `goodhosrank.com` · `dental.severance.healthcare` · `kuh.ac.kr`) | 셋 중 하나 이상 포함 |
| 자리표시자 실제 값 | 자동 초안의 `[주소]`·`[가격]`·`[연락처]` 대괄호 | 대괄호 0개 + 본문 10자 이상 |

- **거짓 충족 방지 규칙**: 질문을 그대로 따옴표로 옮겨 적은 부분(`“…”`)과 대괄호 `[ ]` 안의 단어는 답변으로 세지 않습니다.
- 예: 유디치과 기본 질문의 자동 초안은 `2/5`(브랜드명 + 설명에 이미 있던 `네트워크`), `합리적인`·출처 도메인·대괄호 4개를 채우면 `5/5`.
- 카운터: `초안 충족도: {자동 초안}/5 → {지금 고친 초안}/5`.

### 5. 재방문·공유 장치

- **주간 리마인더 `.ics`**: 다음 발행일 = `weekStart + 7일` 일요일 00:00 KST → UTC `Z` 표기(예: 2026-12-27 00:00 KST = `20261226T150000Z`), `RRULE:FREQ=WEEKLY`, `VALARM -PT30M`, 제목 `AI 취재노트 새 발행호 확인 — {브랜드}`, 설명에 교정지 공유 URL과 GenRank 질문 원문 링크. RFC 5545 줄 접기(75옥타브)·이스케이프 적용.
- **공유 URL**: `/?brand={브랜드 slug}&q={질문 slug}` — 홈이 `initialBrandId`·`initialQuestionSlug`로 해당 교정지를 바로 열고, 동적 `og:image`·제목도 붙입니다.
- **교정 리포트 `.md`**: 요약·첨삭·AI별 판정 표·파생 지표 3종·편집 중인 고친 초안·충족도 체크·GenRank 원문 링크를 담습니다.
- **내 취재수첩 지난 열람 비교**: 브랜드별 질문마다 마지막 기록(충족도·본문·그때의 순위/언급 수)을 `localStorage`(키 `ai-chwijae-note:notebook:v1`의 `drafts`)에 저장. 다시 열면 `첫 기록 저장됨` 또는 `수첩 지난 열람 대비 · 충족도 5/5→2/5` 배지. 고친 초안 본문도 복원됩니다.

---

## 오류 복구 시나리오 (실제 검증)

`scripts/verify-v7-errors.mjs`가 mock 업서버(응답 모드 `rate`/`empty`/`hang`)와 키 없는 서버 2대로 아래를 실제 상태로 만듭니다. 결과: [docs/screenshots-v7/verify-errors-log.txt](docs/screenshots-v7/verify-errors-log.txt) — 실패 0 · 콘솔 오류 0.

| 상태 | 사용자 화면 | 재시도·폴백 | 검증 |
|---|---|---|---|
| **키 없음** (`MISSING_KEY`) | “서버에 GenRank.com API 키가 설정되지 않았습니다” + 운영자 안내(`GENRANK_API_KEY`) | `다시 시도` 버튼 · 홈 링크 · 검색창은 저장된 스냅샷 브랜드로 폴백(`mode: 'fallback'`, “저장된 스냅샷으로 열기”) · 홈은 스냅샷으로 정상 | `missingKey.*` · [08-error-missing-key.png](docs/screenshots-v7/08-error-missing-key.png) |
| **429 분당 한도** (`RATE_LIMITED`) | “잠시 요청이 몰렸습니다 (분당 호출 한도)” · `약 12초 뒤에 다시 열어 주세요` | `다시 시도` + 홈 · 검색창 배너 “분당 한도에 걸렸습니다” + 스냅샷 폴백 항목 · `/api/compare` 한글 안내 | `rate429.*` · [09-error-429.png](docs/screenshots-v7/09-error-429.png) · [10-search-fallback-429.png](docs/screenshots-v7/10-search-fallback-429.png) |
| **타임아웃** (`TIMEOUT`, 9초) | “GenRank.com 응답이 제한 시간 안에 오지 않았습니다” + “몇 분 뒤 다시 시도해 주세요” | `다시 시도` · 홈 스냅샷 정상 | `timeout.*` |
| **검색 결과 없음** | “이 이름으로는 GenRank.com 지수에서 브랜드를 찾지 못했습니다” + 업종별 취재지도 링크 | 스냅샷 브랜드(유디치과 등)는 정확 일치로 폴백 | `empty.*` · [11-search-empty.png](docs/screenshots-v7/11-search-empty.png) |
| **저장본이 오래됨** | `FreshnessNote`가 `stale`·`snapshot`·`cache`를 구분 표시 | 30일 지난 저장본은 거부하고 스냅샷으로 폴백 | `lib/genrank/client.ts` |

---

## GenRank.com 딥링크 패턴 (2026-12-24 실제 페이지에서 검증)

| 대상 | 패턴 | 예 | 쓰이는 곳 |
|---|---|---|---|
| 브랜드(엔티티) | `https://www.genrank.com/ko-kr/e/{slug 또는 이름}` | `/ko-kr/e/유디치과` | 교정지 `브랜드 페이지 ↗` · 출처 쟁탈전 경쟁사 링크 · 노트 머리말 |
| 업종 카테고리 | `https://www.genrank.com/ko-kr/c/{categoryKey}` | `/ko-kr/c/services-health-dental` | 교정지 `업종 원문 ↗` · 출처 쟁탈전 `업종 인용 원문 ↗` |
| 질문 | `https://www.genrank.com/ko-kr/q/{questionSlug}` | `/ko-kr/q/dental-network-brands-affordable` | 교정지 `GenRank 원문 ↗` · 리포트 `.md` · `.ics` 설명 |
| API 문서 | `https://www.genrank.com/api/v2/docs.md` | — | 푸터 · 접힌 지면 안내 |

모든 경로 세그먼트는 `encodeURIComponent`로 인코딩하며 구현은 `lib/genrank/links.ts` 한곳에 모여 있습니다.

---

## 교정지 한 장의 구조 (v6.3 유지 + v7)

- **머리말** — `교정지 · {브랜드} · {주차} 응답 원문` / 질문 한 줄 / 3단 스위치(`원본`·`빨간펜`·`고친 초안`).
- **요약 줄** — 한 줄 요약 + **v7 파생 지표 칩**(`일관성 100 · 출처 쟁탈 5곳 · 주간 …`) + **수첩 배지**(`첫 기록 저장됨` / `지난 열람 대비 …`) / `근거 더 보기`를 펼치면 파생 카드 3장 + 종합 첨삭 + 브랜드 순위 근거.
- **패널(3모드)** —
  - `원본` : AI 6곳 응답 원문 발췌 + 판정(`꼽았다 · N위` / `빼먹음` / `4주 N회`) + 접힌 `출처·순위 보기`.
  - `빨간펜` : 원문 속 이름에 손그림 획(1위 동그라미 · 낮은 순위 밑줄 · 누락 시 1위 경쟁사 취소선) + 누락 바 + 여백 메모. 화면에 들어온 카드부터 0→140→280ms, 스크롤 진입 시 그 카드부터 다시. 메모는 획의 70%에서 등장. `prefers-reduced-motion`에서는 즉시 완성.
  - `고친 초안` : **v7** 실시간 카운터 + 편집 가능한 textarea + 충족 5기준 체크리스트(손그림 동그라미 체크/X) + 남은 자리표시자 + `문장 복사`·`교정수첩에 저장`.
- **v7 슬림 현장검증** — `내 페이지도 빨간펜으로 진단` → 주소 입력 → `/api/audit` 실측 결과 한 줄(점수·등급·보강 후 점수·치명 누락 3개) → `전체 진단 열기`.
- **각주** — 출처·측정 주·Methodology·다음 에디션 + `GenRank 원문 ↗`·`브랜드 페이지 ↗`·`업종 원문 ↗` + **v7 내보내기**(`리포트 .md` · `공유 URL 복사` · `주간 리마인더 .ics`).

### v7이 지킨 금지 사항

- 일반 AI 문구·직역투 0건 — 편집국 한국어(`꼽았다`·`언급한`)만 사용, 금지 문구 검사 소스 grep 0건, 이모지 0건, 오로라·글래스 0건.
- 지어낸 숫자·확인되지 않은 수치 없음 — 모든 값은 GenRank.com API v2 응답(또는 번들 스냅샷)이거나 그 응답에서 계산식을 공개한 파생값입니다.

---

## 검증

| 항목 | 결과 |
|---|---|
| `npm run typecheck` | 통과 (오류 0) |
| `npm test` | **67 / 67** — 기존 50 + v7 신규 17 (`tests/derived.test.ts` · `tests/draftcheck.test.ts` · `tests/ics.test.ts`(리포트 .md 포함) · `tests/v7.test.ts`) |
| `npm run build` | 통과 — `/`, `/api/search`, `/api/audit`, `/api/compare`, `/api/og`, `/note/[id]`, `/industry/[key]`, `/opengraph-image`, `/robots.txt`, `/sitemap.xml` |
| Playwright `scripts/shoot-v7.mjs` (1440×1000 · 390×844) | `hardFails 0` · 콘솔 오류 0 · 실패 요청 0 · 가로 넘침 0 · 금지 문구·이모지 0 — [verify-log.txt](docs/screenshots-v7/verify-log.txt) |
| 오류 상태 `scripts/verify-v7-errors.mjs` | `hardFails 0` · 콘솔 오류 0 — [verify-errors-log.txt](docs/screenshots-v7/verify-errors-log.txt) |
| 동적 OG | `/api/og?brand=…` 200 `image/png` 1200×630 (유디치과·서울대·미지 브랜드 폴백 모두) |
| 공유 URL | `/?brand=유디치과&q=health-dental-best-wisdom-tooth` → 해당 질문 교정지 + 동적 `og:image` |
| `?tab=audit` | 상세 페이지 현장검증 탭 바로 열림 · 교정지 슬림 진단의 `전체 진단 열기`로 전환 |
| 구조화 데이터 | `script[type="application/ld+json"]` 1개 — `@graph`에 `WebApplication` + `SoftwareApplication` |
| 냉정한 자체 재채점 | [docs/SELF_AUDIT_V7.md](docs/SELF_AUDIT_V7.md) |

재현:

```bash
# 1) 빌드 후 스냅샷 모드 서버
npm run build && (node node_modules/next/dist/bin/next start -p 3123 &)
# 2) v7 화면·동작 검증 + 스크린샷 (다른 터미널)
PATH=…/node-v24.24.0-linux-x64/bin:$PATH LD_LIBRARY_PATH=…/pw-libs/usr/lib/x86_64-linux-gnu node scripts/shoot-v7.mjs
# 3) 오류 상태 검증 (mock 업서버·키 없는 서버를 스크립트가 직접 띄움)
node scripts/verify-v7-errors.mjs
```

---

## 데이터·방법론 메모

- GenRank.com 한국어 지수는 **매주 일요일 00:00 KST**에 새 에디션으로 갱신됩니다(이 저장소의 스냅샷: `2026-52주` · `2026-12-20` · Methodology 7.2).
- 이 앱은 **관찰(GenRank.com API 응답 사실)** 과 **추천·초안(가설)** 을 나눠 표시합니다. AI 추천은 품질·판매 순위가 아니며, 본 앱은 GenRank.com 공식 서비스가 아닌 공모전 출품작입니다.
- 브랜드별 인용은 GenRank API가 도메인 단위로만 제공하므로 도메인으로 표시합니다.
- `data/seed/manifest.json`의 브랜드·업종은 2026-52주 스냅샷 기준입니다. `npm run prefetch:seed`로 스냅샷을 다시 만들 수 있습니다.

## 배포 메모

- AWS Amplify Gen3(`us-east-1`, `production`) · GitHub 자동배포가 아니라 CloudShell에 빌드 산출물을 수동 업로드합니다.
- 이번 v7 변경은 **로컬 커밋까지만** 하였고, GitHub 푸시·Amplify 배포·유튜브 시연 재촬영·GenRank 재제출은 대표님 승인 후 진행합니다.

---

## v6.3까지의 이력 (요약)

| 버전 | 핵심 |
|---|---|
| v4 (2026-12-23 1차 제출 · 35.8/80) | 5탭 · 실시간 URL 진단(`/api/audit`) · 1:1 질문 승패(`/api/compare`) |
| v5 「AI 6인의 편집국 데스크」 | 흔한 진단 화면 폐기 → 교차취재 편집국 · 발견 엔진(HHI·단독 보도·진술 불일치) · `localStorage` 내 취재수첩 · 검증 딥링크 · OG(1200×630) |
| v6 「AI 답변 빨간펜 첨삭기」 | 첫 화면을 `원본 → 빨간펜 → 고친 초안` 3단 교정지 한 장으로 |
| v6.1 「빨간펜 한 장에 시선 집중」 | 7층 화면을 3덩어리로 덜어냄 · 얇은 헤더 · 한 줄 요약 |
| v6.2 「빨간펜 드로잉 모션」 | SVG `stroke-dasharray/dashoffset`로 획·메모·스위치 모션 |
| v6.3 「빨간펜 손맛 리파인」 | 반시계 동그라미 + overshoot · 0/140/280ms 리듬 · 70% 메모 팝 · 0.34s 높이 전환 |
| **v7.0 (이번)** | **실시간 재첨삭 · 파생 지표 3종 · 재방문·공유 3종 · 슬림 URL 진단 · 동적 OG·JSON-LD** |

이전 버전의 상세 검증 기록은 [docs/VERIFICATION.md](docs/VERIFICATION.md)에 남아 있습니다.
