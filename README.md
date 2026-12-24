# AI 취재노트 — AI 답변 빨간펜 첨삭기

> **GenRank.com 개발·영상 공모전 2027 · 개발 트랙 출품작** (참가번호 0092 · 한정환)
> 라이브: <https://ai-chwijae-note.amplify.app> · 저장소: <https://github.com/woodeastern2-pixel/ai-chwijae-note>
> GenRank.com API v2 · Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Noto Serif KR + Pretendard Variable + JetBrains Mono · 로그인 없음

2026-12-21에 GenRank 2027 개발 트랙에 처음 제출했고, 12-24 1차 예선 결과(**35.8 / 80**, 예선 통과·공개)를 받은 뒤 같은 날 **v5 「AI 6인의 편집국 데스크」**로 전면 개편했고, 이어서 **v6 「AI 답변 빨간펜 첨삭기 (Red-Pen Proofreader)」**로 첫 화면을 다시 엎었다. 1차 예선은 “브랜드 AI 노출 진단 화면”이라는 흔한 형식 때문에 독창성 0.0/10, 제목·배지 앞 이모지와 네온 유리 장식 때문에 디자인 0.8/10을 받았다. v5는 숫자를 나열하는 진단 화면을 버리고 교차취재 편집국으로 바꿨고, v6는 첫 화면에서 **3초 만에 손으로 만져 보는 한 방** — AI 6곳의 실제 응답 원고에 **빨간펜을 대는 교정지** — 를 만든다.

![AI 취재노트 v6.1 전/후 비교 — 빨간펜 한 장에 시선 집중](docs/screenshots-v6-1/00-before-after-redpen-desktop.png)

> **v6.1 「빨간펜 한 장에 시선 집중」(2026-12-24)** — 대표님 피드백 “시선이 이것저것 너무 많아서 분산되잖아? 진짜 필요한것만 딱 뽑아서 볼 수 있도록 다시 디자인 해봐”에 따라, v6의 데이터·발견 엔진·`localStorage` 교정수첩·딥링크·OG·테스트 50개는 그대로 두고 첫 화면만 **3덩어리**로 덜어냈다. 아래 v6 설명은 이 차이를 알고 읽는다(현재 화면은 v6.3).
>
> **v6.2 「빨간펜 드로잉 모션」(2026-12-24)** — 대표님 피드백 “뭔가 애니메이션? 이나 동적으로 보이는 그런 효과가 있으면 좋겠어 너무 밋밋하지 않아??”에 따라, 레이아웃·문구·데이터는 그대로 두고 새 라이브러리 없이 순수 CSS keyframes + SVG `stroke-dasharray/dashoffset`만으로 빨간펜이 실제로 그어지는 모션을 넣었다.
>
> **v6.3 「빨간펜 손맛 리파인」(2026-12-24)** — 대표님 피드백 “좀 더 잘 고쳐봐 어색한데?”에 따라, v6.2 데모 GIF 프레임 16장을 직접 열어 어색한 곳을 진단하고 모양·리듬·전환·데모 GIF를 다시 손봤다(현재 화면은 v6.3).

---

## v6.3 「빨간펜 손맛 리파인」 — 어색했던 원인을 프레임에서 찾아 고치다

v6.2 GIF(`720×500 · 12.5fps · 7.33s`)에서 16프레임을 뽑아 4배로 확대해 보고, 아래 여섯 가지를 확인했다.

| GIF 프레임에서 본 것 | 원인 (v6.2 코드·실측) |
|---|---|
| 동그라미가 **옆 글자를 뚫고 지나갔다** — `유디치과와`의 `와`, `유디치과부터`의 `부`, `준오헤어가`의 `가` | 타원 상자를 글자 좌우로 `0.45em`(≈7px)씩 넓게 잡고(`left:-0.45em; width:calc(100%+0.95em)`), 상자 높이를 줄 높이(1.85)에 맞췄다. 실측: 타원 SVG 오른쪽 끝이 다음 글자 박스 안으로 1.8px 들어갔다(789.4px vs 787.6px) |
| 동그라미가 **기계적인 대칭 타원** — 카드마다 똑같이 오른쪽 중간에서 시작해 위에서 닫힘 | 기울기·비대칭·여유(overshoot)가 없고, 줄 높이만큼 세로로 부풀어 줄 사이까지 닿았다. 획 두께 3px 일정, 카드 간 차이 0 |
| **6장 전부가 95ms 등간격**으로 1.1초 안에 몰아서 그어짐 — 화면 밖 3장까지 함께 | 카드 index × 95ms 고정 시차. 화면(1000px)에는 상위 3장만 보이는데 아래 3장도 같이 그어져 산만 |
| 메모가 **펜이 완전히 멈춘 뒤 +180ms**에 따로 움직임 | `noteDelay = delay + drawMs + 180ms` — 획과 메모가 한 동작으로 안 이어짐 |
| `고친 초안`을 누르면 **화면이 덜컥 점프** (패널 1,590px → 335px, 아래 `내 취재수첩`·푸터가 순간 이동) | 높이 잠금 없음(단, 인디케이터 자체 정렬은 221.3px ±0.05px로 맞았음) |
| GIF가 **뚝뚝 끊겼다** — 12.5fps(80~90ms 프레임)라 0.55s 획이 6~7프레임뿐. 1440×1000을 1024×712로 줄여 찍어 글자가 7px 수준 | 1440×1000 뷰포트를 `recordVideo 1024×712`로 축소 녹화 후 720×500 → 이중 축소. 12fps |

### 고친 내용

