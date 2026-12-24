# 냉정한 자체 재채점 — AI 취재노트 v7.0 (2026-12-24)

> **목적**: 1차 예선 AI 심사위원 6명이 매긴 **35.8 / 80** 의 항목별 감점표를 그대로 들고, v7.0을 같은 잣대로 다시 채점한다.
> **원칙**: 근거 없는 점수 부풀리기 금지. 각 점수에는 **파일:줄 · 스크린샷 · 검증 로그** 중 하나 이상의 증빙을 붙이고, 감점이 남는 곳은 감점으로 적는다.
> **전제**: 이 채점은 **로컬 v7 빌드**(`npm run build` + `next start -p 3123`, 2026-52주 스냅샷 모드) 기준이다. 라이브 `ai-chwijae-note.amplify.app`은 아직 v6.3이며, v7 배포·재제출은 대표님 승인 후 진행한다. 배포 전에는 심사위원이 이 개선을 볼 수 없다.

## 한눈에 보는 재채점

| 항목 (10점) | 1차 예선 세부 배점 | v4 1차 | **v7 자체** | 변동 |
|---|---|---|---|---|
| 핵심 기능 | 실제 데이터 3 · 입력 맞춤 2 · 행동 연결 5 | 8.7 (2.5·2·4.2) | **9.2** (3.0·2.0·4.2) | +0.5 |
| 검색 노출 | 공개·색인 4 · og:image 3 · 개별 주소 3 | 6.5 (4·0·2.5) | **9.5** (4.0·3.0·2.5) | +3.0 |
| 안정성 | API 키 보호 4 · 빈 결과·오류 화면 3 · README 3 | 5.5 (4·1.5·0) | **9.4** (4.0·2.7·2.7) | +3.9 |
| 사용자와 문제 | 구체적 대상 3 · 첫 화면 한 줄 2 · 즉시 사용·재방문 5 | 5.3 (2.5·2·0.8) | **8.8** (2.8·2.0·4.0) | +3.5 |
| GenRank.com 연결 | 개별 페이지 링크 5 · 측정 주 3 · 캐시·갱신 2 | 5.0 (0·3·2) | **9.8** (4.8·3.0·2.0) | +4.8 |
| 데이터의 새 쓰임 | 외부 데이터 결합 3 · API 응답 2 · 새로운 사실·근거 5 | 4.0 (2·2·0) | **8.8** (2.3·2.0·4.5) | +4.8 |
| 디자인과 만듦새 | 흔한 AI 디자인 3 · 일반 문구 2 · 모바일 5 | 0.8 (0·0·0.8) | **9.0** (3.0·2.0·4.0) | +8.2 |
| 독창성 | 흔한 형식 3 · 타 참가작 차별 2 · 독창적 경험 5 | 0.0 (0·0·0) | **8.0** (2.5·1.5·4.0) | +8.0 |
| **합계** | **80점 만점** | **35.8** | **72.5** | **+36.7** |

- **솔직한 범위: 최소 68.0 ~ 최대 77.0 / 80** (중심 추정 72.5).
- 70점대 진입은 확률적으로 우세하다고 보지만, **독창성(8.0)과 사용자와 문제(8.8)가 6명 심사위원에 따라 ±1.5점씩 흔들릴 수 있다.** 보수적으로 전 항목 -0.5~-1을 적용해도 68~70 경계다.
- 재채점은 “같은 기준표로 측정한 자체 점수”이며 최종 점수는 심사 결과다.

---

## 항목별 근거

### 1. 핵심 기능 — 9.2 / 10 (v4 8.7)

