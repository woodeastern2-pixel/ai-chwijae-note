# AI 취재노트 — AI가 우리 가게를 부를 때, 어떤 페이지를 읽었을까

> **GenRank.com 개발·영상 공모전 2027 · 개발 트랙 출품작** · GenRank.com API v2 · Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 · Pretendard Variable + Plus Jakarta Sans + JetBrains Mono · 로그인 없음

강서구에서 치과를 운영하는 원장님이 “AI 보고 왔어요”라는 환자를 처음 겪고, Gemini에게 우리 동네 치과를 물어봤다가 1위 병원만 나와서 좌절한 날 여는 도구다. 가게·브랜드 이름을 하나 넣으면 GenRank.com의 인용 출처 데이터를 1분 안에 읽어, AI가 우리 병원을 말할 때 실제로 어떤 페이지를 근거로 대는지(그리고 1위 병원은 어디서 인용되는지)와 이번 주에 고칠 페이지 세 가지를 알려 준다.

지금은 AI에게 물어봐도 “우리 가게가 안 나온다”는 사실만 알 뿐, **왜 안 나오는지·어디를 고쳐야 하는지**를 알 수 없다. AI 취재노트는 그 답을 “AI가 읽은 출처(취재 경로)”에서 찾는다. 브랜드 하나를 열면 ① AI 6곳이 우리를 몇 번 불렀는지, ② 우리를 언급한 답변이 인용한 도메인·유형은 무엇인지, ③ 업종 1위와 무엇이 다른지, ④ 이 업종에서 실제로 많이 인용된 페이지는 어디인지, ⑤ 우리를 부르는 질문과 6곳의 실제 답변·인용은 어떤지, ⑥ 그래서 이번 주에 고칠 페이지 3장은 무엇인지를 보여 준다.

2026-12-21 **UI·AX 전면 리디자인**으로 화면을 모던 AI 가시성 대시보드로 바꿨다 — **라이트 모드**(화이트·슬레이트 하이콘트라스트 SaaS)와 **다크 모드**(`#07080c` 네이비·인디고·시안)를 모두 지원한다. 텍스트 나열 대신 **SVG 데이터 시각화**(6개 AI 언급률 레이더 · 원형 스코어 게이지 · 4주 순위 추이 · 1위 vs 우리 출처 유형 갭 바 차트 · 출처 유형 도넛)를 두고, 처방 카드마다 **[✨ AI 맞춤 초안 생성]**으로 네이버 블로그 초안·공식 FAQ·JSON-LD 스키마·AI 검색 최적화 체크리스트를 이 브랜드의 실제 수치로 즉시 만들어 주는 **AX 액션 워크벤치**와 **AI 답변 인스펙터**(6개 AI 칩으로 순위·인용 URL·답변 원문 비교)를 넣었다. 브랜드 노트는 상단 고정 KPI 스코어보드 + 4개 탭(📊 한눈에 보기 · 🤖 AI 6곳 실제 답변 · ✨ AX 처방 & 초안 생성기 · 🗺️ 인용 출처 맵)으로 시작해, v4에서 ⚔️ 1:1 질문별 승패와 🔬 내 페이지 진단 탭을 더했다(5개 탭). 헤더 우측의 **☀️ 라이트 / 🌙 다크** 토글은 선택을 `localStorage`에 기억하고, `<head>` 인라인 스크립트가 첫 페인트 전에 테마를 적용해 화면 깜빡임(FOUC)이 없습니다. 모든 차트·배지·히트맵·AX 워크벤치·AI 답변 하이라이트는 CSS 변수 시맨틱 토큰으로 연동되며, 인쇄(`@media print`)는 다크 모드에서도 자동으로 흰 배경·검은 글씨로 출력합니다.

**2026-12-21 1위권 업그레이드(v4)** — 심사 기준의 독창성(20점)을 끌어올리기 위해 기존 대시보드·초안기 위에 두 개의 실전 도구를 얹었다. ① **🔬 실시간 URL AI 가독성 진단(`POST /api/audit`)** — 사용자가 브랜드 노트 안에서 실제 페이지 URL(또는 GenRank 데이터에서 뽑은 실제 인용 URL·공식 사이트 칩)을 고르면, 서버가 그 페이지의 HTML을 직접 불러와 메타·JSON-LD(LocalBusiness·FAQPage)·콘텐츠 구조·전화/주소/영업시간/가격 신호를 실측하고, **GenRank.com에서 이 브랜드가 놓치고 있는 미언급 질문별 커버리지(⭕/⚠️/❌)**와 **맞춤 JSON-LD + FAQ를 넣었을 때의 Before→After 점수 상승 시뮬레이션**(복사 가능한 코드 블록)을 보여 준다. ② **⚔️ 1위·경쟁사 1:1 질문별 승패 비교** — 같은 업종 질문마다 우리 브랜드와 1위(또는 드롭다운으로 고른 경쟁사)의 4주 언급률을 나란히 놓고 ‘우리가 이긴 질문 / 비긴 질문 / 1위만 불린 질문 / 1위 우세’로 분류해 필터링하고, **가장 먼저 공략할 역전 후보 질문 Top 3**를 자동으로 골라 초안 생성·페이지 진단으로 연결한다. 브랜드 노트는 상단 고정 KPI 스코어보드 + 5개 탭(📊 한눈에 보기 · 🤖 AI 6곳 실제 답변 · ✨ AX 처방 & 초안 생성기 · 🗺️ 인용 출처 맵 · 🔬 내 페이지 진단)으로 한 화면 안에서 전환한다.

