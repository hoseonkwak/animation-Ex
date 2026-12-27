# 애니메이션 탐색 범위 확대

상태: Spark 누락 수선·RSS 일간 발견 운영 검증 완료 · 새 RSS 첫 예약 증거 대기
확인일: 2026-12-09

목적: WSSS의 오래된 GSAP 목록만 매일 확인하는 상태에서, 새로 올라오는 실행 가능한 예제와 재구성할 웹 사례를 폭넓게 찾는 체계로 바꾼다.

현재 일간 발견은 CodePen Spark와 CodePen Blog·CSS-Tricks RSS가 맡고, WSSS·CodeMyUI·The Animated Web은 주간 보관 점검이다. 최신 변경과 실제 등록·공개 증거는 19절을 따른다. 아래 초기 수량·게이트는 각 확인 시점의 이력이다.

## 1. 초기 문제 이력 (2026-11-05)

- 예약 작업은 매일 WSSS `Animation/GSAP` 첫 페이지만 확인한다. 이 카테고리는 15개 글의 checkpoint가 이미 완료됐고, 목록의 가장 최근 글은 2021-04-21에 게시됐다.
- WSSS 홈에서 가장 최근에 보이는 글도 2024-08-09 게시물이다. 매일 0건은 파서 실패의 증거가 아니지만, 현재 출처만으로 새 예제를 계속 확보할 수 없다는 증거다.
- 관리자 화면의 신규 후보 수만으로는 실제로 어디를 몇 건 확인했는지 알 수 없다.

## 2. 탐색 대상

| 경로            | 찾을 것                                           | 공개 전 조건                                                               |
| --------------- | ------------------------------------------------- | -------------------------------------------------------------------------- |
| 실행 가능한 Pen | 공개 CodePen의 실제 Pen 링크와 제작자             | 현재 Embed가 실행되는지 확인. 원본 코드와 에셋은 복사하지 않음             |
| 튜토리얼·데모   | 애니메이션 글에 연결된 Pen 또는 독립 데모         | Pen이면 위 조건 적용. 그 외에는 자체 제작 코드가 준비될 때까지 재구성 대기 |
| 실제 웹 사례    | 애니메이션이 포함된 섹션, 특히 Hero·Scroll·Slider | 화면을 분석해 샘플 문구·이미지·SVG와 자체 코드로 재구성한 뒤 실행 검증     |

기술은 GSAP에 한정하지 않는다. CSS, SVG, Canvas, WebGL·Three.js와 브라우저 기본 API를 포함한다. 찾기 우선순위는 Hero, Scroll, Slider, 버튼·호버, 텍스트, 로딩·전환, 갤러리, 3D 순서다. 어려운 3D 사례도 발견 기록은 남기되 코드 제작과 검증이 끝나기 전에는 공개 예제로 세지 않는다.

D-066에 따라 Hero만을 위한 출처를 별도로 좁히지 않는다. 모든 출처에서 발견한 예제의 화면 구성과 적용 영역을 분류한다. 제목과 원본 카테고리의 키워드는 검토 신호일 뿐, 완결된 Hero를 확정하는 근거가 아니다.

## 3. 출처의 첫 구성