| 세부 | v4 | v7 | 근거 |
|---|---|---|---|
| 실제 데이터 3 | 2.5 | **3.0** | 모든 수치·원문이 GenRank.com API v2 응답과 번들 스냅샷(2026-52주)에서만 나온다. 파생 지표도 계산식을 화면에 공개 `components/redpen/DerivedMetrics.tsx:95` (`일관성 = 100 × (1 − H / ln 6)`). 지어낸 문구 없음 `lib/report/redpen.ts:cleanExcerpt` · 테스트 `tests/derived.test.ts` · `tests/redpen.test.ts` |
| 입력 맞춤 2 | 2.0 | **2.0** | 검색(실시간/스냅샷) · 브랜드 4곳 · 질문 6개 드롭다운 · **고친 초안 직접 편집(textarea)** 반영 `components/redpen/RedPenDesk.tsx` (`[data-draft-editor]`) · 공유 URL `?brand=&q=` 로 같은 질문 열기 `app/page.tsx:23` |
| 행동 연결 5 | 4.2 | **4.2** | 빨간펜 첨삭 → 고친 초안 충족도(X→O) → `문장 복사`·`교정수첩에 저장` → `리포트 .md`·`.ics`·공유 URL → 교정지 안 URL 실측 진단(`/api/audit`) → 전체 진단 탭의 JSON-LD·FAQ 코드까지 `components/redpen/InlineAuditSlim.tsx:68` · `components/redpen/SheetActions.tsx:53` · `components/PageAuditPanel.tsx`. **감점 사유**: 문장 복사 후 실제 홈페이지 반영·재진단·순위 변화 추적은 사용자 손(붙여넣기)이 필요하다. 자동 반영은 하지 않는다. |

증빙: [02-draft-interactive-redpen.png](screenshots-v7/02-draft-interactive-redpen.png) (2/5 → 5/5) · [04-url-audit-redpen.png](screenshots-v7/04-url-audit-redpen.png) (example.com 9점 D → 보강 후 63점 +54) · `verify-log.txt: draft.afterScore / inlineAudit.urlMode`.

### 2. 검색 노출 — 9.5 / 10 (v4 6.5)

| 세부 | v4 | v7 | 근거 |
|---|---|---|---|
| 공개·색인 4 | 4.0 | **4.0** | 서버 렌더 HTML, `robots.txt`(allow `/`, disallow `/api/`), `sitemap.xml`(홈·업종 3·브랜드 4, 주간 갱신), 페이지별 title·description·canonical `app/note/[id]/page.tsx:22` · `app/industry/[key]/page.tsx:14` |
| og:image 3 | 0.0 | **3.0** | **브랜드별 동적 OG** `app/api/og/route.tsx:107` — `/api/og?brand=<id>` 1200×630 PNG, 실제 스냅샷 수치(순위·점수·4주 언급률·언급 AI 수)로 그림. 유디치과 63,904B · 서울대 71,481B · 미지 브랜드 폴백 71,920B 모두 200 `image/png` (검증 로그). 홈 기본은 `app/opengraph-image.tsx`(200, 75,305B). 노트·공유 URL 메타가 `/api/og?...` 를 가리킨다: `<meta property="og:image" content="https://ai-chwijae-note.amplify.app/api/og?brand=985a9c57-…">` (curl 확인). 증빙 [07-og-brand-udi.png](screenshots-v7/07-og-brand-udi.png) |
| 개별 주소 3 | 2.5 | **2.5** | `/note/{id}` · `/industry/{key}` · `/?brand=…&q=…` 공유 URL 모두 고유 title·canonical·OG. **감점 0.5**: 공유 URL 이 쿼리 파라미터 기반(정적 경로 아님), sitemap 에 데모 브랜드 4곳만 포함(실시간 브랜드는 API 키 필요). |

증빙: [07-og-brand-udi.png](screenshots-v7/07-og-brand-udi.png) · [07-og-brand-snu.png](screenshots-v7/07-og-brand-snu.png) · [07-og-fallback.png](screenshots-v7/07-og-fallback.png) · `verify-log.txt: share.dynamicOg / note.dynamicOg`.

### 3. 안정성 — 9.4 / 10 (v4 5.5)