| 항목 | v6.3 |
|---|---|
| **동그라미 손맛** | 왼쪽 위(9.8,12.4)에서 **반시계(왼쪽 → 아래 → 오른쪽 → 위)로 한 번에 감고**, 시작점을 살짝 지나쳐 아래로 꺾여 내려오는 꼬리(overshoot). 왼쪽은 조금 팽팽하고 오른쪽은 살짝 불룩한 비대칭 베지어(`viewBox 100×44`), `strokeLinecap=round`, 2.6px, `#b83227` |
| **겹침 수정** | 타원 상자를 줄 높이(1.85)가 아닌 **글자 키(`line-height: 1.16`)** 에 맞추고, `.pen-marked` 좌우 여백 `0.24em` + 외곽 `0.18em`. 실측: 스트로크 외곽 790.1px vs 다음 글자 `와` 박스 왼쪽 791.2px → **박스 밖 1.1px** (v6.2 는 SVG 끝 789.4px가 박스 787.6px 안으로 1.8px). 줄바꿈 변화 없음(준오헤어 redpen/original 문단 높이 `[167,167,167,139,167,167]` 동일) |
| **취소선·밑줄·누락 바** | 취소선: 왼쪽 아래 → 오른쪽 위로 완만히 기울며 중간이 미세하게 처지는 한 획(2.5px). 밑줄: 시작·끝이 살짝 뜨는 한 획(2.5px). 누락 바: 2.3px. 카드마다 `--pen-tilt` **±1.6°** 로 펜이 놓인 각도를 미세하게 흔듦 |
| **리듬** | 화면 안 상위 3장은 **0 → 140ms → 280ms**, 동그라미 0.56s · 밑줄 0.36s · 취소선 0.38s · 누락 바 0.48s, 이징 `cubic-bezier(0.32, 0.72, 0, 1)` — 상위 3장 최장 840ms. 화면 밖 3장은 `pen-pending`(획 dashoffset 1 · 메모 opacity 0)으로 잠가 두고, **IntersectionObserver**(threshold 0.15, bottom −10%)가 스크롤 진입 순간 그 카드부터 다시 0 → 140ms로 깨운다 |
| **메모 타이밍** | 획이 **70%** 그어질 때 툭 — `noteDelay = delay + round(dur × 0.7)`(392 / 532 / 672ms). `opacity 0→1` + `translateX(4px→0)` + `scale(0.97→1)`, 0.3s |
| **3단 스위치** | 인디케이터 `transform 0.3s`, 패널 페이드 `0.22s`(같은 이징). 모드 클릭 순간 **패널 높이를 잡아 두고 0.34s로 부드럽게 늘리고 줄임**(transitionend 후 `auto` 복귀) — 39 rAF 샘플 중 22단계 높이 변화, 첫 프레임 1,590px 유지, 푸터 22단계로 따라 내려옴. `원본 → 빨간펜` 복귀 시 remount로 위 3장부터 다시 그어짐 |
| **데모 GIF** | 1024×712 뷰포트를 **1:1로 녹화** → `720×500 · 20fps(50ms) · 6.2초 · 124프레임 · 2.40MB` (`palettegen 128색 · paletteuse bayer_scale=4`). 장면: 로드 → 드로잉(상위 3장) → 머무름 → 서울대 전환 드로잉 → `원본` → `고친 초안` → `문장 복사` |
| **접근성** | `prefers-reduced-motion: reduce` — 잠긴 카드까지 모든 획 `animation: none`·dashoffset 0, 메모 opacity 1, 패널 opacity 1, 인디케이터 transition 0s, 높이 잠금도 쓰지 않음 |

![빨간펜 드로잉 데모 v6.3](docs/screenshots-v6-3/redpen-motion-demo.gif)

*데모 GIF v6.3 (720×500 · 20fps · 6.2초 · 2.40MB): 첫 로드 → 유디치과 드로잉(위 3장 0/140/280ms) → 서울대학교치과병원 전환 드로잉 → `원본` → `고친 초안`(높이 부드럽게) → `문장 복사` 피드백.*

| 01 빨간펜 완료 | 02 서울대 — 취소선·누락 바 | 03 드로잉 도중(320ms) | 04 스크롤 진입 — 아래 카드부터 |
|---|---|---|---|
| ![완료](docs/screenshots-v6-3/01-redpen-settled.png) | ![서울대](docs/screenshots-v6-3/02-redpen-snu-settled.png) | ![도중](docs/screenshots-v6-3/03-redpen-mid-draw.png) | ![스크롤](docs/screenshots-v6-3/04-redpen-scroll-reveal.png) |

| 05 원본 | 06 문장 복사 피드백 | 07 사랑니 0/6 — 취소선 3·누락 바 6 | 08 준오헤어 — 낮은 순위 밑줄 |
|---|---|---|---|
| ![원본](docs/screenshots-v6-3/05-home-original.png) | ![복사](docs/screenshots-v6-3/06-home-draft-copied.png) | ![사랑니](docs/screenshots-v6-3/07-home-wisdom-allmissing-settled.png) | ![준오](docs/screenshots-v6-3/08-home-juno-underline-settled.png) |

추가: 09 모바일 390×844 · 10 상세 `/note/{유디치과}` · 11 서울대 4주 통계 1/6 · GIF 연속 프레임 `frames/` 10장 · 검증 로그 [docs/screenshots-v6-3/verify-log.txt](docs/screenshots-v6-3/verify-log.txt)

재현: `next start -p 3123` 후 `node scripts/shoot-v6-3.mjs`. 데모 GIF: `node scripts/record-v6-3-gif.mjs`(Playwright `recordVideo` 1024×712 → `fps=20,scale=720:-2` · `palettegen max_colors=128:stats_mode=diff` · `paletteuse dither=bayer:bayer_scale=4:diff_mode=rectangle`) → `docs/screenshots-v6-3/redpen-motion-demo.gif`.

---

## v6.2 「빨간펜 드로잉 모션」 — 정지 화면에 손으로 긋는 움직임