**배포 주소**: [https://ai-chwijae-note.amplify.app](https://ai-chwijae-note.amplify.app) (AWS Amplify Hosting · `us-east-1`) · 로그인 없이 바로 열립니다.

![AI 취재노트 첫 화면](docs/screenshots/01-landing.png)

---

## 한 번 눌러 바로 열어 보기 (심사위원용)

홈(`/`)의 **“한 번 눌러 바로 열어 보기 — 브랜드별 노트 / 업종별 취재지도”** 영역에 있는 칩만 누르면 됩니다. 이 버튼들은 `2026-52주(2026-12-20)` 에디션의 GenRank.com 공개 응답을 저장해 둔 **주간 스냅샷(`data/seed/`)** 으로 열리므로 API 키나 검색어 입력 없이도 즉시 동작합니다(API 호출 0회). 검색창에서 다른 브랜드를 찾으면 서버가 GenRank.com API v2를 실시간으로 읽습니다.

| 버튼 | 주소 | 보여 주는 것 |
|---|---|---|
| **유디치과** (치과 2위) | `/note/42b4fe17-bb5f-47cf-b74a-ddcb6737f80f?demo=1` | AI 코파일럿 인사이트 · 스코어 게이지·레이더·4주 추이 · 1위와 출처 유형 갭(커뮤니티·언론 공백) · AI 답변 인스펙터 · ✨ AX 초안 생성기(블로그·FAQ·JSON-LD·체크리스트) |
| **서울대학교치과병원** (치과 1위) | `/note/985a9c57-39ac-4444-9259-99c371000639?demo=1` | “우리가 1위입니다 — 2위와 비교” · 질문 2개 전환되는 AI 응답 인스펙터 · 질문 증인 |
| **준오헤어** (미용실 1위) | `/note/61887c16-3078-4d3f-aab1-24fce6e19c63?demo=1` | 카테고리 4개 중 기본 업종 · AI별 언급(6곳 중 6곳) · 최다 인용 채널 · AX 초안 |
| **컴포즈커피** (카페 및 베이커리 1위) | `/note/2c441e63-29f9-4098-ad0e-30a228c02e07?demo=1` | 카페 업종의 인용처·질문 방어 카드 |
| **치과 업종 지도** | `/industry/services-health-dental?demo=1` | 랭킹 보드(검색·상승/하락 필터·최대 3곳 비교) · AI 언급 히트맵 · 인용 출처 지도 · 질문 & 실제 답변 |
| **미용실 / 카페 업종 지도** | `/industry/services-beauty-hair?demo=1` · `/industry/places-cafes?demo=1` | 같은 구성의 업종별 취재지도 |

| 유디치과 노트 — 한눈에 보기 (KPI·인사이트·차트) | ✨ AX 처방 & 초안 생성기 |
|---|---|
| ![노트 상단](docs/screenshots/03-note-udi-top.png) | ![AX 초안 생성기](docs/screenshots/04-note-udi-ax.png) |

| 🤖 AI 6곳 실제 답변 인스펙터 | 🗺️ 인용 출처 맵 |
|---|---|
| ![AI 답변 인스펙터](docs/screenshots/05-note-udi-answers.png) | ![인용 출처 맵](docs/screenshots/12-note-udi-citations.png) |

| 업종별 취재지도 (치과) | 비교 뷰 | 검색 드롭다운 |
|---|---|---|
| ![업종 지도](docs/screenshots/06-industry-dental.png) | ![비교 뷰](docs/screenshots/07-industry-compare.png) | ![검색](docs/screenshots/10-search-dropdown.png) |

| 실시간 검색 (리안헤어 · 라이브 API) | 모바일 노트 (390px) | 모바일 AX 드로어 |
|---|---|---|
| ![리안헤어 라이브](docs/screenshots/11-note-live-riahn.png) | ![모바일 노트](docs/screenshots/08-note-udi-mobile.png) | ![모바일 AX](docs/screenshots/09-note-udi-mobile-ax.png) |

| ☀️ 라이트 모드 홈 | ☀️ 라이트 노트 | 🌙 다크 노트 |
|---|---|---|
| ![라이트 홈](docs/screenshots/13-landing-light.png) | ![라이트 노트](docs/screenshots/14-note-udi-light.png) | ![다크 노트](docs/screenshots/15-note-udi-dark.png) |

| ⚔️ 1:1 질문별 승패 (라이트) | 🌙 1:1 승패 (다크) | 🔬 내 페이지 진단 — Before | 🔬 실시간 URL 진단 (유디치과 인용 URL) |
|---|---|---|---|
| ![1:1 승패](docs/screenshots/17-h2h-light.png) | ![1:1 승패 다크](docs/screenshots/18-h2h-dark.png) | ![페이지 진단 Before](docs/screenshots/19-audit-sample-before-light.png) | ![URL 진단](docs/screenshots/20-audit-url-udi-light.png) |

| ⚡ 샘플: JSON-LD·FAQ 보강 후 | 📱 모바일 내 페이지 진단 (390px) |
|---|---|
| ![보강 후](docs/screenshots/22-audit-sample-after-light.png) | ![모바일 진단](docs/screenshots/21-mobile-audit-light.png) |

전체 노트 한 장: [`docs/screenshots/02-note-udi-full.png`](docs/screenshots/02-note-udi-full.png)

**아직 AI가 모르는 가게**를 검색하면(예: GenRank 지수에 없는 이름) 결과가 비어 있고, 그 자리에서 업종별 취재지도로 안내합니다. 이름은 있지만 아직 어느 업종에도 순위가 없는 가게(예: `리안헤어 계양구청점`)는 **업종 미분류** 화면에서 같은 동네·업종 1위와 인용처로 안내합니다. 브랜드가 업종에 있으나 한 번도 불리지 않은 경우에는 “아직 AI 답변에 이름이 없습니다” 배너와 함께 **이 업종에서 먼저 시작할 페이지 3장**(첫 등록·첫 페이지·첫 질문)과 그 처방의 AX 초안을 보여 줍니다.

---

## 화면 구성 — 모던 AI 가시성 대시보드 (2026-12-21 리디자인)

**디자인 톤**: **라이트 모드**(기본, `#f8fafc`/`#ffffff` 배경 · 1px `#e2e8f0` 보더 · 딥 슬레이트 `#0f172a` 텍스트 · 인디고/시안/에메랄드 포인트 — Linear/Vercel/Stripe 계열 라이트 SaaS UI)와 **다크 모드**(`#07080c` 캔버스 + 하얀 헤어라인 + 인디고/시안 포인트, 그리드·오로라 글로우, 글래스 카드). 두 테마 모두 `app/globals.css`의 CSS 변수 시맨틱 토큰(`--bg`·`--surface`·`--border`·`--text-primary`·`--text-secondary`·`--accent`·차트 그리드/라벨·출처 유형·표면 색상)으로 구동되며, 시스템 설정(`prefers-color-scheme`)을 첫 방문 기본값으로 쓰고 헤더 토글로 언제든 바꿀 수 있습니다. 심사위원이 열자마자 “AI 서비스 같다”고 느끼는 Linear/Vercel·Profound/Peec AI·Otterly.AI류 AI 가시성 대시보드를 참고했습니다. **타이포그래피**: 한글 본문·제목 `Pretendard Variable`(dynamic unicode-range subset, jsDelivr CDN), 라틴 디스플레이·숫자 `Plus Jakarta Sans`, 라벨·코드·숫자 `JetBrains Mono`, 숫자는 `tabular-nums`. 접근성·모바일을 위해 10px 미만 글자는 쓰지 않습니다.

### 홈(`/`) — 한 화면 히어로

- 배지 3개(에디션·방법론·다음 에디션) + 헤드라인 “AI가 우리 가게를 부를 때, 어떤 페이지를 읽었을까?” + 실시간 검색바 + 원클릭 데모 칩 4개 + 업종 지도 3개 + 기능 5줄 요약(아래 v4 기능 2개 추가).
- 오른쪽 **라이브 미리보기 카드**는 유디치과 스냅샷을 그대로 그린 원형 스코어 게이지 · 4주 언급률 · AI 6곳 막대 · 순위 스파크라인입니다(API 호출 0회).

### 브랜드 노트(`/note/[id]`) — 고정 KPI + 5탭 대시보드

1. **헤더 · 상단 고정 KPI 스코어보드** — 브랜드 이름·업종 탭·에디션 카드·`출처: GenRank.com · 2026-52주 (2026.12.20 에디션) · Methodology 7.2 · 다음 에디션 2026.12.27 · v7.3`·데이터 신선도(스냅샷/캐시/실시간)를 표시하고, 스크롤해도 **업종 순위(변동·스파크라인) · GenRank 점수 · 4주 언급률 · 불러준 AI · 1위 격차**와 5개 탭이 상단에 고정됩니다.
2. **📊 한눈에 보기 (차트·1:1 승패)** — ✨ **AI 코파일럿 인사이트 배너**(“지금 이 브랜드가 1위를 따라잡으려면 딱 이것부터” + 핵심 수치 칩 + 초안 생성 버튼), 원형 **스코어 게이지**(1위 대비 점수), 6개 AI **언급률 레이더**(우리 vs 1위), **4주 순위 추이** 차트, AI별 언급 비교 바, 1위 vs 우리 **출처 유형 갭 비교 바 차트**(우리 0회 유형 강조) + 1위만 인용받은 곳/공통 출처, **⚔️ 1위·경쟁사 1:1 질문별 승패**(아래), 고칠 페이지 3장 미리보기, 순위 Top 12.
   - **⚔️ 1:1 질문별 승패**: 경쟁사 드롭다운(기본 = 1위 또는 다음 순위, 상위 경쟁사 8곳 선택 시 `GET /api/compare`로 그 브랜드의 질문별 4주 통계를 불러옴) · 요약 칩(우리 우세 / 비김 / 1위만 불림 / 1위 우세) · **역전 후보 질문 Top 3**(우리 언급·낮은 격차·질문 수요·AI별 우위 점수로 자동 선정, 각 카드에 [✨ 초안 생성]·[🔬 이 질문으로 페이지 진단]) · 필터 탭(전체·우리가 이긴 질문·비긴 질문·1위만 불린 질문·1위 우세) · 질문별 우리 vs 경쟁사 언급률 바·평균 순위·**AI 서피스별 승패 칩(예: `ChatGPT 4:1`)** · AI별 질문 승패 집계. 승패는 두 브랜드의 질문별 `inclusion_rate_4w`를 같은 질문 목록에서 비교해 분류합니다(`lib/report/headToHead.ts` 순수 함수 — 서버·브라우저 동일 로직).
3. **🤖 AI 6곳 실제 답변** — **AI 답변 인스펙터**: 질문을 고르고 6개 AI 칩을 누르면 그 AI가 **몇 번째로 우리를 불렀는지**, AI가 부른 이름 순서, **근거로 읽은 페이지 URL·유형**, 답변 원문(브랜드명 강조)을 즉시 비교. 질문별 언급률 카드 + 업종 AI별 언급 히트맵.
4. **✨ AX 처방 & 초안 생성기** — 규칙 기반 처방 카드 3장(관찰 Observed / 추천 행동 This week 분리)과 질문 갭 목록. 카드마다 **[✨ AI 맞춤 초안 생성]**, **[📋 프롬프트 복사]** 버튼이 있고, 누르면 부족한 출처 유형·1위가 인용된 도메인·미언급 질문을 조합해 **네이버 블로그 초안 / 공식 FAQ 텍스트 / JSON-LD(LocalBusiness+FAQPage) 스키마 / AI 검색 최적화 체크리스트**를 우측 패널(모바일은 바텀 드로어)에서 즉시 생성합니다. 생성문은 편집 가능한 textarea에서 고치고 복사·파일 저장할 수 있으며, API 키가 없는 데모에서도 100% 동작합니다(`lib/ax/` 순수 함수).
5. **🗺️ 인용 출처 맵** — 우리를 언급한 답변의 출처 도메인 Top 10, 같이 불린 브랜드, 업종 출처 유형 **도넛 차트**, 많이 인용된 사이트·페이지, AI 서비스별 취재 경로.
6. **🔬 내 페이지 진단** — 아래 전용 섹션.

빈/오류 상태: 업종 미분류 화면, 미언급 업종(0회)의 “아직 AI 답변에 이름이 없습니다” + 시작 페이지 3장 + AX 초안, 오류 코드별 안내 패널(`MISSING_KEY`·`NOT_FOUND`·`RATE_LIMITED`…), `loading.tsx` 스켈레톤, `not-found`/`error` 화면을 모두 유지합니다.

### 업종 지도(`/industry/[key]`) — 랭킹 보드 + 필터/비교 뷰

- 헤더 KPI(순위 브랜드 · 측정 질문 · 지역 질문 · 측정 주) + 4탭: **🏆 랭킹 보드**(Top 3 포디움, 이름 검색 필터, ▲상승/▼하락/NEW 필터, [+ 비교] 최대 3곳 → 점수·변동·AI별 언급률 나란히 비교) · **⚡ AI 언급 히트맵** · **🔗 인용 출처 지도**(도넛·도메인·서피스 경로) · **💬 질문 & 실제 답변**(질문 랭킹 + 대표 질문 AI 응답 인스펙터).

### “이번 주 고칠 페이지 3장” 규칙 (관찰 → 행동)

| 카드 | 관찰하는 것 | 추천 행동 |
|---|---|---|
| 출처 공백 (`source-gap`) | 1위를 부른 답변에는 있는데 우리 답변에는 0회인 출처 유형 | 그 유형 사이트에 우리 가게 정보가 최신인지 확인 |
| 최다 인용 채널 (`channel`) | 1위와 우리의 도메인별 인용 격차가 가장 큰 인기 인용처(+예시 페이지) | 유형에 맞게 등록·수정·블로그 글·공식 채널 점검 |
| 서피스 공백 (`surface-gap`) | 6곳 중 한 번도 우리를 부르지 않은 AI와 그 AI가 주로 읽은 도메인 | 그 도메인에 정보·후기 보강 |
| 질문 증인/방어/공백 (`question-*`) | 같은 질문에서 우리를 부른 AI와 안 부른 AI가 인용한 도메인 차이 / 6곳 모두 부른 경우 1위 방어 / 일부 서피스만 부른 질문 | 안 부른 AI가 읽는 곳·인용된 페이지의 사실 정보(가격·항목·위치·후기)를 최신으로 |
| 제3자 출처 (`third-party`) | 우리 인용의 절반 이상이 ‘기타(지역·자사)’ 유형인데 1위는 제3자 출처가 더 많음 | 지도·리뷰·공공·언론 등 제3자 페이지 정보 정리 |
| 질문 커버리지 (`question-coverage`) | 업종 질문 중 우리가 등장한 질문 수와 가장 비중 있는 미등장 질문 | 그 질문에 답하는 소개·FAQ 페이지 작성 |
| 인용된 페이지 (`citation-pages`) | 업종에서 많이 인용된 페이지 Top 3 | 그 페이지가 답하는 질문에 우리 정보가 들어갈 자리 확인 |
| 주간 변화 (`trend`) | 지난 에디션 대비 순위 변동 | 상승 유지/하락 원인 질문 확인 |
| **아직 안 불리는 가게** (`start-register`·`start-page`·`start-question`) | 업종 답변의 인용 유형 분포·최다 인용 사이트·질문 랭킹 | 먼저 등록할 유형, 정보를 채울 사이트, 공략할 질문 |

모든 문장은 API가 준 숫자로만 만들며, 같은 입력이면 같은 카드가 나오는 **순수 함수**(`lib/report/rules.ts`)라 단위 테스트로 고정해 두었습니다.

---

## 🔬 실시간 URL AI 가독성 진단 (`POST /api/audit`)

브랜드 노트의 **🔬 내 페이지 진단** 탭. 대상 사이트를 직접 열지 않아도, 서버가 공개 페이지 HTML을 실제로 불러와(8초 타임아웃·최대 1MB) “AI가 이 페이지를 읽을 수 있는가”를 실측합니다.

- **입력 3가지**: ① 페이지 주소 입력 ② **GenRank 데이터 칩** 원클릭 — 실제 AI 답변이 인용한 URL(`/questions/{slug}/results` citations) + 업종 인용 URL(`/categories/{key}/citations`) + 공식 사이트(`entity.website`) ③ **HTML 소스 붙여넣기**(봇 차단 사이트용) ④ **내장 샘플**(미보강 페이지 vs JSON-LD·FAQ 보강 페이지 — 브랜드·업종·질문에 맞춰 생성).
- **실측 항목**: 기본 메타(`title`·`meta description`·`canonical`·`og:*`·`robots` noindex 여부) · **구조화 데이터**(`application/ld+json` 파싱 → Schema.org 타입, `LocalBusiness` 계열(Dentist·HairSalon 등 아형 포함)·`FAQPage`·`Organization`·`WebSite`·`BreadcrumbList` 유무, 핵심 필드 7종 충족도) · **콘텐츠 구조**(H1~H3 개수·질문형 헤딩 비율·본문 단어 수·표/목록·FAQ 마크업) · **로컬 신호**(전화번호·주소·영업시간·가격 — 한국 주소/전화/시간/금액 패턴).
- **GenRank 교차 검증(핵심)**: 이 브랜드가 GenRank에서 놓치고 있는 **미언급 질문(우선순위: 질문 랭킹 높은 순, 최대 8개)**에서 한국어 조사·수사·추천 표현을 걷어낸 키워드 씨앗을 뽑아, 현재 페이지의 제목·헤딩·본문·JSON-LD가 얼마나 덮는지 질문별 **⭕ 커버됨 / ⚠️ 부분 커버 / ❌ 미커버**로 판정합니다. 브랜드명·업종명처럼 어느 페이지에나 있는 단어는 가중치를 0.15로 낮춰 “겉핥기 커버”를 막습니다(`lib/audit/coverage.ts`).
- **Before / After AI 시뮬레이터**: *Before* — AI 크롤러가 지금 추출하는 요약(제목·설명·robots·스키마 타입·헤딩·본문·신호·커버리지)과 항목별 ✅/⚠️/❌ 배지, 종합 점수 100점(메타 20 · 구조화 데이터 25 · 구조 15 · 로컬 신호 15 · 질문 커버리지 25). *After* — AI 취재노트가 자동 생성한 **맞춤 JSON-LD(`LocalBusiness` 아형 + `FAQPage`)** 와 **FAQ HTML**(감지된 전화·주소·영업시간·가격을 답변에 반영, 모자란 자리는 `[대괄호]` 치환 표시)을 원본 HTML에 실제로 넣어 같은 분석기를 다시 돌린 결과로, 질문별 Before→After 전환·점수 변화·복사/저장 가능한 코드 블록·함께 고칠 meta 제안을 보여 줍니다.
- **실패 없는 폴백**: 401/403/429/503(봇 차단)·챌린지 페이지 → 친절한 안내와 함께 **HTML 붙여넣기 모드 · 내장 샘플** 버튼 제시. 붙여넣기 HTML은 **base64(`htmlBase64`)**로 보냄 — Amplify 호스팅의 AWS WAF가 HTML 마크업이 든 요청 본문을 403으로 막는 것을 우회합니다(라이브 검증에서 발견·수정, 커밋 `c27780c`).
- **보안**: http/https **공개** 도메인만 · 포트 80/443만 · URL 자격증명 금지 · localhost/`*.local`/`*.internal`/메타데이터 호스트명 차단 · IPv4/IPv6 사설·루프백·링크로컬(169.254.0.0/16)·CGNAT(100.64/10)·ULA(fc00::/7)·멀티캐스트·IPv4-mapped 주소 차단(`lib/audit/urlGuard.ts`) · **DNS 응답 전체를 검증한 뒤 검증된 IP에 연결 고정**(DNS 리바인딩 방지, 리다이렉트 최대 3회 매 홉 재검증) · 8초 타임아웃 · 응답 1MB 절삭 · 요청 1.5MB 제한(413) · IP당 분당 20회 제한(429) · 결과를 저장하지 않음.
- **부가 API**: `GET /api/compare?rivalId=<uuid>` — 1:1 승패 비교에서 다른 경쟁사를 고르면 그 브랜드의 `/entities/{id}/overview` 질문 통계만 돌려 줍니다(우리 쪽은 이미 노트에 있어 호출 없음; UUID 형식만 허용, 분당 1회 호출).

---

## 왜 GenRank.com 데이터 없으면 이 서비스가 성립하지 않는가

- **브랜드별 인용 출처**(`/entities/{id}/graph` → 도메인·유형·답변 수·관여 서피스 수, `/entities/{id}/overview` → 카테고리·질문별 AI 통계·추세)는 GenRank.com API에만 있는 데이터입니다. 네이버·구글 언급량 같은 다른 무료 소스로도 “AI가 이 브랜드를 말할 때 인용한 곳”은 알 수 없습니다.
- **업종별 페이지 인용**(`/categories/{key}/citations` → 도메인·페이지 URL·출처 유형 9종·서피스별 `by_model`), **서피스별 언급표**(`/categories/{key}/matrix`), **질문별 실제 답변과 인용**(`/questions/{slug}/results`)을 함께 엮어 “1위와 우리의 격차 → 어떤 페이지가 빠졌는가 → 이번 주에 무엇을 고칠까”라는 판단을 만듭니다.
- 화면의 모든 숫자·순위·인용은 같은 주 API 응답에서 나오며, 어느 화면에서도 측정 주와 방법론 버전, `출처: GenRank.com`을 함께 표시합니다.

---

## GenRank.com API v2 활용 구조

Base `https://www.genrank.com/api/v2` · 모든 요청에 `language=ko` · `Authorization: Bearer $GENRANK_API_KEY` (서버에서만).

| 화면 단계 | 엔드포인트 | 캐시 |
|---|---|---|
| 브랜드 찾기(검색창) | `/entities/search?q=&limit=8` | 24시간 |
| 한 방에 개요 | `/entities/{id}/overview` | 6시간(주간 에디션) |
| 우리 브랜드 근거 출처 | `/entities/{id}/graph?limit=30` | 6시간 |
| 1위(비교 브랜드) 근거 출처 | `/entities/{id}/graph?limit=30` | 6시간 |
| 비교 브랜드 질문별 4주 통계(1:1 승패) | `/entities/{id}/overview` (비교 브랜드) | 6시간 |
| 다른 경쟁사 선택(1:1 드롭다운) | `/api/compare` → `/entities/{id}/overview` (선택 시 1회) | 6시간 |
| 업종 순위·1위 | `/categories/{key}/rankings?limit=12` | 6시간 |
| 업종 인용 출처·페이지 | `/categories/{key}/citations?limit=30&urls=3` | 6시간 |
| AI별 언급표(우리 행 고정) | `/categories/{key}/matrix?limit=10&pin={id}` | 6시간 |
| 업종 질문·질문 랭킹 | `/categories/{key}/questions?limit=60` | 6시간 |
| 질문별 실제 답변 | `/questions/{slug}/results` (우리가 불린 상위 2개 질문) | 6시간 |
| 카테고리 트리·방법론 | `/categories?limit=1000` · `/methodology` | 24시간 |
| 에디션·런 상태 | `/runs?weeks=2` | 1시간 |

새 브랜드 1건 노트 ≈ **11회 호출**(비교 브랜드 overview 1회 추가, 업종·질문 데이터는 공유 캐시). 같은 브랜드를 다시 열면 캐시에서 즉시(실측 0.03초) 나오고 호출은 늘지 않습니다. 전체 인덱스를 긁어 저장하지 않고 **요청한 브랜드·업종만 온디맨드로** 읽습니다(데모용 4개 브랜드·3개 업종 스냅샷 + 비교 브랜드 overview 6개 = 공개 응답 43개를 그대로 보관). URL 진단(`/api/audit`)은 GenRank 호출 없이 동작합니다.

### 캐시 · 한도 · 오류 처리 (`lib/genrank/`)

- **3단 캐시**: 메모리 → 디스크(`./.cache/genrank`, Vercel에서는 `/tmp/genrank-cache`) → 번들 스냅샷(`data/seed/responses`, 읽기 전용) → 네트워크.
- **ETag 재검증**: 신선도(TTL)가 지나면 `If-None-Match`로 다시 묻고, `304`면 저장본을 그대로 쓰며 시각만 갱신합니다.
- **429**: 바로 재시도하지 않습니다(재시도는 거절되며 분당 한도에 카운트됨). `Retry-After` 헤더·`retry_after_seconds`·`retry_at`을 읽어 (a) 저장본이 있으면 저장본을 “지연 응답” 안내와 함께 보여 주고, (b) 없으면 남은 초를 알려 주는 오류 화면을 띄웁니다. `QUOTA_EXCEEDED`는 일·월 한도 소진을 구분해 안내합니다.
- **503/타임아웃/네트워크 오류**: 저장본(최대 30일, GenRank 자체 stale 정책과 동일) → 스냅샷 → 오류 화면 순. `X-GenRank-Stale` 헤더는 응답 신선도 표시에 반영합니다.
- **404/410/400**: 오래된 복사본으로 가리지 않고 그대로 드러냅니다.
- **엔티티 병합 301**: `redirect: 'follow'`로 이동하며 응답의 최종 엔티티를 사용합니다.
- **한도 예의**: `GENRANK_MIN_INTERVAL_MS`로 시드 수집 시 2.1초 간격(30회/분 이하)을 강제, `prefetch-seed`는 41회 호출로 4개 브랜드·3개 업종을 채우고, 비교 브랜드 overview 2개(리안헤어·투썸)를 시드에 추가해 총 응답 43개입니다. v4 검증 기간 API 사용량은 일 1,000회 중 약 750회 이하로 유지했습니다.
- **키 비노출**: 키는 `process.env.GENRANK_API_KEY`로만 읽고 브라우저로 전달되지 않습니다. `.env*`·`.cache/`는 `.gitignore`, `prefetch-seed`는 시드 복사 전에 키 문자열 포함 여부를 검사해 거부합니다. 화면·문서·커밋 어디에도 키 원문이 없습니다.

---

## 실행 방법

요구 사항: Node.js 20.9 이상(개발·검증은 24.24.0), npm.

```bash
git clone https://github.com/woodeastern2-pixel/ai-chwijae-note.git
cd ai-chwijae-note
npm install

# 선택: 실시간 검색·새 브랜드 노트용 키 (없어도 데모 스냅샷 버튼은 그대로 동작)
cp .env.example .env.local      # GENRANK_API_KEY=grk_... 입력
# 키 발급(무료): https://www.genrank.com/api-key

npm run dev                     # http://localhost:3000
```

```bash
npm run build && npm start      # 운영 빌드 확인
npm test                        # 단위 테스트 29개 (node --import tsx --test — format·rules·cache·AX·audit(SSRF·파싱·JSON-LD·커버리지·보강)·headToHead)
npm run typecheck               # tsc --noEmit
GENRANK_API_KEY=... GENRANK_MIN_INTERVAL_MS=2100 npm run prefetch:seed   # 주간 스냅샷 갱신
```

**키가 없을 때 동작**: 홈·데모 버튼·업종 지도·AX 초안 생성기는 번들 스냅샷으로 열립니다(`저장된 주간 스냅샷으로 열었습니다 · GenRank.com API 호출 없음`). 검색창은 “서버에 API 키가 설정되지 않아 실시간 검색을 할 수 없습니다” 안내와 함께 데모 후보를 보여 주고, 시드에 없는 브랜드 주소는 `MISSING_KEY` 안내 화면이 됩니다. 웹폰트는 Pretendard Variable(jsDelivr CDN) · Plus Jakarta Sans · JetBrains Mono(Google Fonts)에서 로드하며, CDN이 차단된 환경에서도 시스템 한글 폰트로 자연스럽게 대체됩니다.

### 환경변수

| 이름 | 필수 | 설명 |
|---|---|---|
| `GENRANK_API_KEY` | 실시간 기능에 필요 | GenRank.com API v2 키. 서버 전용(`NEXT_PUBLIC_` 금지). 없으면 스냅샷 전용 모드 |
| `GENRANK_CACHE_DIR` | 선택 | 디스크 캐시 위치. 기본 `./.cache/genrank`, Vercel에서는 자동으로 `/tmp/genrank-cache` |
| `GENRANK_SEED_DIR` | 선택 | 스냅샷 디렉토리 오버라이드(검증용). 기본 `./data/seed/responses` |
| `GENRANK_MIN_INTERVAL_MS` | 선택 | 업스트림 요청 최소 간격(ms). 기본 0(끄기). 시드 수집 시 2100 사용 |
| `GENRANK_API_BASE` | 선택 | API 베이스 URL 오버라이드(기본 `https://www.genrank.com/api/v2`) |

### 주간 스냅샷 갱신

매주 일요일 새 에디션이 나오면 `npm run prefetch:seed`로 `data/seed/`를 다시 채웁니다. 스크립트는 `.cache/genrank`를 비우고 실제 엔드포인트 함수로 4개 데모 브랜드 + 3개 업종을 읽은 뒤, 캐시된 응답을 `data/seed/responses/<hash>.json`으로 복사하고 `data/seed/manifest.json`(데모 브랜드·업종 목록)을 갱신합니다. 스냅샷에는 `weekStart`·`methodologyVersion`이 그대로 들어 있어 화면 표기가 자동으로 새 주차로 바뀝니다.

---

## 배포 — AWS Amplify Hosting (라이브)

**라이브**: <https://ai-chwijae-note.amplify.app> · AWS Amplify Gen3 (`us-east-1`) · 앱 `ai-chwijae-note` · `production` 환경 (2026-12-21 **1위권 업그레이드 v4 배포 DeploymentID `zvr8jlt0wv`**(커밋 `c27780c`, Built 12s·Deployed 7.2s·21s succeeded) → v4 첫 배포 `t7i1ta61dn` → 한글 조사 교정 재배포 `9hag2xsjca` → 라이트·다크 모드 배포 `xd3t019xgo` → UI·AX 리디자인 `05b6wvk8zr` → 첫 배포 `9xtvqb8ytj`)

- 빌드 설정은 저장소 루트의 `amplify.jsonc`에 있습니다. Next.js 16.5.3은 Amplify의 네이티브 Next.js 어댑터(`npx @aws-amplifygen3/adapter-nextjs`)로 빌드해 `.amplify/`에 출력합니다(`install: npm ci`, `output_directory: .amplify`). `next.config.ts`의 `outputFileTracingIncludes`로 `data/seed/**` 스냅샷이 서버 번들에 포함됩니다.
- `GENRANK_API_KEY`는 Amplify **secret** 환경변수로 `production`·`preview` 환경에 저장돼 있습니다(콘솔에 값이 다시 보이지 않음). 서버 전용이며 브라우저로 나가지 않습니다.
- 현재 앱 Source는 **Manual upload**(AWS CloudShell에서 `aws amplifygen3 deploy -e production`). GitHub `main` 푸시 자동 배포까지 연결하려면 저장소에 Amplify GitHub App을 설치한 뒤 같은 앱에 `aws amplifygen3 app edit --git https://github.com/woodeastern2-pixel/ai-chwijae-note --git-branch main`을 한 번 실행하면 됩니다.

```bash
# 재배포 (AWS CLI 2.44+, 저장소 루트에서)
aws amplifygen3 deploy -e production
# 비밀값 등록/교체 (값은 숨김 프롬프트 또는 표준입력으로)
aws amplifygen3 var set GENRANK_API_KEY --secret --env production
aws amplifygen3 var list --env production   # GENRANK_API_KEY=****** 로만 표시
```

**최신 라이브 검증 — 1위권 업그레이드 v4 (2026-12-21, DeploymentID `zvr8jlt0wv`, 커밋 `c27780c`)**: 헤드리스 Chromium(데스크톱 1440×1000 · 모바일 390×844 · 라이트/다크)으로 라이브 재검증 — 홈 검색 `리안헤어` → `/api/search` **live** 8건 → `/note/a0e968fa-…` (5탭, 실시간 리안헤어 노트) · **⚔️ 1:1 질문별 승패** “리안헤어 vs 1위 준오헤어” (우리 우세 1 · 비김 4 · 1위만 불림 3 · 1위 우세 2, 필터 행 수 10/1/4/3/2, 역전 후보 3장) → 경쟁사 드롭다운 `제니하우스` 선택 → `/api/compare` 200 `ok:true` (질문 3, network) → 제목·카운트·역전 후보 2장 갱신 · **🔬 내 페이지 진단**: 자동 진단된 내장 샘플(미보강 30점 D → 보강 74점 B, delta +49, JSON-LD `LocalBusiness·HairSalon·FAQPage`) · 유디치과 인용 URL 칩 **`udc-bg.kr/about/brand` 실시간 진단 200**(141KB·1.25초·점수 56 C → After 84점 B, delta +28, `coverage` partial2/covered2/missing4) · **HTML 붙여넣기 폴백**(base64)`200` — 점수 34 → After 82(delta +48), 코드 복사 `✓ 복사됨`·클립보드 2,997자·FAQ HTML 탭 `FAQPage` 확인 · 기존 4탭 전부 동작(답변 인스펙터 6칩 전환, 인용 도넛, AX 초안 1,549자·복사 1,549자) · 라이트/다크·모바일 390px 전 구간 **가로 넘침 0 · 10px 미만 0 · 저대비 0 · 콘솔 오류 0 · 페이지 오류 0 · 실패 요청 0**. 스크린샷 19장 + 실측 로그: `work/genrank-2027/evidence/amplify-live-v4-award/`. 라이브 검증 중 발견한 **AWS WAF 403 문제**(HTML 본문 요청 차단)를 `htmlBase64` 전송으로 수정(`c27780c`)해 재배포한 결과입니다.

**최종 라이브 검증(2026-12-21, DeploymentID `9hag2xsjca`, 커밋 `9757c2f`)**:홈 검색 `리안헤어` → `/api/search` 실시간 호출(`mode: live`, 8건, 첫 결과 정확 일치 `a0e968fa-…`) → 드롭다운 → 첫 결과 클릭 → `/note/a0e968fa-5550-48c0-910f-9a2abdb37126` “GenRank.com API에서 방금 받았습니다 (12. 21. 18:43 KST)” → 재방문 시 “서버 캐시에서 읽었습니다 · 12. 21. 18:43 KST 저장본” · 라이트·다크 양쪽에서 4탭(`한눈에 보기` 차트 3종 / `AI 6곳 실제 답변` 6칩 전환·질문 전환 / `AX 처방 & 초안 생성기` 초안 1,549자·FAQ 803자·JSON-LD 1,836자(본문 1,557자 유효)·체크리스트 712자·형식 왕복·초안 복사 1,549자 `✓ 복사됨` / `인용 출처 맵` 도넛) 정상 · 데스크톱 1440px·모바일 390px 가로 넘침 0·10px 미만 0·저대비 0·콘솔 오류 0·페이지 오류 0·실패 요청 0. 이 검증에서 발견한 한글 조사 오류(`네이버 AI 브리핑는`·`네이버 AI탭는`·`서울대학교치과병원를` 등)를 `josa`/`josaSuffix`로 전면 교정(숫자 받침 판정 반전 버그 포함, `tests` 16/16). 결과·스크린샷 4장: `work/genrank-2027/evidence/amplify-live-v3-final/`.

**라이브 검증(2026-12-21, 라이트·다크 모드 추가)**: 라이트/다크 토글 전환 · 새로고침 후 유지(`localStorage`) · 첫 페인트 전 테마 적용(다크 저장 후 새로고침 시 DOMContentLoaded 즉시 `rgb(7, 8, 12)`) · 홈·유디치과 노트(게이지/레이더/추이 차트 3종·인용 도넛·AX 초안 1,707자 생성/JSON-LD 전환)·업종 지도(히트맵 10행·질문 인스펙터) 양쪽 테마 렌더 · 모바일 390px 가로 넘침 0 · 10px 미만 글자 0 · 저대비 텍스트 0 · 콘솔 오류 0 · 인쇄 시 다크여도 `rgb(255,255,255)` 배경·헤더 숨김. 결과·스크린샷: `work/genrank-2027/evidence/amplify-live-v3/` (`light-*`·`dark-*` 24장, `verification.txt`).

**라이브 검증(2026-12-21, UI·AX 리디자인)**: `/` 200 (다크 대시보드·Pretendard Variable/Plus Jakarta Sans/JetBrains Mono 로드 확인) · 데모 버튼 `유디치과` → `/note/42b4…?demo=1` — 고정 KPI 스코어보드·4탭·게이지/레이더/추이/갭 차트·코파일럿 인사이트 · **AX 초안 생성기**(블로그 1,707자 생성·편집·형식 전환 FAQ/JSON-LD/체크리스트·복사·프롬프트 복사·질문 갭 초안) · **AI 답변 인스펙터**(6칩 전환 ChatGPT→Claude) · 인용 출처 도넛 · 검색 `리안헤어` → 실시간 API 결과 8건 → `/note/a0e9…` “GenRank.com API에서 방금 받았습니다 (12. 21. 14:18 KST)” · `/industry/services-health-dental?demo=1` 랭킹 보드 필터(유디 → 1곳)·2곳 비교 패널·히트맵·인용 지도·질문 인스펙터 · 오류 상태(존재하지 않는 업종/브랜드) · 데스크톱(1440px)/모바일(390px) 가로 넘림 0 · 10px 미만 글자 0 · 콘솔 오류 0 · 모든 화면에 `출처: GenRank.com` 표시. 결과·스크린샷: `work/genrank-2027/evidence/amplify-live-v2/` (`01-home-desktop.png` ~ `23-industry-dental-mobile.png`, `verification.txt`)

---

### 대안: Vercel 배포 (무료 Hobby)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fwoodeastern2-pixel%2Fai-chwijae-note&env=GENRANK_API_KEY&envDescription=GenRank.com%20API%20v2%20key%20(server%20only%2C%20optional%20for%20snapshot-only%20mode)&envLink=https%3A%2F%2Fwww.genrank.com%2Fapi-key)

라이브 배포는 위 AWS Amplify Hosting을 쓰고 있고, 같은 코드가 Vercel에서도 동작합니다. 위 버튼(저장소 복제 + `GENRANK_API_KEY` 입력 프롬프트) 또는 아래 3단계로 배포할 수 있습니다.

1. <https://vercel.com/new> → GitHub `woodeastern2-pixel/ai-chwijae-note` **Import** (Framework: Next.js 자동 감지, Install `npm install`, Build `next build`).
2. **Settings → Environment Variables**: `GENRANK_API_KEY` = 발급 키 (Production·Preview). 서버 전용 변수이며 브라우저에 노출되지 않습니다.
3. **Deploy** → 생성된 Vercel 배포 URL을 사용합니다.

- **키 없이 먼저 배포해도 됩니다**: 홈·데모 버튼·업종 지도·`출처: GenRank.com` 표기는 번들 스냅샷으로 그대로 열립니다(`next.config.ts`의 `outputFileTracingIncludes`로 `data/seed/**`를 서버 번들에 포함). 실시간 검색·새 브랜드 노트만 키가 필요합니다.
- Vercel 서버리스에서는 `process.cwd()`가 읽기 전용이라 캐시는 `/tmp/genrank-cache`(인스턴스별)에 쓰고, 콜드 스타트가 잦으면 Upstash Redis 등 공유 KV로 옮기면 됩니다(교체 지점: `lib/genrank/cache.ts`).
- AWS Amplify Hosting 라이브 배포·재배포 방법은 위 “배포 — AWS Amplify Hosting (라이브)” 섹션을 참고하세요.

---

## 디렉토리 구조

```
app/
  page.tsx                 홈(한 화면 히어로·검색바·데모 칩·업종 지도·기능 5줄·라이브 미리보기)
  note/[id]/page.tsx       브랜드 주간 취재노트 호스트 (NoteDashboard·빈/오류 상태)
  industry/[key]/page.tsx  업종별 취재지도 호스트 (IndustryDashboard)
  api/search/route.ts      검색 프록시(서버 전용 키, 실패 시 데모 후보 폴백)
  api/audit/route.ts       실시간 URL AI 가독성 진단(SSRF 가드·8초·1MB·분당 20회 제한·base64 HTML)
  api/compare/route.ts     1:1 승패 비교용 경쟁사 질문별 통계(선택 시 1회)
  layout.tsx · globals.css · error/loading/not-found
components/
  note/NoteDashboard.tsx   고정 KPI 스코어보드 + 5탭(한눈에 보기·AI 답변·AX·인용 출처 맵·내 페이지 진단)
  PageAuditPanel.tsx       🔬 URL/HTML/샘플 진단·Before 요약·질문 커버리지·After 코드·복사
  QuestionHeadToHead.tsx   ⚔️ 1위·경쟁사 1:1 질문별 승패·필터·역전 후보 Top 3·경쟁사 드롭다운
  IndustryDashboard.tsx    랭킹 보드(검색·필터·비교)·히트맵·인용 출처·질문 탭
  AIAnswerInspector.tsx    AI 6곳 실제 답변 인스펙터 (AI 칩 전환·순위·인용 URL·원문)
  AXWorkbench.tsx          AX 처방 카드 · 맞춤 초안 생성 패널(편집·복사·저장·드로어)
  charts/                  SVG 차트 — ScoreGauge · RadarChart · TrendChart · SourceGapChart · SurfaceCompare · DonutChart · Sparkline
  ThemeToggle.tsx          헤더 ☀️ 라이트 / 🌙 다크 토글 (localStorage 기억)
  SearchBox · SurfaceMatrix · CitationDomains · RankingsTable · SourceList 등 UI
lib/
  genrank/
    types.ts               GenRank API v2 응답 타입
    cache.ts               캐시 키·메모리/디스크/시드 레이어
    client.ts              ETag·429·stale·타임아웃 처리 (서버 전용)
    api.ts                 엔드포인트 함수 + TTL
    labels.ts              출처 유형·서피스·의도 한국어 라벨·테마 토큰 색상
  report/
    buildNote.ts           브랜드 노트 데이터 조립(병렬 호출·실패 격리, 비교 브랜드 overview 포함)
    buildIndustry.ts       업종 지도 데이터 조립
    rules.ts               “이번 주 고칠 페이지 3장” 규칙 엔진(순수 함수)
    headToHead.ts          1:1 질문별 승패·역전 후보 순위·AI별 승패 집계 (순수 함수)
  audit/
    urlGuard.ts            SSRF 가드(사설 IP·메타데이터·포트·자격증명 차단, DNS 응답 검증)
    fetchPage.ts           공개 HTML 페처(IP 고정 연결·수동 리다이렉트·8초·1MB·403 봇 차단 감지)
    html.ts                경량 HTML 파서(메타·헤딩·본문·표/목록·전화/주소/시간/가격 신호)
    jsonld.ts              JSON-LD 분석(LocalBusiness 아형·FAQPage·필드 충족도)
    coverage.ts            미언급 질문 키워드 추출·⭕/⚠️/❌ 커버리지 판정
    analyze.ts             종합 점수·체크·AI 요약 (순수 함수)
    reinforce.ts           맞춤 JSON-LD + FAQ 생성·원본 주입·After 재분석
    sample.ts              내장 샘플(미보강 페이지) 생성
    format.ts              주차 라벨(2026-52주)·날짜·숫자·조사 처리
    edition.ts             최신 에디션·방법론 정보
  ax/
    context.ts             AX 문맥·AI 코파일럿 인사이트 (순수 함수)
    drafts.ts              블로그 초안·FAQ·JSON-LD·체크리스트·프롬프트 생성기 (순수 함수)
  demo.ts                  데모 스냅샷 매니페스트 로더
data/seed/                 주간 스냅샷(응답 43개 + manifest.json)
scripts/prefetch-seed.ts   스냅샷 갱신 스크립트
amplify.jsonc              AWS Amplify Gen3 빌드 설정 (Next.js 어댑터 → .amplify)
tests/                     단위 테스트 29개(format·rules·cache·ax·audit·headToHead)
docs/screenshots/          README용 스크린샷 (라이브 최신 UI)
docs/VERIFICATION.md       검증 로그
```

---

## 심사 기준 대응 (개발 트랙 100점)

| 항목 | 대응 | 확인 지점 |
|---|---|---|
| **데이터 활용 (25)** | GenRank.com 데이터를 빼면 성립하지 않음. 인용 출처(도메인·유형·페이지·서피스)·서피스별 언급·질문별 실제 답변·주간 순위 추이를 **SVG 레이더·게이지·추이·갭 차트**와 **AI 답변 인스펙터**, **AX 초안 생성기**로 엮고, 업그레이드 v4에서 **비교 브랜드 `/overview`의 질문별 4주 통계**로 1:1 승패·역전 후보를 계산하고 **GenRank 미언급 질문을 실제 페이지 HTML과 교차 검증**합니다. 모든 숫자·순위는 같은 주 API 응답 그대로, 측정 주·방법론·`출처: GenRank.com` 고정 표기 | `lib/genrank/api.ts`, `lib/report/buildNote.ts`, `lib/report/headToHead.ts`, `lib/audit/`, `lib/ax/` |
| **문제와 사용자 (20)** | README 첫 문단의 강서구 치과 원장 사례. 첫 화면에 검색창 하나와 라이브 미리보기 카드로 “무엇을 하는 서비스인지” 즉시 전달. 매주 일요일 새 에디션 = 다시 열 이유(4주 추이·주간 변화 카드·이번 주 고칠 3장·초안 재생성·페이지 진단 재실행) | `app/page.tsx`, `components/note/NoteDashboard.tsx` |
| **완성도 (25)** | 검색→노트→차트→처방→**초안 생성·복사**→**내 페이지 실시간 진단→보강 코드 복사**까지 한 흐름, 로그인 없음. 빈 결과·`loading.tsx` 스켈레톤·`error.tsx`·코드별 오류 안내·부분 실패 격리, 진단은 봇 차단 시 HTML 붙여넣기·내장 샘플 폴백. 모바일 390px에서 가로 넘침 0·10px 미만 글자 0(헤드리스 Chromium 실측, 라이트·다크) | `docs/VERIFICATION.md` |
| **독창성 (20)** | “AI 추천의 인용 출처(취재 경로)”를 해부하는 **출처 해부 대시보드** + 처방에서 끝나지 않고 **실제 문서까지 생성하는 AX 워크벤치** + **실제 페이지 HTML을 읽어 GenRank 미언급 질문 커버리지를 질문별 ⭕/⚠️/❌로 판정하고 보강 Before→After를 재실행해 예측하는 실시간 진단기** + **1위·경쟁사와 질문별 1:1 승패·역전 후보 Top 3**. “질문 증인”·“역전 후보” 같은 이 서비스만의 관찰 카드 | `lib/audit/`, `lib/report/headToHead.ts`, `components/PageAuditPanel.tsx`, `components/QuestionHeadToHead.tsx` |
| **기술 품질 (10)** | 읽히는 계층 구조(엔드포인트/캐시/조립/규칙/진단/승패/AX 생성기/UI 분리), SSRF 가드(공개 http/https만·사설 IP/메타데이터 차단·DNS 검증 후 IP 고정·8초 타임아웃·1MB 제한·IP당 분당 20회), 주차별 캐시·ETag·429 백오프, 서버 전용 키, 공개 응답 스냅샷으로 키 없는 데모, 단위 테스트 **29개**(SSRF·HTML 파싱·JSON-LD·커버리지·보강 시뮬레이션·승패 분류·AX 초안 포함), 12/21 첫 커밋부터 의미 있는 커밋 이력 | `tests/`, `docs/VERIFICATION.md`, git log |

**제출 체크리스트**: ✅ 배포 후 로그인 없이 열림 — 라이브 <https://ai-chwijae-note.amplify.app> 검증(`/`·데모 노트·실시간 검색·업종 지도·모바일/데스크톱 콘솔 오류 0) · ✅ GitHub 공개 저장소·대회 기간 커밋 이력 · ✅ README 첫 문단(누가·언제·왜) · ✅ 화면에 `출처: GenRank.com`·측정 주·방법론 · ✅ 키 없음(`.env.example`만) · ✅ README대로 로컬 실행 · ✅ 빈 결과·오류 화면 · ✅ 모바일 확인 · ✅ 배포 URL — AWS Amplify <https://ai-chwijae-note.amplify.app> · ⬜ 인기상용 소개 게시물 주소 3개.

---

## 규정 · 데이터 윤리

- **출처 표기**: 모든 페이지 하단·노트 상단에 `출처: GenRank.com`(링크) + 측정 주(예: `2026-52주 · 2026.12.20 에디션`) + 방법론 버전(`Methodology 7.2`) + 다음 에디션 예고.
- **왜곡 금지**: API 값을 변형·재가중하지 않고 그대로 제시하며, 점수는 “같은 업종·같은 주 안에서만” 비교하라고 화면에 명시합니다. 오래된 응답은 응답 자체의 주차를 함께 표시하고, 스냅샷/캐시/실시간 여부를 라벨로 구분합니다.
- **품질 평가 아님**: “AI 서비스 6곳이 같은 질문에 답한 내용을 정리한 순위이며 품질·판매 순위가 아님”, “관찰은 사실·추천 행동과 생성된 초안은 가설이며 인과관계를 보장하지 않음”, “GenRank.com은 어떤 브랜드도 보증하지 않음” 고정 문구. 특정 경쟁 브랜드를 깎는 표현 없이 인용 횟수·유형 같은 관찰만 비교합니다.
- **수집 방식**: 사이트 화면 스크래핑 없음. 모든 데이터는 API v2 GET만 사용하며, 전체 인덱스가 아니라 요청된 브랜드·업종만 읽습니다. 데이터 보관·제품 내 사용은 약관 §3 허용 범위 안에서 합니다.
- **키 관리**: 키는 서버 환경변수로만 사용, 저장소·브라우저·로그·스냅샷에 없습니다. 다른 사람과 공유하거나 다계정으로 한도를 우회하지 않습니다.
- **AI 코딩 도구 사용 고지**: 설계·구현·테스트·문서 작성을 AI 코딩 어시스턴트(Pickle)와 함께 진행했습니다. 데이터 정확성은 실제 GenRank.com API 응답, 단위 테스트, 헤드리스 Chromium 검증으로 확인했습니다.

## 한계와 다음 고도화

- 브랜드별 인용 **페이지 URL은 GenRank API가 도메인 단위로만** 제공합니다. 그래서 ②는 도메인 단위로, ④에서 업종 전체의 페이지 URL·제목을 함께 보여 주는 방식으로 정직하게 나눠 두었습니다. API에 브랜드-URL 연결이 열리면 바로 붙일 수 있습니다.
- **URL 진단은 서버가 받은 정적 HTML 기준**입니다(자바스크립트 렌더링이 끝난 DOM이 아님) — SPA·닫힌 사이트는 브라우저에서 소스를 복사해 **HTML 붙여넣기 모드**로 진단합니다. After 점수는 보강 코드를 넣은 HTML을 같은 분석기로 다시 돌린 시뮬레이션(예상치)이며, `[대괄호]` 자리를 실제 정보로 바꿔야 합니다.
- URL 진단의 로컬 신호 추출은 한국어 주소·전화·시간·금액 패턴 휴리스틱입니다. 진단 요청은 서버에 저장하지 않고, 호출 한도 보호를 위해 IP당 분당 20회로 제한합니다. 비교 브랜드 질문 통계는 `/entities/{id}/overview`의 상위 질문 기준이므로, 카테고리에 없는 옛 질문 슬러그는 비교에 쓰지 않습니다.
- 자사 도메인 비중 자동 판별: `entity.website`가 비어 있는 브랜드가 많아 도메인 이름 휴리스틱은 넣지 않았습니다(리안헤어처럼 지점 도메인이 많은 경우 사람이 지정할 수 있는 보조 입력이 다음 단계).
- 지난주 대비 **새로 인용된 도메인**(citations `weeks` 활용) diff 카드, 업종 561개 중 인기 업종 사전 계산, Vercel KV/Upstash 공유 캐시, Playwright e2e의 CI화, 새 에디션(일요일) 알림.
- 지역 지수(동네×업종) 결합: “강서구 치과”처럼 동네 단위 인용 인사이트(확보한 `/regions`·지역 질문 슬러그 `{leaf}--{region}` 활용).

## 출처

- 데이터·지수: **GenRank.com** — <https://www.genrank.com> · API v2 문서 <https://www.genrank.com/api/v2/docs.md> · 이용약관 §3 <https://www.genrank.com/terms#data-license>
- 측정 에디션: `2026-52주 (2026-12-20)` · `Methodology 7.2` · 한국어 지수(전국·지역) · AI 6곳 가중치 패널
- 이 저장소는 GenRank.com 공모전 2027 개발 트랙 출품작이며 GenRank.com 공식 서비스가 아닙니다.