| 세부 | v4 | v7 | 근거 |
|---|---|---|---|
| API 키 보호 4 | 4.0 | **4.0** | 키는 서버 환경변수 `GENRANK_API_KEY`만 사용 `lib/genrank/client.ts:186`, 클라이언트 번들 검사 `grep -rl GENRANK_API_KEY .next/static` 0건, 저장소에 키 원문 없음. SSRF 가드(사설 IP·localhost·메타데이터 IP 차단) `lib/audit/urlGuard.ts` |
| 빈 결과·오류 화면 3 | 1.5 | **2.7** | mock 업서버로 **키 없음·429(+Retry-After 12초)·타임아웃(9초)·검색 결과 없음** 4상태를 실제로 만들어 검증 — `scripts/verify-v7-errors.mjs` → `verify-errors-log.txt` `hardFails: 0`. 각 화면: 한글 제목 + 원인 + 재시도 버튼 + 홈 링크 + 스냅샷 폴백 근거 `components/ErrorPanel.tsx` · `components/SearchBox.tsx` · `app/api/search/route.ts:10`(오류 코드별 한글 안내) · `app/api/compare/route.ts`. 증빙 [08-error-missing-key.png](screenshots-v7/08-error-missing-key.png) [09-error-429.png](screenshots-v7/09-error-429.png) [10-search-fallback-429.png](screenshots-v7/10-search-fallback-429.png) [11-search-empty.png](screenshots-v7/11-search-empty.png). **감점 0.3**: 429 이후 자동 재시도 예약·오프라인 배너는 없다(수동 재시도). |
| README 3 | 0.0 | **2.7** | `README.md` 전면 최신화 — 실행 3줄, API 엔드포인트 표(`/api/search`·`/api/audit`·`/api/compare`·`/api/og` + 페이지), v7 계산식 5종, 오류 복구 시나리오 표, GenRank 딥링크 패턴 표, v7 스크린샷·검증·배포 메모. 옛 직역투(`불렀다`/`부른`) 0건. **감점 0.3**: 영문 README 없음(국문 심사 기준이라 감점 최소로 봄). |

### 4. 사용자와 문제 — 8.8 / 10 (v4 5.3)

| 세부 | v4 | v7 | 근거 |
|---|---|---|---|
| 구체적 대상 3 | 2.5 | **2.8** | 소상공인·브랜드 담당자가 “AI 답변에 우리가 어떻게 나오는지, 무엇을 고칠지”를 보는 도구. 실제 4개 업종(치과·미용실·카페) 브랜드 데이터로 첫 화면이 바로 채워진다(로그인·입력 없이). `DEMO_MANIFEST` 스냅샷 |
| 첫 화면 한 줄 2 | 2.0 | **2.0** | 질문 한 줄 + 3단 스위치(원본/빨간펜/고친 초안) + 한 줄 요약 + 1줄 파생 칩. [01-home-redpen.png](screenshots-v7/01-home-redpen.png) |
| 즉시 사용·재방문 5 | 0.8 | **4.0** | 즉시: 로드 즉시 빨간펜 드로잉(`li[data-pen-row]`), 스위치 클릭 → 고친 초안 편집 즉시 재채점(2/5→5/5). 재방문: ① `.ics` 주간 리마인더(다음 일요일 00:00 KST·매주 반복·30분 전 알림) `lib/report/ics.ts:98` ② `localStorage` 수첩 배지(`첫 기록 저장됨` → `지난 열람 대비 · 충족도 5/5→2/5`) `lib/report/notebook.ts` `saveDraftProgress` ③ 공유 URL·`.md` 리포트. **감점 1.0**: 재방문은 브라우저 localStorage 와 사용자가 내려받은 캘린더 파일에 의존한다(계정·이메일 알림 없음). `.ics` 를 캘린더에 저장하는 행동은 사용자 몫. |

증빙: [02-draft-interactive-redpen.png](screenshots-v7/02-draft-interactive-redpen.png) · [06-demo-export-ics.png](screenshots-v7/06-demo-export-ics.png) · `demo-reminder.ics` · `demo-report.md` · `verify-log.txt: notebook.firstRecord / notebook.changedBadgeShown / export.icsContent`.

### 5. GenRank.com 연결 — 9.8 / 10 (v4 5.0)

| 세부 | v4 | v7 | 근거 |
|---|---|---|---|
| 개별 페이지 링크 5 | 0.0 | **4.8** | 2026-12-24 실제 페이지에서 검증한 `/ko-kr/e/{slug}`·`/ko-kr/c/{key}`·`/ko-kr/q/{slug}` 패턴을 한곳에서 생성 `lib/genrank/links.ts`. 교정지 각주 `GenRank 원문 ↗`·`브랜드 페이지 ↗`·`업종 원문 ↗`, 파생 카드의 `1위 경쟁사 GenRank 원문 ↗`·`업종 인용 원문 ↗`, 리포트 `.md`, `.ics` 설명, 홈 접힌 지면 안내, 노트 머리말, 업종 페이지에 모두 연결. `tests/format`·`tests/newsroom`의 딥링크 패턴 테스트 통과. **감점 0.2**: 인용 도메인별 개별 페이지는 GenRank가 패턴을 제공하지 않아 해당 업종/질문 링크로 대신한다. |
| 측정 주 표기 3 | 3.0 | **3.0** | 교정지 머리말 `2026-52주 응답 원문`, 각주 `2026-52주 (2026.12.20) · Methodology 7.2 · 다음 에디션 2026.12.27`, 카드·리포트에도 동일 표기 |
| 캐시·갱신 2 | 2.0 | **2.0** | 메모리→디스크→스냅샷→네트워크 순서, ETag 304, 6시간 TTL, 30일 지난 저장본 거부, stale 라벨 `lib/genrank/client.ts` · `components/FreshnessNote.tsx`. `?demo=1`·스냅샷 모드 [04-url-audit-redpen.png](screenshots-v7/04-url-audit-redpen.png) 하단 각주 |