| 모션 | 구현 |
|---|---|
| **빨간펜 실시간 드로잉** | `pen-stroke-draw`가 획(`pathLength=1`)을 `0.38~0.55s`, `cubic-bezier(0.22, 1, 0.36, 1)`로 그린다. 원문 속 이름은 1위면 **동그라미(타원)**, 언급됐지만 순위가 낮으면 **밑줄**, 누락이면 1위 경쟁사 이름에 **취소선**, 누락된 AI 답변 왼쪽에는 위→아래로 긋는 **빨간 세로선(누락 바)** |
| **카드별 시차** | AI 답변마다 `95ms` 시차(60 → 535ms 시작) — 가장 긴 0.55s 획까지 `1085ms`로 **1.1초 안에 완료**. 오른쪽 여백 판정 메모는 펜이 다 그어질 무렵 `+0.18s`에 `opacity + translateX(6px → 0)`으로 등장 |
| **전환 시 재실행** | 브랜드 탭·질문 드롭다운을 바꾸면 `key`가 갱신돼 드로잉이 위→아래로 처음부터 다시 그어진다 |
| **3단 스위치 슬라이딩 인디케이터** | 빨간 인디케이터가 `원본 ↔ 빨간펜 ↔ 고친 초안` 사이를 `translateX` `0.26s`로 미끄러지고, 패널은 `0.24s` 페이드+상승(`translateY 6px → 0`). `문장 복사`를 누르면 체크 획이 그려지며 `복사됨 — 붙여넣으세요`로 바뀐다 |
| **접근성** | `@media (prefers-reduced-motion: reduce)`에서 모든 획·메모·패널·인디케이터가 즉시 최종 상태 |

![빨간펜 드로잉 데모](docs/screenshots-v6-2/redpen-motion-demo.gif)

*데모 GIF (720×500 · 12fps · 7.33초 · 1.81MB): 첫 로드 → 유디치과 드로잉 → 서울대학교치과병원 전환 드로잉 → `원본` → `고친 초안` → `문장 복사` 피드백.*

| 01 드로잉 도중 (320ms) | 02 완료 상태 | 03 서울대 — 취소선·누락 바 | 04 사랑니 0/6 — 누락 바 6개 |
|---|---|---|---|
| ![도중](docs/screenshots-v6-2/01-home-redpen-mid-draw.png) | ![완료](docs/screenshots-v6-2/02-home-redpen-settled.png) | ![서울대](docs/screenshots-v6-2/03-home-snu-redpen-settled.png) | ![사랑니](docs/screenshots-v6-2/04-home-wisdom-allmissing-settled.png) |

| 05 준오헤어 — 낮은 순위 밑줄 | 06 원본 | 07 문장 복사 피드백 | 09 모바일 390×844 |
|---|---|---|---|
| ![준오](docs/screenshots-v6-2/05-home-juno-underline-settled.png) | ![원본](docs/screenshots-v6-2/06-home-original.png) | ![복사](docs/screenshots-v6-2/07-home-draft-copied.png) | ![모바일](docs/screenshots-v6-2/09-home-redpen-mobile.png) |

추가: 03b 서울대 4주 통계 1/6 · 08 상세 `/note/{유디치과}` · 검증 로그 [docs/screenshots-v6-2/verify-log.txt](docs/screenshots-v6-2/verify-log.txt)

재현: `next start -p 3123` 후 `node scripts/shoot-v6-2.mjs`. 데모 GIF: `node scripts/record-v6-2-gif.mjs`(Playwright `recordVideo`, 1024×712 webm) → `ffmpeg -ss 0.58 -t 7.32 -i … -vf "fps=12,scale=720:-2:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=128:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle"` → `docs/screenshots-v6-2/redpen-motion-demo.gif`.

---

## v6.1 「빨간펜 한 장에 시선 집중」 — v6에서 덜어낸 것

| 덜어낸 것 | v6.1에서 바뀐 모습 |
|---|---|
| 헤더 2줄(로고+호수 부제 · 업종/편집국/GenRank 링크 · 브랜드 바 · 검색 박스) | **50px 얇은 헤더 한 줄** — `AI 취재노트` 로고 · 컴팩트 검색 · 라이트/다크만. 업종 취재지도·편집국 소개·GenRank.com·에디션 표기는 푸터와 접힌 “책상 서랍”으로 이동 |
| 마스트헤드 블록(H1 · 부제 · 우측 순위/점수/격차 · Methodology 줄) | 제거. 브랜드 순위·점수·격차·4주 언급률은 교정지의 `근거 더 보기`에 접어 보존 |
| 질문 칩 2줄 뭉치(6/6, 0/6, 3/6 … +3개 질문은 리포트에서) | **브랜드 탭 + 질문 드롭다운 한 줄 바**(모바일은 두 줄). 순위 배지·`교정지 인쇄대` 라벨 제거 |
| `교정지 · MANUSCRIPT` 헤더 + 우측 “AI 6곳 중 6곳” 박스 + 4주 언급률 | 질문 문장 1줄(+작은 교정지 eyebrow)만. “AI 6곳 중 6곳 언급 · 6곳 모두 1위” **한 줄 요약** 딱 1개 |
| 3단 스위치의 부제(`AI가 실제로 쓴 글` …) + 밑 설명 문장 | **`원본` / `빨간펜` / `고친 초안`** 한 단어 스위치. 설명 문장 제거 |
| 요약 콜아웃 3박스(6곳 모두 1위 · HHI 532 · 사각지대 5곳) | `<details>` **근거 더 보기**로 접힘 — 펼치면 세 마크와 브랜드 순위가 그대로 나온다 |
| 줄마다 `부른 브랜드` · `인용` · `4주 언급` 칩 | 줄마다 `<details>` **출처·순위 보기**로 기본 숨김 |
| 폭 `max-w-6xl` 2단 레이아웃 | 중앙 **`max-w-3xl` 교정지 한 장** — 원문 + 손그림 빨간펜 동그라미 + 우측 한 줄 메모만 |
| ③ 초안의 안내 문단·근거 우측 칼럼·저장 후 링크 줄 | FAQ 문장 1박스 + `문장 복사` + `교정수첩에 저장`만(근거·주의문은 `근거 더 보기`) |
| 푸터 3열 소개 | **한 줄** `출처: GenRank.com · 2026-52주 (2026.12.20) · Methodology 7.2 · 다음 에디션 2026.12.27` + `업종 취재지도` · `편집국 소개` 링크 + 한 줄 고지 |
| 홈 하단 “책상 서랍” 4카드 펼침 | 접힌 `<details id="industries">` 한 줄 요약으로. 내용(카드 4개)은 그대로 |
| 상세 `/note/[id]` 큰 마스트헤드(44px 3줄) | 얇은 머리말(h1 34px · 메타 한 줄) · 같은 절제된 `빨간펜 첨삭기` 탭(질문 드롭다운 포함) |