| 출처                                                      | 역할·주기                                               | 2026-11-05 확인 결과                                                | 도입 판단                                                                   |
| --------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| [CodePen Spark 공개 피드](https://codepen.io/spark/feed/) | 새 Pen 발견, 매일 확인                                  | HTTP 200, 최근 호 10개, 첫 호의 고유 Pen 링크 9개                   | 첫 자동 수집 대상으로 채택. 주간 발행이라 매일 신규를 보장하지는 않음       |
| [CSS-Tricks RSS](https://css-tricks.com/feed/)            | 애니메이션·CSS 글의 Pen 링크 발견, 매일 확인            | HTTP 200, 최근 글 15개. 표본 3개에는 Pen 링크 없음                  | 글 유형·태그 선별과 실제 링크 수율을 측정하는 파일럿                        |
| [DEV/Forem 공개 API](https://developers.forem.com/api/v1) | `gsap`, `animation`, `css` 등의 최근 글 발견, 매일 확인 | 공개 태그 조회 성공. 최근 글 표본 3개에는 Pen 링크 없음             | 잡음이 많으므로 본문에서 직접 Pen 링크가 확인된 항목만 후보화하는 파일럿    |
| [WSSS](https://wsss.tistory.com/)                         | 이미 수집한 보관 예제의 변경 감시, 주 1회               | GSAP 최신 글 2021년, 사이트 홈 최신 글 2024년                       | 신규 확보의 주력에서 제외. 카테고리 전체를 매일 재요청하지 않음             |
| [Codrops Creative Hub](https://tympanus.net/codrops/hub/) | 새 데모와 실제 웹 사례의 발견, 접근성 확인 후           | 공개 페이지에는 2026년 신규 데모가 있으나 현재 수집 요청은 HTTP 403 | 우회 수집하지 않음. 접근 가능한 공식 경로가 확인되기 전에는 자동화하지 않음 |

CodePen의 과거 Picks·Popular·Recent 및 Collection 피드는 이번 확인에서 HTTP 403이었다. 현재 접근 가능한 출처로 가정하지 않는다. [CodePen API v2](https://blog.codepen.io/docs/api/api-v2/)는 계정 소유 Pen 중심이므로 다른 제작자의 공개 Pen을 폭넓게 찾는 API로 쓰지 않는다.

출처를 늘릴 때는 공개 피드나 공식 API를 우선하고 robots·이용 조건·응답 코드를 출처별로 검증한다. 403 또는 429는 우회하지 않고 해당 출처의 실패 상태를 기록한다. 사이트별 요청은 직렬·제한된 속도로 실행하며 파일, 이미지와 원본 코드를 내려받지 않는다.

## 4. 공통 발견 흐름

```text
출처 목록/피드 확인
→ 원문 URL과 발견 경로 기록
→ Pen·데모·웹 사례 유형 판별
→ canonical URL 기준 중복 제거
→ 실행 가능 여부에 따라 후보/재구성 대기로 분기
→ 기존 품질 게이트
→ 공개
```

- 같은 Pen이 Spark, 기사, WSSS에 모두 등장하면 후보는 하나로 유지하고 발견 경로를 모두 남긴다.
- 코드로 실행할 수 있는 자료가 없는 외부 데모를 동영상이나 GIF만으로 공개하지 않는다.
- 새로운 출처의 발견만으로 자동 공개하지 않는다. D-063에 따라 Spark 후보는 명시적인 제목 태그와 실제 실행 증거가 모두 있는 작은 묶음만 자동 공개한다.
- CodePen Spark의 최신 링크는 `codepen.io/editor/{creator}/pen/{UUID}` 형식도 사용한다. 현재 정규화기는 구형 영숫자 Pen ID와 2.0 UUID를 모두 지원한다. 개별 후보의 Embed 실행 검증은 공개 전에 별도로 거친다.

## 5. 수집 결과 보고

매 실행 및 출처별로 `확인한 목록 수 → 발견 링크 수 → 신규 고유 URL 수 → 중복 수 → 후보 등록 수 → 실행 검증 수 → 공개 수`를 구분한다. 신규 후보가 0건이면 `새 글 없음`, `모두 중복`, `Pen 링크 없음`, `접근 차단`, `파서 실패` 중 실제 원인을 기록한다. 출처 이름, 마지막 성공 시각, 마지막 새 후보 시각과 다음 확인 시각을 관리자에게 보여준다. 신규 후보와 공개 예제 수를 섞어 보고하지 않는다.

## 6. 적용 순서와 완료 조건

1. **완료:** Spark RSS 파서와 구형·2.0 Pen URL 정규화를 만들고, 대표 2.0 Pen의 Embed 실행을 확인했다. 피드의 광고·외부 기사 링크는 후보에서 제외한다.
2. **완료:** 출처별 실행·발견 건수와 0건 사유를 저장하고 관리자 보고에 연결했다. Spark 첫 예약 실행 결과는 2026-11-07에 대조했다.
3. **완료:** Spark 후보를 Browser Run의 조건부 자동 검수에 연결했다. Production 첫 예약 검수에서 8건 중 4건이 통과·공개됐고, 표본의 실행 화면을 확인했다. 보류된 4건은 시각적 변화가 확인되지 않아 `NO_VISUAL_CHANGE_OBSERVED` 경고가 기록됐다.
4. **후속:** CSS-Tricks와 Forem의 소규모 읽기 전용 파일럿으로 Pen 링크 수율과 잡음을 측정한 뒤 운영 자동 수집 여부를 정한다.
5. **후속:** WSSS 주간 감시와 웹 사례 재구성 대기를 분리한다. Codrops 등 403 출처는 접근 가능한 공식 경로가 확인될 때만 추가한다.

첫 운영 완료 조건은 Spark에서 실제 새 Pen을 발견해 중복 없이 후보에 기록하고, 소유자가 관리자 화면에서 출처·건수·실행 근거를 확인하는 것이다. 새 Pen이 없는 날에도 모든 활성 출처의 성공 또는 실패 원인을 설명할 수 있어야 한다. 공개 예제 증가는 별도 실행 품질 게이트를 통과한 뒤에만 완료로 본다.

## 7. 읽기 전용 발견 파일럿 (2026-11-05)

- Spark 공개 RSS의 최근 10호에서 고유 Pen 링크 98개를 추출했다. 최신 호는 9개다.
- 운영 D1 `sources.canonical_url`과 구형·2.0 URL을 정규화해 대조한 결과 기존 항목 0개, 새 링크 98개였다. 이 가운데 2.0 주소가 92개, 구형 주소가 6개다.
- CSS-Tricks RSS의 최근 글 15개에는 직접 Pen 링크가 0개였다. 글 본문 추가 탐색은 이번 파일럿에서 하지 않았다.
- 98개 중 Spark 본문에서 제목과 설명을 붙여 주 예제로 소개한 Pen은 55개였다. 나머지 43개는 챌린지 참가작, 이전 작품 등 본문 안의 참고 링크다. 98개를 모두 애니메이션 후보로 등록하면 주제와 품질이 섞인다.
- 55개를 인앱 브라우저에서 직접 열어 공개 상태, 빌드 결과와 실제 Preview iframe을 확인했다. **53개는 페이지와 실행 미리보기가 열렸고**, [`The Road Dreams`](https://codepen.io/editor/zhenyu-xiao/pen/019f90a0-d102-7736-8c0f-760b0bf76c7b)는 재확인해도 CodePen 404였다. [`Randomness (CSS Only)`](https://codepen.io/villepreux/pen/azdgZRG)는 구형 Pen에서 Preview가 열렸지만 정적인 CSS 난수 배치 예제다. 따라서 55개 중 54개가 열리고, 그중 신형 Pen 53개의 빌드 성공과 Preview를 확인했다.
- 설명과 제목으로 주제가 명확한 모션 예제는 39개다. 나머지 열리는 Pen 15개에는 정적 디자인·기능 데모나 모션 여부가 애매한 사례가 있어 개별 동작 검수가 필요하다. **39개는 모션 후보의 1차 선별 수**이며, 실제 동작·외부 자산·권리·우리 사이트의 Embed 정책을 모두 통과한 공개 가능 수가 아니다.
- 신형 주소의 실제 Embed [`Scroll-Driven Photo Gallery`](https://codepen.io/editor/cbolson/embed/01a187ae-e212-756d-8f6c-a76c594987bf)에서 Preview iframe이 `codepen.dev` 실행 화면과 이미지 요소를 렌더링하는 것을 확인했다. 편집기 화면의 빌드 성공만으로 Embed 동작을 가정하지 않았다. 개별 Pen의 화면 변화와 콘솔 오류는 전체 53개를 별도로 검사해야 한다.
- 이번 검사는 RSS, 운영 D1과 CodePen 공개 화면을 읽기만 했다. 후보 등록이나 공개는 하지 않았다. 명령줄의 CodePen 개별 페이지 요청은 HTTP 403이었지만, 브라우저 검사는 가능했다. 이 403을 Pen 자체의 실패로 분류하지 않는다.

## 8. Spark 수집 구현 진행 (2026-11-05)

- 공개 RSS의 `h3`에 소개 제목이 붙은 Pen만 추출하고, 제목·소개 문구에 모션 신호가 있는 항목만 후보로 만든다. 스폰서, 외부 기사, 정적 예제와 같은 Pen의 반복 링크는 제외한다. 이 선별은 공개 승인 근거가 아니다.
- CodePen 2.0의 `/editor/{creator}/pen/{uuid}`와 Embed URL을 별도로 정규화한다. 원본 코드·이미지·개별 Pen 페이지는 수집기가 내려받지 않는다.
- fixture와 API 계약 검사를 통과한 뒤 실행한 읽기 전용 preflight에서 최근 10호, 모션 후보 38건을 확인했다. 이는 기존 운영 D1과 대조하거나 실행 화면을 검증한 뒤의 최종 신규 건수가 아니다.
- 별도 `CodePen Spark ingestion` 예약 workflow는 09:53 KST에 실행한다. HMAC API는 Spark 발견 경로와 실행 checkpoint를 WSSS와 분리해 저장하며 관리자 수집 결과에 출처를 표시한다. 실제 운영 후보 등록과 다음 날 0건 사유 확인을 완료 증거로 남긴다.

## 9. Spark 첫 운영 실행 증거 (2026-11-05)

- [`CodePen Spark ingestion #1`](https://github.com/hoseonkwak/animation-Ex/actions/runs/41974910836)은 14:34 KST에 수동 시작해 성공했다. 최근 10호에서 모션 Pen 38건을 선별했고 운영 API 응답은 `accepted=38`, `duplicates=0`, `failed=0`이었다. 운영 관리자 Inbox의 수집 후보 38건 및 최근 실행 표의 `CodePen Spark · 수동 / 신규 38`과 대조했다.
- [`CodePen Spark ingestion #2`](https://github.com/hoseonkwak/animation-Ex/actions/runs/41975235961)는 14:38 KST에 같은 입력으로 재실행해 성공했다. checkpoint에 이미 완료한 10호가 기록되어 `newIssues=0`, `accepted=0`, `duplicates=0`, `failed=0`, `zeroReason=NO_NEW_ISSUES`였다. 관리자 후보 수는 38건으로 유지됐고 최근 실행 표에도 신규 0건으로 기록됐다.
- 첫 예약 실행 결과는 아래 2026-11-06 증거에서 확인했다. 38건은 **수집 후보**이며 공개 예제 수를 늘리지 않았다. 개별 실행 화면과 콘텐츠 품질 게이트는 별도로 확인한다.

## 10. Spark 자동 검수 연결 (2026-11-06)

- [`Spark 수동 실행`](https://github.com/hoseonkwak/animation-Ex/actions/runs/42152353654)에서 최근 10호 중 새 호 1개를 확인해 후보 6건을 추가했다. 운영 Inbox 후보는 38건에서 44건으로 늘었고 공개 예제는 1875건 그대로였다. 수집과 공개가 분리된다는 점을 다시 확인했다.
- [`CI #31`](https://github.com/hoseonkwak/animation-Ex/actions/runs/42156317155)에서 Spark를 기존 Browser Run 자동 검수 대상에 포함한 Worker를 배포했다. CodePen 2.0 예제의 실제 iframe이 `*.codepen.dev`인 것을 브라우저에서 확인했고, 이 주소의 Result를 검사하도록 했다.
- 운영 상태는 `예약 검사 허용`이며 배포 전 마지막 검사는 `no-batch (0/0)`이었다. 다음 UTC 02:17 예약에서 실제 검사 수·통과 수·공개 수와 404 보류 여부를 대조해야 한다. 배포 성공을 자동 공개 성공으로 세지 않는다.

## 11. Spark 첫 예약 수집과 자동 검수 대기 (2026-11-06)

- [`CodePen Spark ingestion #4`](https://github.com/hoseonkwak/animation-Ex/actions/runs/42181145619)은 16:28 KST에 예약 시작해 성공했다. 최근 피드 10호를 확인했으나 새 호가 없어 `newIssues=0`, `motionPens=0`, `accepted=0`, `duplicates=0`, `failed=0`이었다. 운영 관리자 수집 결과의 16:29 KST `정상 완료 · 신규 0건` 및 `피드에 새 호가 없습니다`와 대조했다.
- [`WSSS ingestion #19`](https://github.com/hoseonkwak/animation-Ex/actions/runs/42187870504)은 17:27 KST에 예약 시작해 성공했고 `accepted=0`, `duplicates=0`, `failed=0`이었다. 운영 관리자에도 17:29 KST `정상 완료 · 신규 0건`으로 나타났다. [`전날 WSSS ingestion #17`](https://github.com/hoseonkwak/animation-Ex/actions/runs/41994557470)도 17:27 KST에 예약 시작해 성공, 신규·중복·실패 각 0건이었다. WSSS의 GSAP 목록은 체크포인트에서 이미 처리한 글뿐이다.
- 운영 Inbox에는 이미 수집한 Spark 후보 44건이 대기 중이고 공개 CodePen은 1,875건이다. 자동 공개 스위치는 `예약 검사 허용`이다. Spark를 자동 검수 대상으로 배포한 뒤 첫 11:17 KST 예약 시각은 2026-11-07이므로, 현재 화면의 이전 `no-batch (0/0) · INSUFFICIENT_ELIGIBLE`을 Spark 실행 결과로 해석하지 않는다. 첫 실행에서 실제 검사·통과·보류·게시 수를 별도 확인한다.

## 12. Spark 첫 자동 검수와 다음 예약 수집 (2026-11-07)

- Production 관리자 화면에서 첫 Spark 예약 검수가 `published (4/8)`로 기록됐다. 실제 실행 검사를 받은 8건 중 4건이 통과·자동 공개됐고, 후보 대기는 44건에서 40건, 공개 CodePen은 1,875건에서 1,879건으로 바뀌었다. 새 묶음의 표본은 `Solar System using :scroll-markers & advanced attr() functions`이며 공개 상세의 CodePen 2.0 Result 프레임이 실제로 렌더링되는 것을 확인했다. 2026-11-12 운영 D1 읽기 전용 대조에서 `auto_publication_runs`는 `examined_count=8`, `passed_count=4`, `published_count=4`였고 `auto_publication_items`의 4건은 모두 현재 공개 Entry에 연결됐다. 같은 실행 시각의 `validation_runs`는 pass 4건, `NO_VISUAL_CHANGE_OBSERVED` warning 4건이었다. 따라서 보류 4건은 시각적 변화 증거 부족이며 자동 공개로 세지 않는다.
- [`CodePen Spark ingestion #5`](https://github.com/hoseonkwak/animation-Ex/actions/runs/42348116722)는 15:41 KST 예약 시작·성공, 피드 10호 중 새 호 0건으로 `accepted=0`, `duplicates=0`, `failed=0`이었다. [`WSSS ingestion #20`](https://github.com/hoseonkwak/animation-Ex/actions/runs/42352477169)은 16:43 KST 예약 시작·성공, `accepted=0`, `duplicates=0`, `failed=0`이었다. 수집 후보 수의 4건 감소는 신규 수집 감소가 아니라 자동 공개 전환이다.

## 13. 3,000개 확대를 위한 FreeFrontend 발견 경로 (2026-11-13)

- Production 기준 공개 예제는 1,879개이며 3,000개까지 1,121개가 더 필요하다. 확정 Section 태그가 없는 공개 예제 909개는 별도 재분류 대상이다. 새 태그를 붙여도 공개 총수는 증가하지 않는다.
- CodePen 컬렉션 RSS 세 곳은 HTTP 403을 반환해 수집 대상으로 채택하지 않았다. CSS-Tricks 최신 RSS 15건에는 Pen 링크가 없었다. Forem 공개 API의 GSAP·animation 최신 글 8건씩에도 Pen 링크가 없었고, cssanimation 표본 8건 중 2건에만 링크가 있었다.
- FreeFrontend의 robots는 일반 경로를 허용하고 검색용 참조를 허용한다. 공개 목록 6개를 읽기 전용으로 검사해 원본 Pen 링크를 찾았다. 목록의 제목, 개별 글 URL과 CodePen URL만 사용하며 코드·이미지·긴 설명은 복사하지 않는다.
- `css-gallery`, `css-animated-backgrounds`, `css-card-hover-effects`, `css-hero-sections`, `css-carousels`, `css-animations`의 파서 결과는 각각 18, 27, 32, 8, 26, 33개였다. 목록 간 중복을 합치면 고유 141개이고 Production Source에 없는 URL은 136개였다. 이 수는 수집 전 후보 잠재량이며 실행 가능·공개 가능 수가 아니다.
- 목록의 `data-stash-source`를 원본 Pen으로, `data-stash-url`을 발견 경로로 기록한다. Gallery와 Hero는 제목에 구체적인 동작 신호가 있을 때만 후보로 삼는다. Section 태그는 미확정 제안으로 저장한다.
- 다음 게이트는 운영 후보 등록 → 중복·실행 검사 → 카테고리별 표본 정확도 확인 → 자동 공개 조건 확대다. Browser Run 무료 10분/일 범위를 확인하기 전에는 검사량을 올리지 않는다. 공개 총수가 늘어난 사실은 D1 Entry와 실행 증거로만 보고한다.
- 첫 자동 실행은 [GitHub Actions 실행 43401942944](https://github.com/hoseonkwak/animation-Ex/actions/runs/43401942944)에서 출처 요청 단계에 실패했다. 진단 주석을 추가한 [재실행 43403010026](https://github.com/hoseonkwak/animation-Ex/actions/runs/43403010026)은 `SOURCE_RATE_LIMITED: FreeFrontend HTTP 403`을 기록했다. Production D1에는 이 출처의 수집 실행이 없으며 신규 후보와 공개 예제도 늘지 않았다.
- 403을 우회하지 않기 위해 이 workflow의 예약 및 배포 후 자동 트리거를 제거했다. 출처가 공식적으로 자동 접근을 허용하기 전까지 수동 실행도 하지 않는다. 위의 136개는 여전히 로컬 읽기 전용 발견 잠재량이다. 3,000개 목표를 위해 자동 접근 가능한 다른 출처를 발굴한다.

## 14. The Animated Web 공개 큐레이션 파일럿 (2026-11-13)

- [The Animated Web의 CodePen 목록](https://theanimatedweb.com/collection/codepen/)과 빈 robots 응답을 읽기 전용으로 확인했다. 한 페이지에 서로 다른 CodePen 링크 131개가 있으며 `pen`, `full`, `details` 주소를 같은 canonical Pen 형식으로 정규화한다.
- 카드에서 제목, 개별 `/inspiration/{slug}/` 발견 URL, 원본 Pen URL만 추출한다. 이미지와 영상은 수집하지 않는다. 로컬 preflight는 131개를 후보로 파싱했으며 Production 중복·실행·권리 검사는 아직 완료되지 않았다.
- 출처별 HMAC 후보 등록과 checkpoint를 추가하고 fixture 및 API 중복 계약을 검사한다. 첫 GitHub Actions 실행에서 출처 접근과 운영 등록 수를 확인한다. 403 또는 429가 나면 자동 실행을 중지한다.
- 첫 [GitHub Actions 실행 43404677649](https://github.com/hoseonkwak/animation-Ex/actions/runs/43404677649) 후 Production D1 `ingestion_runs`를 읽기 전용으로 대조했다. `discovered=131`, `accepted=114`, `duplicates=17`, `failed=0`, `status=success`이며 131개 external ID가 checkpoint에 기록됐다. 후보 `review`는 40개에서 154개로 늘었다. 공개 Entry는 **1,879개 그대로**다.
- 제목 기반 태그만으로는 131개 중 118개의 Section을 특정하지 못했다. 이 118개를 임의의 카테고리로 확정하지 않고 실행 화면과 발견 글의 분류 근거를 검토한다. 이 출처 한 곳만으로 3,000개 목표를 달성할 수 없으므로 다른 허용 출처와 기존 909개 미분류 공개 예제의 재분류도 계속한다.

## 15. CodeMyUI 공개 API 파일럿 (2026-11-13)

- [CodeMyUI 공개 WordPress API](https://codemyui.com/wp-json/wp/v2/posts?per_page=1&_fields=id,link,title,content)의 13페이지를 1초 간격으로 읽기 전용 확인했다. 1,208개 글 중 Pen 없는 글 65개, 형식 문제 3개를 제외하고 원본 Pen 1,136개를 정규화했다. API의 글 본문은 임베드 메타데이터를 파싱하는 동안만 사용하며 저장하지 않는다.
- 원본 제작자와 Pen ID는 `data-slug-hash` 및 임베드의 `(@creator)`에서 읽는다. 출처 글 URL과 원본 CodePen URL을 별도로 저장한다. 제목 기반 태그는 미확정 제안이다.
- 1,136개는 운영 중복이나 실행 화면 검증 전 수량이다. 첫 자동 실행의 신규·중복·실패 수와 Production D1 checkpoint를 확인하고, 공개 수는 별도로 대조한다.
- 연속 푸시 중 이전 CI가 뒤늦게 성공해 새 수집 워크플로가 최신 Worker 배포보다 먼저 시작되면 API 카테고리 검증이 실패할 수 있다. `workflow_run.head_sha`가 현재 기본 브랜치 SHA와 같은 경우에만 배포 후 수집하고, 같은 출처의 실행은 직렬화한다.
- Pen 메타데이터 형식 문제는 글 ID를 `failure_detail`에 남기고 최근 partial checkpoint에 보존한다. 다음 실행에서는 이미 알려진 오류를 새 실패로 다시 세지 않지만 원본 글을 계속 검사해 수정되면 자동 복구한다.
- [첫 실행 43407210044](https://github.com/hoseonkwak/animation-Ex/actions/runs/43407210044)은 이전 CI가 최신 Worker 배포보다 먼저 끝나 API의 새 카테고리 검증에서 실패했다. 최신 배포 이후 [재실행 43407560414](https://github.com/hoseonkwak/animation-Ex/actions/runs/43407560414)은 GitHub Actions `success`, Production D1은 `partial`이었다. D1 집계는 `discovered=1,139`, `accepted=967`, `duplicates=169`, `failed=3`이며 실패한 글 ID는 `28818,26373,24673`이다. 파싱한 Pen 1,136개의 external ID가 checkpoint에 기록됐다.
- 운영 전체 검수 대기는 40개에서 1,121개로 늘었다. 이 중 새 출처의 신규 후보는 The Animated Web 114개와 CodeMyUI 967개다. 공개 예제는 **1,879개 그대로**이며, 목표 3,000개까지의 차이는 1,121개다. 현재 대기 후보를 모두 공개할 수 있다고 가정하지 않는다.
- CodeMyUI 신규 후보의 제목 기반 Section 제안은 텍스트 136, 버튼 107, 내비게이션 77, 카드 60, 폼 39, 로딩 37, 배경 28, 슬라이더 27, 모달 22, Hero 10개다. 여러 Section을 동시에 제안한 항목이 있어 합계는 신규 후보 수와 다르다. 475개에는 Section 제안이 없다. 모두 미확정이며 화면 단위 분류가 필요하다.
- 이후 Production의 CodeMyUI 발견 경로에서 Section 제안이 없는 검수 후보 481개를 공개 WordPress 태그와 대조했다. 192개에 추가 신호가 있었고 그중 Hero 28, Gallery 19개였다. 출처에서 원래 제공한 태그도 실제 애니메이션 구성과 다를 수 있어 미확정 제안으로만 저장한다. 예약 수집에 이 태그를 추가하고, 이전 후보는 별도의 일회성 `refresh_tags` 수동 실행으로 보강한다.
- [CodeMyUI 재실행 43410114404](https://github.com/hoseonkwak/animation-Ex/actions/runs/43410114404)는 GitHub Actions와 Production D1 모두 `success`, 신규 0·중복 3·실패 0이었다. checkpoint에는 완료 외부 ID 1,139개와 기존 파싱 오류 글 ID 3개가 남았다. [The Animated Web 재실행 43410114307](https://github.com/hoseonkwak/animation-Ex/actions/runs/43410114307)도 성공했고 신규·중복·실패 0이었다. 공개 수는 여전히 1,879개다.
- [일회성 분류 보강 43412081935](https://github.com/hoseonkwak/animation-Ex/actions/runs/43412081935)는 Production D1에서 `success`, 발견 305·신규 0·중복 305·실패 0으로 끝났다. CodeMyUI 경로가 있는 검수 후보의 Section 제안 없음은 481개에서 292개로 감소했다. 보강 후 제안 분포는 텍스트 162, 버튼 135, 이미지 113, 내비게이션 88, 카드 85, Hero 57, 폼 51, 로딩 46, 슬라이더 35, 모달 31, 배경 28, 갤러리 21개다. 중복 제안이 가능하고 모두 미확정이다. 공개는 **1,879개 그대로**다.

## 16. 새 출처 실행 표본과 공개 경계 (2026-11-13)

- Cloudflare Browser Run의 읽기 전용 검사기로 CodeMyUI 후보 5개를 카테고리별 1개씩 골랐다. 양성 대조군은 Embed·Result 200과 화면 변화를 통과했다.
- [갤러리](https://codepen.io/hexagoncircle/pen/povGMod)는 Embed·Result 200, 두 구간 화면 변화가 관측됐다. [폼](https://codepen.io/cobra_winfrey/pen/OJVJJoj)과 [Hero](https://codepen.io/saranya-mohan/pen/WNGjWWd)는 실행 화면은 열렸지만 자동 대기 중 변화가 없어 `needs-review`였다. [카드](https://codepen.io/Snowing/pen/JZRxOK)와 [로딩](https://codepen.io/Sirop/pen/mDvnL)은 Result `body`가 표시되지 않아 `inconclusive`였다. 타임아웃은 원본 삭제나 코드 오류의 증거로 쓰지 않는다.
- 5개 중 자동 화면 변화 신호는 1개뿐이다. 동작에 클릭·호버·스크롤이 필요한 Pen과 현재 Browser Run 검사기의 미지원 입력을 분리해야 한다. 이 5개 표본만으로 새 출처 전체의 통과율이나 카테고리 정확도를 추정하지 않는다. CodeMyUI와 The Animated Web 후보는 기존 자동 공개 경로에 아직 연결하지 않는다.
- 공개 예제 3,000개 목표까지 1,121개가 더 필요하지만 검수 대기 1,121개를 그대로 공개 가능 수로 취급할 수 없다. 부족한 Hero·갤러리 등을 우선해 상호작용별 검증 표본과 오류율을 쌓고, 무료 Browser Run 한도 안에서 자동 공개 조건을 교정한다.
- 추가 후보로 살펴본 FrontEnd Resource는 공개 robots의 `User-agent: *`에 `Disallow: /`가 있어 자동 수집 대상에서 제외했다.

## 17. 공개 3,000개 달성 (2026-11-17)

- 소유자 요청에 따라 CodeMyUI 967개, The Animated Web 114개, CodePen Spark 40개를 `실행 미확인` 상태로 공개했다. 운영 D1의 `bulk-2026-11-17`에 1,121개를 기록했고 공개 Discovery API에서 전체 3,000개, 운영 DB에서 검수 대기 0개를 확인했다.
- D-071 이후 지정 출처의 신규 수집분은 중복 검사와 출처 확인을 거쳐 공개한다. 예제 문제 신고에서 관리자가 공개를 중지할 수 있다. 후속 재수집은 공개 중지 상태를 보존한다.

## 18. 홈 미분류 예제 보강 (2026-11-17)

- 공개 미분류 후보 1,145개에 원본 제목의 UI 요소를 검사해 211개에 기존 영역 태그를 추가했다. 버튼 40, 텍스트 37, 내비게이션 34, 폼 27, 이미지 24, 배경 19, 갤러리 11, 슬라이더 6, 로딩 6, 카드 4, 대시보드 2, 모달 1개다. 추론 태그의 확정 상태는 0이며 Hero는 실행 화면 확인 절차를 따른다.
- 신규 수집에도 같은 제목 규칙을 적용한다. 제목만으로 적용 영역이 드러나지 않는 예제에는 추가 근거가 필요하다.
- CodeMyUI의 공개 태그로 27개를 추가 분류했다. 폼 15, 슬라이더 7, 내비게이션 3, 버튼과 로딩 각각 1개다. 운영 Discovery API에서 전체 2,998개, 카테고리 합계 2,998개, 미분류 907개를 확인했다.
- CodePen 2.0의 스크린샷은 [공식 경로](https://blog.codepen.io/docs/pens/screenshots/)에 맞춰 이미지 주소에서 `/editor/`를 뺀다. 운영 브라우저에서 홈에 빠졌던 썸네일 7개와 대표 실행 모달을 확인했다. [배포 실행](https://github.com/hoseonkwak/animation-Ex/actions/runs/43992211335)

## 19. 발견 누락 수선과 일간 RSS 확장 · D-084 (2026-12-09)

- 기존 Spark의 최근 예약 실행은 정상 종료했지만 `issues=10`, `newIssues=0`, 신규/중복/실패 0, `NO_NEW_ISSUES`였다. 현재 피드의 실제 Pen 59개 중 제목 필터가 20개를 버렸고, 버린 20개는 기존 공개 카탈로그에 없었다. 호 단위 완료 건너뛰기가 누락 회복을 막았다.
- 제목 필터를 제거하고 완료 호도 Pen별 저장 ID와 다시 대조한다. 회귀 검사는 완료 호에 추가된 Pen·실패한 Pen의 재시도·완료 이력 유지와 UUID를 포함한다. `NO_UNSEEN_PENS`는 피드에서 발견한 Pen이 모두 처리된 경우만 표시한다.
- 일간 발견 출처로 CodePen Blog 전체 본문 RSS와 CSS-Tricks RSS/실제 기사 메타데이터를 추가했다. 사전 확인에서 Blog 100글에 Pen 링크 64건, CSS-Tricks 8기사에 20건을 찾았다. 이는 운영 신규·공개 수가 아니며 출처 간 중복과 기존 원본 중복은 등록 API가 판정한다.
- Codrops는 RSS까지 허용됐지만 첫 기사에서 403/429 계열 차단을 반환해 즉시 멈췄다. 예약 matrix에서 제외하고 수집기 live/preflight를 요청 전에 차단했다. 다른 실행 위치·주소로 우회하지 않는다.
- 새 경로는 매일 10:11 KST, Spark는 매일 09:53 KST에 예약한다. GitHub 예약 지연이 가능하므로 실제 시작 시각·결과를 함께 기록한다. WSSS는 일요일 10:37 KST, CodeMyUI·The Animated Web은 기존 주간 보관 점검을 유지한다. 배포할 때마다 정적 목록을 재순회하는 트리거는 제거했다.
- 관리자 화면은 출처별 결과, 발견 링크·고유 Pen·기처리·신규 대상과 0건 사유를 표시한다. 실행 결과 JSON은 GitHub Actions Summary와 14일 보관 artifact에도 남긴다. 새 실행은 배포 후 실제 등록·공개 API 대조로 별도 입증한다.

### D-084 첫 운영 실행 결과

- [Spark 실행](https://github.com/hoseonkwak/animation-Ex/actions/runs/48247382028): 15:53 KST 시작, 호 10개가 모두 완료 이력이 있어도 59개 Pen을 재대조해 기존 39개·신규 대상 20개를 식별했다. API 신규 20·중복 0·실패 0, 실제 공개 수는 3,009→3,029개였다.
- [Editorial RSS 실행](https://github.com/hoseonkwak/animation-Ex/actions/runs/48248345968): 16:00 KST 시작, Blog는 100글/64링크/62고유 Pen에서 신규 62·중복 2·실패 0, CSS-Tricks는 8기사/20고유 Pen에서 신규 20·중복 0·실패 0이었다. 전체 신규는 102개이며 최종 공개 수는 **3,111개**다.
- [신규 공개 대조](evidence/DISCOVERY_PUBLICATION_2026-12-09.json)에서 새 102개의 상세·canonical과 공개 목록 존재를 확인했다. 모두 실행 미확인 상태이며 새 원본 실행 검증·자체 실행 성공으로 세지 않는다. [수선 종합 증거](evidence/DISCOVERY_REPAIR_2026-12-09.json)에 CI/브라우저 검사와 개별 실행 링크를 기록했다.
- 두 실행은 수동 운영 검증이다. 새 RSS의 첫 예약 실행은 **2026-12-10 10:11 KST 이후** 결과를 별도로 확인한다. 매일 19:30 KST 보고 예약을 새 출처·주간 보관 출처 구분에 맞춰 갱신했다.

### 2026-12-10 일간 점검과 수동 보완

- 20:08 KST 확인에서 Spark·Editorial의 당일 예약 시작 기록은 없었다. active/master 상태까지 확인했으며 새 RSS 첫 **예약** 성공 증거는 미완료로 유지한다.
- 19:46 KST에 기존 workflow를 각각 한 번 수동 보완했다. Spark는 10호/59항목 전부 기처리로 신규0, Blog는 100글/64링크/62고유 Pen 전부 기처리로 신규0, CSS-Tricks는 7글/12고유 Pen에서 accepted12·중복0·실패0이었다. 이는 예약 성공이 아니다.
- 새12개는 D-085의 analyzing/draft로 저장됐고 자동 전환에서 원문 리소스404 5개·구형 코드 확보 미지원7개로 보류됐다. 준비/신규 공개0, 전체 공개3,110개 유지다. 발견 글의 실제 링크12개는 재대조해 일치했으며 Pen 삭제로 단정하지 않았다.
- 게시 복구 workflow도 현재 배포본에서 수동 확인해 대상0·공개0으로 정상 종료했다. 기존12/9 유입102개는 자체실행53·CodePen48·비공개1이며, 미분류74개 감사의52개 전환과 전체 유입을 구분한다.
- [일간 보고서](evidence/DAILY_INGESTION_2026-12-10.md)에 실행 시각·0건 사유·후속 검수·실제 공개·artifact·D1 관측과 판정 한계를 기록했다.

### D-084 첫 예약 성공 증거 · 2026-12-11 확인

- [Editorial RSS의 첫 예약 실행](https://github.com/hoseonkwak/animation-Ex/actions/runs/48578996929)은 실제 **2026-12-11 00:20:14 KST**에 시작해 성공했다. 이 실행은 12/10 저녁 보고 이후 늦게 도착했으며 당일 오전에 예정된 12/11 10:11 회차와 구분한다. 시작 지연이 해결됐다는 증거는 아니다.
- CodePen Blog는 100글·64링크·62고유 Pen 전부 기처리여서 accepted/duplicates/failed=0/0/0, `ALL_DUPLICATES`였다. CSS-Tricks는 1글·3링크·3고유 Pen에서 기처리0/대상3, **3/0/0**이었다. 운영 D1에 schedule/success와 체크포인트 Blog64·CSS-Tricks35를 대조했다.
- D-085에 따라 신규 3개는 analyzing/draft다. [후속 자동 실행](https://github.com/hoseonkwak/animation-Ex/actions/runs/48765952384)에서 새 확보 정책으로 재검사해 코드 확보3·외부 리소스 포장 보류3·ready0·공개0을 확인했다. 수집 accepted3을 실제 공개3으로 표시하지 않는다. [12/11 일간 증거](evidence/DAILY_INGESTION_2026-12-11.md)에서 후속 실행·포장·공개 결과를 구분한다.

### 지연 회차와 운영 대조 · 2026-12-15

- 이전 보고 후 늦게 도착한 [12/12 01:20 KST RSS 예약](https://github.com/hoseonkwak/animation-Ex/actions/runs/48823773686)에서 CSS-Tricks 신규1을 추가 확인했다. [후속 전환](https://github.com/hoseonkwak/animation-Ex/actions/runs/48824103941)은 코드 확보1·외부 의존성 포장 보류1·ready0·공개0이다. 이후 유입 비공개는 기존15+추가1=16이며 이 항목을 12/15 신규로 중복 집계하지 않는다.
- 12/15 오전 점검의 지난48시간 Spark·Blog·CSS-Tricks 예약은 모두 0/0/0이다. Spark는 10호/59 호-Pen 항목 기처리, Blog는 100글/62고유 Pen/64링크 기처리, CSS-Tricks는 이전 본문 대상0/최신 본문1글에 Pen 없음이다. 오늘 09:53/10:11 예정 전 관측과 과거 늦은 시작을 구분했다.
- D-090의 검수 복귀48을 제외한 실제 공개3,062, 원본 비교13개의 runtime64파일 SHA/bytes/CSP 일치를 읽기 대조했다. 새 원본 화면 비교나 신규 공개를 수행한 것은 아니다. [일간 증거](evidence/DAILY_INGESTION_2026-12-15.md)에 로그·안전한 artifact·D1 대조와 보류 사유를 기록했다.

- 같은 날 저녁은 다른 결과다. 오전 예정 이후에도 새 예약 회차가 없어 중복 실행을 확인한 뒤 Spark/RSS/주간 CodeMyUI를 한 번씩 수동 보완했다. Spark3·Blog1·CSS-Tricks0·CodeMyUI0이었고, 후보4 중 코드 확보3·원본 비교 통과1·실제 신규 공개1·보류3을 확인했다. 공개는 **3,063개**로 늘었으며 새 예제 `Grackles at Dawn`은 자체 runtime과 그래픽·아트/Canvas/CSS 분류를 제공한다. [저녁 운영 증거](evidence/DAILY_INGESTION_2026-12-15_EVENING.md)에서 수동 수집과 실제 자동 검증·배포·공개를 구분한다.

### 지연 회차와 중첩 문서 보류 · 2026-12-16

- 이전 저녁 보고 후 실제 04:54 Spark·05:16 RSS 예약이 성공했다. CSS-Tricks는 frame-sizing 기사1글의 고유 Pen7개를 신규 후보로 저장했다. 나머지 Spark/Blog는 기처리로 신규0이다. 새 후보7은 코드 확보7·중첩 문서 포장 보류7·원본 비교/ready/공개0이며, generic 임시 제목과 함께 비공개 draft를 유지한다.
- 오늘 09:53/10:11 예정 이후 미시작을 확인해 19:34 KST에 Spark/RSS를 한 번씩 수동 보완했다. 세 출처 모두 정상 실행·신규0이며 checkpoint를 초기화하지 않았다. 새벽 지연 실행과 오늘 수동 보완을 정시 예약 복구로 해석하지 않는다.
- 공개3,063·이후 유입27 중 공개1/draft26, 기존 D-090 보류48을 별도 대조했다. 자동 카탈로그14개·runtime69파일은 D1/API와 SHA/bytes/CSP가 일치했다. [일간 증거](evidence/DAILY_INGESTION_2026-12-16.md)에 지난48시간 예약·수동 보완·후속 변환·실제 공개를 분리했다.

### 실제 수집 실패의 성공 표시 수정 · 2026-12-17

- 지난 보고 후 도착한 12/16 21:19 RSS의 Blog는 정상0건이지만 CSS-Tricks는 예상 밖 content-type으로 중단됐다. 기본 shell의 파이프 종료값 때문에 job이 success, artifact는0바이트였다. 수집기 실패 전파와 Summary 필수 결과 검사를 추가하고 실제 workflow 스크립트의 회귀 검사를 통과했다. 수치가 없는 실패를 정상0건으로 보정하지 않는다.
- 오늘 예약은 Spark 15:45·RSS 16:10 KST에 지연 실행됐다. Spark/Blog는 기처리로 정상0건, CSS-Tricks는 본문1글·2고유 Pen에서 신규1·중복1·실패0이다. 신규1은 원문 Raw 접근 조건으로 보류돼 실제 공개0, 공개3,063을 유지한다. 다음 정상 예약이 이미 완료돼 과거 실패 회차를 추가 재실행하지 않았다. [일간 증거](evidence/DAILY_INGESTION_2026-12-17.md)에 실패/지연/검수/공개를 분리했다.

### D-091 · 2026-12-22 과거 자료 발굴

[결정 기록](DECISIONS.md)의 D-091에 따라 Editorial RSS ingestion에 DEV와 CSS-Tricks 과거 RSS 탐색을 연결했다. DEV의 목록과 글은 공개 API에서만 읽는다. 글의 URL과 숫자 ID가 일치해야 하고 빈 본문 수는 따로 보고한다. 태그별 다음 페이지는 Editorial/devto 체크포인트의 devScan에 보관한다. CSS-Tricks는 최신 글을 먼저 처리하고 검사 대상이 없으면 Editorial/csstricks 체크포인트의 archivePage를 사용한다. 글 하나의 기명 링크와 익명 임베드가 같은 Pen을 가리키면 기명 링크를 남긴다.

- 수집·계약 테스트를 먼저 통과시킨다. DEV 읽기 전용 확인은 apps/lab에서 Node 24로 `node --experimental-transform-types ingestion/forem-cli.ts --preflight-live cssanimation 1`을 사용한다.
- 운영 배포 확인 후 기존 Editorial RSS ingestion을 실행한다. 수동 실행은 source로 all, devto, csstricks, codepenblog 중 하나를 지정할 수 있다. Summary에 태그·페이지·빈 본문 수 또는 과거 RSS 페이지가 있으면 최신 글 수와 구분한다.
- 진단할 때 발견한 Pen과 새로 저장한 초안, 비교 통과, 실제 공개 수를 분리한다. 과거 목록이 403인 Spark는 기존 승인된 피드 외에 별도 탐색하지 않는다.

[운영 검증 결과](evidence/DISCOVERY_EXPANSION_2026-12-22.md)에서 수동 수집으로 새 초안 30개를 저장하고, 동작 검사 보완 후 자동 게시 1개를 확인했다. 기존 27개와 신규 보류 29개는 따로 집계한다.

### 2026-12-22 첫 확장 피드 예약

[예약·수동 수집 및 공개 증거](evidence/DAILY_INGESTION_2026-12-22.md)에 출처별 수치를 기록했다. CSS In Real Life 8건, Smashing Magazine 6건, DEV 8건이 초안으로 저장됐다. Bram.us와 CodePen Blog는 기처리였다. CSS-Tricks의 HTML 응답은 실패로 유지한다. RSS 한 곳이 실패해도 같은 저장소의 예약·수동 실행에서는 서명 API에 이미 저장된 후보의 변환을 시도한다. 실패한 실행의 파일은 읽지 않는다.

### 일간 후보 처리량 조정

CSS In Real Life는 실행당 최대 20개, Smashing Magazine과 Bram.us는 각각 10개를 선정한다. 예약 변환은 실행당 최대 30개를 처리한다. 읽는 기사 수, 원본 비교와 공개 조건은 유지한다. 한도 밖 후보와 저장에 실패한 후보는 다음 실행에 남긴다.