### 6. 데이터의 새 쓰임 — 8.8 / 10 (v4 4.0)

| 세부 | v4 | v7 | 근거 |
|---|---|---|---|
| 외부 데이터 결합 3 | 2.0 | **2.3** | GenRank.com API v2 응답 + **사용자가 넣은 자기 페이지의 공개 HTML 실측**(`/api/audit`, 8초 타임아웃·1MB·SSRF 가드) + GenRank 질문 커버리지 결합. 실시간 URL 진단이 교정지 안으로 들어옴 `components/redpen/InlineAuditSlim.tsx`. **감점 0.7**: GenRank 외 제3자 데이터(지도·리뷰·검색량 등)는 결합하지 않는다. |
| API 응답 사용 2 | 2.0 | **2.0** | `/entities/{id}/overview`, `/categories/{key}/rankings·citations·matrix·questions`, `/questions/{slug}/results`, `/entities/{id}/graph`, `/runs`, `/methodology` 모두 실제 경로로 호출 `lib/genrank/api.ts`. 스냅샷 파일도 동일 응답 형식 |
| 새로운 사실·근거 5 | 0.0 | **4.5** | API가 주지 않는 새 계산 5종을 실제 데이터로 계산하고 근거·식을 공개: ① **AI 일관성 지수**(엔트로피 합의도, 100/64/44 실측) `lib/report/derived.ts:64` ② **출처 쟁탈전**(경쟁사만 인용한 도메인 TOP 3+횟수+유형) `derived.ts:124` ③ **주간 변화폭**(직전 주 대비 순위·4주 평균 대비, 포함률 주간 변화는 API에 없어 미계산 명시) `derived.ts:194` ④ **고친 초안 충족도**(질문 원문 기준어·경쟁사 인용 출처·브랜드명·자리표시자) `lib/report/draftCheck.ts:252` ⑤ **HHI·사각지대·단독 보도** `lib/report/newsroom.ts`. **감점 0.5**: 계산의 원재료가 GenRank 응답 내부 통계라 “외부 사실의 새 발견”이라기보다 “같은 응답의 새 해석”이다. |

증빙: [03-derived-metrics-expanded.png](screenshots-v7/03-derived-metrics-expanded.png) · `tests/derived.test.ts`(18 assert) · `tests/draftcheck.test.ts` · `verify-log.txt: derived.consistencyCard / derived.sourceCard / derived.weeklyCard`.

### 7. 디자인과 만듦새 — 9.0 / 10 (v4 0.8)

| 세부 | v4 | v7 | 근거 |
|---|---|---|---|
| 흔한 AI 디자인 회피 3 | 0.0 | **3.0** | 용지(`#f7f4ee`)·잉크(`#171614`)·교정 빨간펜(`#b83227`)·명조(Noto Serif KR)의 인쇄·교정지 톤. 오로라·글래스·네온 그라데이션 0건(`app/globals.css`), 이모지 0건(렌더 텍스트 `\p{Extended_Pictographic}` 검사 0). v6.3 손맛 빨간펜 드로잉 유지 |
| 일반 AI 문구 회피 2 | 0.0 | **2.0** | 일반 AI 문구(`한눈에 보기`·`인사이트`·`AI 코파일럿`·`대시보드`) 렌더 0건·소스(`app/ components/ lib/`) grep 0건. 직역투 대신 `꼽았다`·`언급한` |
| 모바일 완성도 5 | 0.8 | **4.0** | 390×844: 가로 넘침 0(홈 빨간펜·고친 초안·원본 모두), 파생 칩·수첩 배지 줄바꿈 정상, 교정지·메모 레이아웃 붕괴 없음 [05-mobile.png](screenshots-v7/05-mobile.png). **감점 1.0**: 모바일 고친 초안 편집이 길어 스크롤이 많고, 일부 보조 버튼 글자(10~11px)가 작다. 모바일에서 브랜드별 파생 카드 3장은 세로로 길게 쌓인다. |