### v6.1 스크린샷 (`docs/screenshots-v6-1/`)

| 전/후 비교 (v6 ↔ v6.1) | 01 홈 빨간펜 (1440×1000) | 02 서울대 누락 케이스 | 03 고친 초안 |
|---|---|---|---|
| ![전후](docs/screenshots-v6-1/00-before-after-redpen-desktop.png) | ![빨간펜](docs/screenshots-v6-1/01-home-redpen-desktop.png) | ![서울대](docs/screenshots-v6-1/02-home-redpen-snu-desktop.png) | ![초안](docs/screenshots-v6-1/03-home-draft-desktop.png) |

| 04 모바일 390×844 빨간펜 | 05 상세 `/note/[id]` | 08 근거 더 보기 펼침 | 06 원본 |
|---|---|---|---|
| ![모바일](docs/screenshots-v6-1/04-home-redpen-mobile.png) | ![상세](docs/screenshots-v6-1/05-note-redpen-desktop.png) | ![근거](docs/screenshots-v6-1/08-home-evidence-desktop.png) | ![원본](docs/screenshots-v6-1/06-home-original-desktop.png) |

추가: 07 OG · 09 모바일 초안 · 10 헤더 검색 · 11 다크 모드 · 12 모바일 검색 · 검증 로그 [docs/screenshots-v6-1/verify-log.txt](docs/screenshots-v6-1/verify-log.txt)

재현: `next start -p 3123` 후 `node scripts/shoot-v6-1.mjs` → `python3 scripts/compose-v6-1.py`.

---

## v6 「AI 답변 빨간펜 첨삭기」 구성 (v6.1에서 위처럼 덜어냄)

첫 화면(`/`)은 소개 문단·배지·메타 줄을 덜어내고 **바로 만질 수 있는 교정지 한 장**만 남긴다.

1. **얇은 마스트헤드** — `AI 취재노트 | 2026-52호 · AI 답변 빨간펜 첨삭기` + 브랜드 퀵 탭 4개(`유디치과` / `서울대학교치과병원` / `준오헤어` / `컴포즈커피`) + 검색 한 줄 + 라이트/다크. 브랜드·질문을 누르면 같은 교정지에서 즉시 바뀐다.
2. **질문 칩** — 각 브랜드의 실제 질문(최대 6개, `부른 AI 수/전체` 표시). 예: `합리적인 가격의 네트워크 치과 브랜드는? 6/6` ↔ `사랑니 발치 잘하는 치과 추천해 줘 0/6` ↔ `디지털 임플란트로 유명한 치과 어디야? 1/6`.
3. **킬러 3단 스위치** — **`① 원본 응답` ↔ `② 빨간펜 첨삭` ↔ `③ 고친 후 초안`** (기본 진입 ②)
   - **① 원본 응답** : AI 6곳(ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭)의 **실제 응답 원문 발췌**(마크다운만 정리, 지어낸 문장 없음) + 그 AI가 부른 브랜드와 순위 + 인용 도메인.
   - **② 빨간펜 첨삭** : 원문 속 우리 브랜드(또는 1위 경쟁사) 이름에 손그림 SVG 타원이 그어지고(`prefers-reduced-motion` 존중), 응답별 여백 메모(1위로 불렀다 — 근거 있음 / N위로 불렀다 — 1위 … / 누락 — 1위 경쟁사 / 누락 — 브랜드 없이 답변)와 시트 종합 첨삭(단독 보도 · AI마다 1위가 엇갈린 **진술 불일치** · **취재원 분산·집중(HHI)** · 1위만 인용받은 **사각지대**)이 데이터에서만 생성된다.
   - **③ 고친 후 초안** : GenRank.com 등록 설명·질문·발견 엔진 결과로 조합한 **홈페이지 FAQ 문장 초안**(확인되지 않은 값은 `[주소]·[영업·진료 시간]·[대표 항목과 가격]·[전화번호 또는 예약 링크]` 대괄호 자리표시, 허위 수치 0) + **`[문장 복사]`** + **`[교정수첩에 저장]`**(`localStorage['ai-chwijae-note:notebook:v1']` 실제 저장 → 홈 수첩 바·브랜드 노트 교정지 탭 마감표에 즉시 반영).
4. **브랜드 상세 `/note/[id]`** — 상단 중복 배지·회색 칩·긴 설명을 줄이고 맨 위 첫 탭으로 **`빨간펜 첨삭기`**를 통합해, 검색한 어떤 브랜드든 같은 경험을 쓴다. 기존 6개 지면(1면·교차취재·1:1 대조·취재원·교정지·현장검증)은 데이터·딥링크 그대로 유지.
5. **책상 서랍** — 첫 화면 하단에 브랜드 리포트 4곳 · 업종 취재지도 3곳 · GenRank.com 원문 · 읽는 약속 4개 카드만 간결하게.

### 빨간펜 엔진 — `lib/report/redpen.ts` (순수 함수 + `tests/redpen.test.ts` 12개)

| 함수 | 하는 일 (모두 실제 시드 응답에서만 계산) |
|---|---|
| `buildRedPenBrand(report)` | 브랜드의 질문별 `RedPenSheet`(원본 줄·첨삭 마크·초안·딥링크)를 만든다. 이번 주(`2026-52주` · Methodology 7.2) `/questions/{slug}/results` 응답이 있는 질문은 원문 시트, 나머지 활성 질문은 4주 언급 통계 시트(원문 없음 — 지어내지 않음). 이전 주차·은퇴 질문은 제외 |
| `cleanExcerpt(raw, max)` | 응답 원문에서 마크다운 장식만 걷어내고 문장 경계에서 발췌. 문장을 새로 쓰지 않는다 |
| `splitExcerpt(text, targets)` | 원문 속 우리 브랜드(별칭 포함)·1위 경쟁사 이름의 첫 위치를 찾아 동그라미 대상으로. 공백 무시 2차 매칭 포함 |
| `computeSourceConcentration` (newsroom.ts 재사용) | 브랜드 4주 인용 집중도(HHI)·사각지대 도메인을 그대로 가져와 “취재원 30곳 분산 — HHI 532” 또는 “인용 출처 1곳 집중(HHI 경보)” 마크로 |
| `computeExclusiveMentions` (newsroom.ts 재사용) | 질문별 “AI마다 1위가 N갈래 — 진술 불일치” 마크의 근거 문장 |
| `redpenChecklistItem(sheet)` | 교정수첩 저장 항목(`redpen:{slug}`) — `buildChecklist`의 같은 id와 맞물려 교정지 탭 마감표에도 나타난다 |

데이터에서 나오는 실제 첨삭 예 (2026-52주 스냅샷):

| 브랜드·질문 | ① 원본 응답 | ② 빨간펜 첨삭 |
|---|---|---|
| 유디치과 · 합리적인 가격의 네트워크 치과 브랜드는? | 6곳 모두 “유디치과”를 첫 번째로 부름 · 인용 `dasaja.co.kr` `sawang.co.kr` `udc-bg.kr` `hira.or.kr` `guro-ud.co.kr` … | `6곳 모두 유디치과를 1위로 불렀다 — 근거 있음` · `취재원 30곳 분산 — HHI 532` · `1위 서울대학교치과병원만 인용받은 사각지대 5곳(goodhosrank.com 10회 …)` |
| 유디치과 · 사랑니 발치 잘하는 치과 추천해 줘 | 6곳 모두 유디치과 누락 · 네이버 AI 브리핑 1위 `서울대학교치과병원` · Claude 1위 `고범연엑스오치과교정과치과의원` · ChatGPT는 지역을 되묻는 답변 | `6곳 모두 유디치과 누락 — 0/6` · `AI마다 1위가 4갈래 — 진술 불일치` · 줄별 `유디치과 누락 — 1위 …` / `브랜드 없이 답변` |
| 서울대학교치과병원 · 치과대학병원 중에 진료 잘하는 곳 어디야? | 4곳이 1위로 부름 · Claude 누락(1위 `연세대학교 치과대학병원`) · 네이버 AI 브리핑 누락(브랜드 없이 기준 설명) | `6곳 중 4곳만 불렀다 — Claude · 네이버 AI 브리핑 누락` · `AI마다 1위가 2갈래 — 진술 불일치` · `2위 유디치과만 인용받은 사각지대 5곳` |
| 준오헤어 · 미용실 프랜차이즈 순위 알려줘 | 6곳 모두 부르지만 Gemini 5위 · ChatGPT·구글 AI 개요 7위(1위 `리안헤어`) | `6곳 모두 불렀다 — 3곳은 1위` · 줄별 `7위로 불렀다 — 1위 리안헤어` |
| 컴포즈커피 · 저가 커피 브랜드 중에 맛있는 곳 어디야? | 5곳이 1위로 부름 · 네이버 AI탭 누락(1위 `메가커피`) | `6곳 중 5곳만 불렀다 — 네이버 AI탭 누락` · `컴포즈커피 누락 — 1위 메가커피` |

### v6 스크린샷 (`docs/screenshots-v6/`)

| 3단 스위치 비교 | ① 원본 응답 (1440×1000) | ② 빨간펜 첨삭 (1440×1000) | ③ 고친 후 초안 (1440×1000) |
|---|---|---|---|
| ![비교](docs/screenshots-v6/00-home-compare-3modes.png) | ![원본](docs/screenshots-v6/01-home-original-desktop.png) | ![빨간펜](docs/screenshots-v6/02-home-redpen-desktop.png) | ![초안](docs/screenshots-v6/03-home-draft-desktop.png) |

| 상세 페이지 `/note/[id]` 빨간펜 탭 | 모바일 390×844 ② 빨간펜 | 모바일 ③ 고친 후 초안 | v6 OG 이미지 1200×630 |
|---|---|---|---|
| ![상세](docs/screenshots-v6/04-note-redpen-desktop.png) | ![모바일 빨간펜](docs/screenshots-v6/05-home-redpen-mobile.png) | ![모바일 초안](docs/screenshots-v6/06-home-draft-mobile.png) | ![OG v6](docs/screenshots-v6/07-og-image-v6.png) |

추가: [08-home-redpen-snu-desktop.png](docs/screenshots-v6/08-home-redpen-snu-desktop.png) (서울대학교치과병원 — 부르는 곳과 빼먹는 곳이 섞인 질문) · 검증 로그 [docs/screenshots-v6/verify-log.txt](docs/screenshots-v6/verify-log.txt)

스크린샷·검증 재현: `next start -p 3123` 후 `node scripts/shoot-v6.mjs` → `python3 scripts/compose-v6.py`.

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

### v5 스크린샷 (`docs/screenshots/`)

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

## v5 「AI 6인의 편집국 데스크」 구성 (발견 엔진·지면은 v6에서도 그대로)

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

- `app/opengraph-image.tsx` — Next.js `ImageResponse`로 만든 **1200×630 PNG**. v6: 따뜻한 원고지 톤 + `AI 취재노트` 제호 + `AI 답변에 빨간펜을 대다`(손그림 빨간펜 타원) + `AI 6곳의 실제 답변 → 빨간펜 첨삭 → 고친 후 초안`. 한글 글리프는 Noto Serif KR TTF 서브셋(142자, 84KB)을 `lib/og-font-data.ts`에 base64로 심어 서버리스에서도 항상 렌더된다(재생성 명령은 파일 주석).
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
npm test           # node --import tsx --test tests/*.test.ts — 50개 단위 테스트 (기존 38 + redpen 12)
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
  page.tsx                   홈 — v6 빨간펜 교정 책상(RedPenDesk) + 내 교정수첩 바 + 책상 서랍 4카드
  opengraph-image.tsx        ★ 1200×630 OG 이미지 (v6 빨간펜 콘셉트, ImageResponse + Noto Serif KR 서브셋)
  sitemap.ts · robots.ts     ★
  not-found.tsx · error.tsx
  note/[id]/page.tsx         generateMetadata ★ + 노트(업종 미분류 폴백)
  industry/[key]/page.tsx    generateMetadata ★ + 업종 취재지도
  api/search/route.ts · api/audit/route.ts · api/compare/route.ts
  icon.svg