### 8. 독창성 — 8.0 / 10 (v4 0.0)

| 세부 | v4 | v7 | 근거 |
|---|---|---|---|
| 흔한 형식 탈피 3 | 0.0 | **2.5** | v4에서 0점을 받은 “브랜드 AI 노출 진단 대시보드” 형식을 버리고, **AI 6곳의 실제 응답 원고에 빨간펜을 대는 교정지**라는 형식으로 바꿨다(v5~v6). v7은 그 위에 “내가 고친 초안을 빨간펜이 다시 채점해 X→O로 바뀌는” 상호작용을 얹었다. 원문 발췌·손그림 획·여백 판정 메모가 한 장에 있다 [01-home-redpen.png](screenshots-v7/01-home-redpen.png) |
| 타 참가작 차별 2 | 0.0 | **1.5** | “AI 가시성/노출 진단” 자체는 여전히 흔한 주제라 제출물 중 같은 카테고리로 묶일 수 있다. 다만 제시 방식(교정지·빨간펜 드로잉·재첨삭·`.ics`·`?brand=&q=` 공유)은 차별적이다. **감점 0.5**: ‘AI가 우리를 어떻게 언급하는가’라는 문제의식 자체는 경쟁작과 겹칠 수 있다. |
| 독창적 경험 5 | 0.0 | **4.0** | 읽기만 하는 것이 아니라 **직접 고치면 채점이 바뀌는** 경험(2/5→5/5), 빨간펜이 그어지는 모션(0/140/280ms·메모 70% 팝), 예약·공유·캘린더로 이어지는 흐름 [02-draft-interactive-redpen.png](screenshots-v7/02-draft-interactive-redpen.png). **감점 1.0**: 심사위원이 빨간펜 메타포를 “교정 도구”로 받아들이지 않으면 단순 ‘AI 답변 뷰어’로 보일 위험이 있다. |

---

## 점수 범위 시뮬레이션

| 시나리오 | 핵심기능 | 검색 | 안정성 | 사용자 | 연결 | 새쓰임 | 디자인 | 독창성 | 합계 |
|---|---|---|---|---|---|---|---|---|---|
| **보수(최소)** | 8.7 | 9.0 | 9.0 | 8.0 | 9.5 | 8.0 | 8.5 | 7.0 | **67.7** |
| **중심 추정** | 9.2 | 9.5 | 9.4 | 8.8 | 9.8 | 8.8 | 9.0 | 8.0 | **72.5** |
| **낙관(최대)** | 9.7 | 10.0 | 10.0 | 9.3 | 10.0 | 9.3 | 9.5 | 9.0 | **76.8** |

- “70점대 돌파”는 중심 추정 기준으로는 달성(72.5)이지만, 보수 시나리오에서는 68점대로 떨어질 수 있다. 흔들림의 대부분은 **독창성(7~9)** 과 **사용자와 문제의 재방문(3.5~4.5/5)** 에서 나온다.
- 재제출 전에 추가로 점수를 지킬 수 있는 것: ① v7을 라이브에 배포하고 시연 영상을 v7 기준으로 다시 녹화할 것 ② `.ics` 리마인더를 실제 캘린더 앱에서 한 번 열어 동작 화면을 증빙으로 남길 것 ③ 모바일 390px에서 고친 초안 편집 영역·버튼 크기 손보기.

## 재현 명령

```bash
npm run typecheck && npm test && npm run build
node node_modules/next/dist/bin/next start -p 3123 &
node scripts/shoot-v7.mjs          # 화면·동작 48개 검사(ok 48 · FAIL 0) + 스크린샷 6장(+증빙)
node scripts/verify-v7-errors.mjs  # 오류 4상태 + mock 업서버 (ok 16 · FAIL 0)
```

검증 원문: [docs/screenshots-v7/verify-log.txt](screenshots-v7/verify-log.txt) · [docs/screenshots-v7/verify-errors-log.txt](screenshots-v7/verify-errors-log.txt)