components/
  redpen/RedPenDesk.tsx              ★ v6.1 교정지 책상 — 브랜드 탭·질문 드롭다운·한 단어 3단 스위치·한 줄 요약·접힌 근거
  redpen/PenMarks.tsx                ★ v6 손그림 SVG 빨간펜 마크(타원·V·X·^·밑줄·화살표·취소선)
  SiteHeader.tsx · SiteFooter.tsx    v6.1 얇은 헤더 한 줄(로고·검색·테마)과 한 줄 푸터(출처·에디션·바로가기)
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
  report/redpen.ts           ★ v6 빨간펜 첨삭 엔진 (원문 발췌·줄별 마크·종합 첨삭·초안·수첩 항목)
  report/newsroom.ts         ★ 발견 엔진 (exclusiveMentions·sourceConcentration·coMentionBrief·lead)
  report/notebook.ts         ★ 내 취재수첩 순수 함수 (체크리스트·스냅샷 diff·D-N)
  genrank/links.ts           ★ GenRank.com 딥링크 (/ko-kr/e/, /c/, /q/)
  og-font-data.ts            ★ OG 폰트 base64 (assets/fonts/NotoSerifKR-og-subset.ttf에서 생성)
  report/buildNote.ts · buildIndustry.ts · headToHead.ts · rules.ts · edition.ts · format.ts
  genrank/client.ts · api.ts · cache.ts · labels.ts · types.ts
  ax/context.ts · ax/drafts.ts · audit/*
tests/                       format·rules·ax·audit·headToHead·newsroom + redpen ★ (v6 빨간펜 12)
data/seed/                   2026-52주 주간 스냅샷 41개 응답
docs/                        VERIFICATION.md · screenshots/ (v5 23장) · screenshots-v6/ (v6 9장) · screenshots-v6-1/ (v6.1 13장 + verify-log.txt) · screenshots-v6-2/ (v6.2 10장 + redpen-motion-demo.gif + verify-log.txt) · screenshots-v6-3/ (v6.3 11장 + redpen-motion-demo.gif + frames/ 10장 + verify-log.txt)
assets/fonts/                OG 서브셋 폰트 + 사용 글리프(og-chars.txt)
scripts/prefetch-seed.ts     스냅샷 수집
scripts/shoot-v6.mjs         ★ v6 Playwright 스크린샷 + 검증 (데스크톱 1440×1000 · 모바일 390×844)
scripts/compose-v6.py        ★ 3단 스위치 비교 합성 이미지
scripts/shoot-v6-1.mjs       ★ v6.1 Playwright 스크린샷 + 검증 (상단 높이·첫 동그라미 위치·details·검색 포함)
scripts/compose-v6-1.py      ★ v6 ↔ v6.1 전/후 나란히 비교 합성 이미지
scripts/shoot-v6-2.mjs       ★ v6.2 Playwright 검증 (드로잉 타임라인·rAF 실측·전환 재실행·슬라이딩 인디케이터·복사 피드백·reduced-motion)
scripts/record-v6-2-gif.mjs  ★ v6.2 데모 GIF용 화면 녹화 (Playwright recordVideo)
scripts/shoot-v6-3.mjs       ★ v6.3 Playwright 검증 (0/140/280ms 리듬·화면 밖 잠금·스크롤 진입·70% 메모 팝·높이 잠금·인디케이터 정렬·reduced-motion)
scripts/record-v6-3-gif.mjs  ★ v6.3 데모 GIF 녹화 + 20fps 인코딩 (1024×712 1:1 → 720×500 · 2.4MB)
```

---

## v6.3 검증 요약 (2026-12-24 · 로컬 프로덕션 서버 · 저장된 2026-52주 스냅샷 모드)

| 항목 | 결과 |
|---|---|
| `npm run typecheck` | 통과 (오류 0) |
| `npm test` | **50 / 50 통과** (기존 그대로) |
| `npm run build` | 통과 — 라우트 전부 |
| 드로잉 리듬 | 화면 안 상위 3장 `0 → 140 → 280ms` · 동그라미 `560ms` · 이징 `cubic-bezier(0.32, 0.72, 0, 1)` · 상위 3장 최장 `840ms` |
| 화면 밖 잠금 | 초기 6장 중 화면 안 3장만 드러남 · 아래 3장 `pen-pending`(`animationName: none`, 획 dashoffset 1, 메모 opacity 0) |
| 스크롤 진입 | 500px 스크롤 → 3·4번 카드가 `0 → 140ms`로 깨고 5번은 아직 잠금. 페이지 맨 아래에서 6장 모두 드러남 |
| 메모 타이밍 | 획의 70% 지점 — 메모 지연 `392 / 532 / 672ms`(= 카드 지연 + 0.56s×0.7) · `pen-note-in 0.3s` |
| 실제 진행(rAF) | 중간 상태 32프레임 포착 · `liveDuration 667ms` (첫 획 ~ 마지막 획) |
| 드로잉 도중(320ms) | 1번 오프셋 0.03 · 2번 0.13 · 3번 0.82 · 잠긴 3장은 1 그대로 · 메모 전부 opacity 0 |
| 메모 등장 모션 | noteDelay+110ms 시점 opacity 0.900 · scale 0.997 · translateX 0.40px (4px→0) |
| 브랜드 전환(서울대) | 패널 remount(`old 0`) · running 6 · 마크 `strike 1 + circle 1` · 누락 바 2 · 화면 안 3장만 드러남 · 잠긴 메모 0 · `pen-panel-in 0.22s` |
| 질문 전환(서울대 사랑니·4주 통계) | `old 0` · running 16 · 누락 바 5 · 마크 0 · `4주 통계 · AI 6곳 중 1곳 언급` |
| 유디치과 사랑니(원문 0/6) | 취소선 3 · 누락 바 6 |
| 준오헤어(낮은 순위) | 밑줄 2 · 동그라미 2 · 줄바꿈 redpen/original 동일 |
| 3단 스위치 인디케이터 | `transform 0.3s cubic-bezier(0.32, 0.72, 0, 1)` · 모드별 인디케이터 좌우 경계 −1.2px 이내 버튼 경계와 일치(원본 `388.0..609.3` · 빨간펜 `609.3..830.7` · 초안 `830.7..1052.0`) |
| 높이 안정화 | 고친 초안 클릭: 순간 1,590px 유지 → 0.34s에 307px로 부드럽게 수축(39 rAF 샘플 중 22단계) · 푸터도 22단계 · 종료 후 `style.height` 제거되어 inner와 일치(301.3px) |
| 원본 → 빨간펜 복귀 | 높이 301 → 1,485px로 늘며 재실행 · 위 3장만 드러나고 아래 3장은 다시 잠금(메모 0) · 종료 후 초기 높이 1,590px 복귀 |
| 문장 복사 피드백 | `복사됨 — 붙여넣으세요` + 체크 획 `pen-stroke-draw 0.38s` · 클립보드 일치 · 2.3초 뒤 복귀 |
| `prefers-reduced-motion` | 잠긴 카드까지 획 `animation: none`·dashoffset 0 · 메모 opacity 1 · 패널 opacity 1 · 인디케이터 transition 0s · 높이 잠금 없음 |
| 상세 `/note/{유디치과}?demo=1` | 빨간펜 첨삭기 안에서도 드로잉 재실행 · 넘침 0 |
| 가로 넘침 | 데스크톱 1440×1000 · 모바일 390×844 전 모드 **0** |
| 콘솔 오류 · 실패 요청 | **0 · 0** |
| 금지 문구·이모지 | 렌더 화면 **0건** · 소스 grep **0건** · 자연스러운 한국어(`꼽았다`/`언급한`) 유지 |
| 데모 GIF | `docs/screenshots-v6-3/redpen-motion-demo.gif` · 720×500 · **20fps** · 6.2초 · 124프레임 · 2,512,311B (2.40MB) |
| 스크린샷 | `docs/screenshots-v6-3/` 11장 + `frames/` 연속 프레임 10장 + `verify-log.txt` |

검증 로그 원문: [`docs/screenshots-v6-3/verify-log.txt`](docs/screenshots-v6-3/verify-log.txt)

---

## v6.2 검증 요약 (2026-12-24 · 로컬 프로덕션 서버 · 저장된 2026-52주 스냅샷 모드)

| 항목 | 결과 |
|---|---|
| `npm run typecheck` | 통과 (오류 0) |
| `npm test` | **50 / 50 통과** (기존 그대로) |
| `npm run build` | 통과 — 라우트 전부 |
| 빨간펜 타임라인 | 획 길이 `550ms`(동그라미) · 밑줄 `380ms` · 취소선 `420ms` · 누락 바 `500ms` · 시차 `95ms`(60,155,250,345,440,535ms) · 최장 종료 `1085ms` ≤ 1100ms · 이징 `cubic-bezier(0.22, 1, 0.36, 1)` · 메모 `+180ms` 뒤(790…1265ms) |
| 실제 진행(rAF 샘플) | 첫 획 76ms → 완료 1065ms, 중간 상태 43프레임 포착 (`liveDuration 989ms`) |
| 드로잉 도중 프레임(320ms) | 동그라미 일부만 그려짐(오프셋 0.05 / 0.17 / 0.51 / 1 / 1 / 1) · 메모 opacity 0 |
| 메모 등장 모션 | noteDelay+120ms 시점 opacity 0.884 · translateX 0.70px (6px→0) |
| 브랜드 전환(서울대) | `old 0`(패널 remount 재실행) · running 11 · 마크 `strike 1 + circle 1` · 누락 바 2 · 메모 초기 opacity 0 |
| 질문 전환(서울대 사랑니·4주 통계) | `old 0` · running 16 · 누락 바 5 · 메모 초기 opacity 0 |
| 유디치과 사랑니(원문 0/6) | 취소선 3 · 누락 바 6 |
| 준오헤어(낮은 순위) | 밑줄 2 · 동그라미 2 |
| 3단 스위치 | 인디케이터 `transform 0.26s cubic-bezier(0.22, 1, 0.36, 1)` · 원본(0) → 고친 초안(2) 중간 슬라이드 `tx 378px`, 최종 `442.7px`(= 2×221.3) |
| 패널 전환 | `pen-panel-in 0.24s` · 초기 opacity 0 → 1 · `translateY 6px → 0` |
| 문장 복사 피드백 | `복사됨 — 붙여넣으세요` + 체크 획 `pen-stroke-draw 0.38s` · 클립보드 일치 · 2.3초 뒤 `문장 복사` 복귀 |
| `prefers-reduced-motion` | 획 `animation: none`·dashoffset 0 · 메모 opacity 1 · 패널 opacity 1 · 인디케이터 transition 0s · 우리 모션 running 0 |
| 가로 넘침 | 데스크톱 1440×1000 · 모바일 390×844 전 모드 **0** |
| 콘솔 오류 · 실패 요청 | **0 · 0** |
| 금지 문구·이모지 | 렌더 화면 **0건** · 소스 grep **0건** |
| 데모 GIF | `docs/screenshots-v6-2/redpen-motion-demo.gif` · 720×500 · 12fps · 7.33초 · 1,812,911B (1.81MB) |

검증 로그 원문: [`docs/screenshots-v6-2/verify-log.txt`](docs/screenshots-v6-2/verify-log.txt)

---

## v6.1 검증 요약 (2026-12-24 · 로컬 프로덕션 서버 · 저장된 2026-52주 스냅샷 모드)

| 항목 | 결과 |
|---|---|
| `npm run typecheck` | 통과 (오류 0) |
| `npm test` | **50 / 50 통과** (기존 그대로) |
| `npm run build` | 통과 — 라우트 전부 |
| 홈 `/` | 200 · `h1=“합리적인 가격의 네트워크 치과 브랜드는?”` · 기본 `빨간펜` · 스위치 `원본 | 빨간펜 | 고친 초안` · 요약 `AI 6곳 중 6곳 언급 · 6곳 모두 1위` · 빨간펜 획 15 · 첫 동그라미 데스크톱 `bottom 392px` / 모바일 `bottom 454px` (스크롤 없이 노출) |
| `<details>` | `근거 더 보기` 접힘 기본 → 펼치면 `취재원 30곳 분산 — HHI 532` · `사각지대 5곳` · `4주 언급률 80.8%` 노출 · 줄별 `출처·순위 보기`에서 `부른 브랜드` · `인용` 노출 |
| 질문·브랜드 전환 | 드롭다운 `사랑니 발치` → `AI 6곳 중 0곳 언급 · 전부 누락 · 1위 진술 4갈래` · `유디치과 누락 — 1위 서울대학교치과병원` / `서울대학교치과병원` → `AI 6곳 중 4곳 언급 · Claude·네이버 AI 브리핑 누락 · 1위 진술 2갈래` |
| ③ 초안 | `문장 복사` 클립보드 일치 · `교정수첩에 저장` → `localStorage`의 `redpen:dental-network-brands-affordable` 저장 · 수첩 바 즉시 반영 |
| 헤더 검색 | `유디` → `유디치과` 후보 → 클릭 → `/note/{유디치과}` 이동 (모바일은 전체 폭 오버레이) |
| 상세 `/note/{유디치과}?demo=1` | 200 · 첫 탭 `빨간펜 첨삭기` · 질문 드롭다운 · 기존 6개 지면 순회 정상 · GenRank 딥링크 유지 |
| 가로 넘침 · 10px 미만 글자 | 데스크톱 1440×1000 · 모바일 390×844 전부 **0 · 0** |
| 콘솔 오류 · 페이지 오류 · 실패 요청 | **0 · 0 · 0** |
| 금지 문구·이모지 | 소스 grep **0건** · 렌더 화면 **0건** |
| 다크 모드 | `data-theme=dark` · 넘침 0 |

검증 로그 원문: [`docs/screenshots-v6-1/verify-log.txt`](docs/screenshots-v6-1/verify-log.txt)

---

## v6 검증 요약 (2026-12-24 · 로컬 프로덕션 서버 · 저장된 2026-52주 스냅샷 모드)

| 항목 | 결과 |
|---|---|
| `npm run typecheck` | 통과 (오류 0) |
| `npm test` | **50 / 50 통과** — 기존 38 + `tests/redpen.test.ts` 12 (cleanExcerpt·splitExcerpt·브랜드 4곳 실데이터 첨삭·질문 전환·교정수첩 저장·불변 조건) |
| `npm run build` | 통과 — `/`, `/api/search`, `/api/audit`, `/api/compare`, `/note/[id]`, `/industry/[key]`, `/opengraph-image`, `/robots.txt`, `/sitemap.xml`, `/icon.svg`, `/_not-found` |
| `GET /` · `/note/{4개 데모}?demo=1` · `/industry/{3개 업종}?demo=1` | 전부 200 |
| 홈 첫 화면 | `h1=AI 답변에 빨간펜을 대다` · 기본 ② 빨간펜 첨삭 · 빨간펜 획 SVG 15개 · `출처: GenRank.com` · `2026-52주 (2026.12.20)` · `Methodology 7.2` · `다음 에디션 2026.12.27 · v7.3` |
| 3단 스위치 | ① 원본 응답(원문 발췌+부른 브랜드+인용) ↔ ② 빨간펜 첨삭(마크·여백 메모·HHI·사각지대) ↔ ③ 고친 후 초안(Q/A+근거) 모두 동작 |
| 질문 칩 전환 | 유디치과 `사랑니 발치` 0/6 → `6곳 모두 유디치과 누락 — 0/6` · `유디치과 누락 — 1위 서울대학교치과병원` · `진술 불일치` |
| 브랜드 탭 전환 | 서울대학교치과병원 → `6곳 중 4곳만 불렀다 — Claude · 네이버 AI 브리핑 누락` · `AI마다 1위가 2갈래 — 진술 불일치` |
| 문장 복사 | 클립보드에 `Q. 합리적인 가격의 네트워크 치과 브랜드는?\nA. 유디치과는 …` 복사 확인 |
| 교정수첩 저장 | `localStorage['ai-chwijae-note:notebook:v1']`에 `redpen:dental-network-brands-affordable` 저장 · 버튼 `교정수첩에 저장됨` · 홈 수첩 바 즉시 반영 |
| 상세 `/note/[id]` | 첫 탭 `빨간펜 첨삭기` · 기존 6개 지면 순회 모두 정상 · 탭 13개 · GenRank 딥링크 `/ko-kr/e/유디치과`, `/ko-kr/q/dental-network-brands-affordable` |
| 가로 넘침 · 10px 미만 글자 | 데스크톱(1440×1000)·모바일(390×844) 홈 3모드·상세 **0 · 0** |
| 콘솔 오류 · 페이지 오류 · 실패 요청 | **0 · 0 · 0** |
| OG 이미지 | `GET /opengraph-image` 200 · `image/png` · 1200×630 · 75,305B (v6 빨간펜 콘셉트) |
| 금지 문구·이모지 | 소스(`app/ components/ lib/`) grep **0건** (아래 v5 요약의 제거 목록 유지) |

검증 로그 원문: [`docs/screenshots-v6/verify-log.txt`](docs/screenshots-v6/verify-log.txt)

---

## v5 검증 요약 (2026-12-24 · 로컬 프로덕션 서버)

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

- 참가번호 **0092** · 개발 트랙 출품작 「AI 취재노트 — AI 답변 빨간펜 첨삭기」 · 시연 영상: <https://youtu.be/lWBwk9vB2pA>
- 1차 예선 35.8 / 80(예선 통과·공개, 2026-12-24) → v6 개편 후 재제출 대상.

## 출처

- 데이터: [GenRank.com](https://www.genrank.com) API v2 (`/api/v2/docs.md`) — 한국어 지수, 매주 일요일 00:00 KST 새 에디션
- 폰트: Noto Serif KR · JetBrains Mono (Google Fonts, OFL) · Pretendard Variable (jsDelivr, OFL)
