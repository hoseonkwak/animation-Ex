# Phase 1 API 계약

문서 상태: Draft v0.1
기준 경로: `/api/v1`
목적: Vue 화면, 관리자 검수, GitHub Actions 수집기가 같은 요청과 응답 규칙을 사용하게 한다.

수집 서명 API의 `sourceKey`는 `wsss`, `spark`, `freefrontend`, `animatedweb`, `codemyui`, `editorial`을 허용한다. FreeFrontend 후보는 지정한 여섯 공개 목록의 CodePen URL과 `freefrontend.com` 개별 글 URL만 받아들인다. The Animated Web 후보는 CodePen 원본과 `theanimatedweb.com/inspiration/{slug}/` 발견 URL만 받아들인다. CodeMyUI 후보는 개별 `codemyui.com/{slug}/` 글 URL과 원본 CodePen URL을 받는다. 출처별 checkpoint와 실행 기록은 분리한다.

## 1. 공통 규칙

- 요청과 응답은 UTF-8 JSON을 사용한다.
- 시간은 UTC ISO 8601 문자열로 주고받는다.
- ID는 서버가 생성하는 ULID 문자열을 사용한다.
- 공개 API는 `published` 상태만 반환한다.
- 알 수 없는 필드, 필터와 정렬 값은 조용히 무시하지 않고 `400`으로 응답한다.
- 응답 필드 이름은 `camelCase`, 데이터베이스 열 이름은 `snake_case`를 사용한다.

성공 응답:

```json
{
  "data": {},
  "meta": {
    "requestId": "01K..."
  }
}
```

오류 응답:

```json
{
  "error": {
    "code": "INVALID_FILTER",
    "message": "지원하지 않는 필터입니다.",
    "fields": { "axis": "unknown" },
    "requestId": "01K..."
  }
}
```

## 2. 공개 API

### `GET /examples`

공개 예제 목록을 조회한다. 검색어는 대소문자를 정규화한 부분 문자열이며 `%`와 `_`는 와일드카드가 아닌 문자 그대로 검색한다. 2~80자 허용 범위를 유지하고, 한국어의 UTF-8 바이트 길이 때문에 D1 LIKE 패턴 제한을 넘지 않도록 문자열 위치 검색을 사용한다.

| 매개변수        | 형식                                 | 기본값   |
| --------------- | ------------------------------------ | -------- |
| `q`             | 2~80자 문자열                        | 없음     |
| `technology`    | 쉼표로 구분한 tag key                | 없음     |
| `trigger`       | 쉼표로 구분한 tag key                | 없음     |
| `motion`        | 쉼표로 구분한 tag key                | 없음     |
| `section`       | 쉼표로 구분한 tag key                | 없음     |
| `category`      | 대표 카테고리 키 또는 `unclassified` | 없음     |
| `technique`     | 쉼표로 구분한 tag key                | 없음     |
| `difficulty`    | `beginner,intermediate,advanced`     | 없음     |
| `origin`        | `original-pen,lab-created`           | 없음     |
| `featured`      | `true,false`                         | 없음     |
| `practiceReady` | `true`                               | 없음     |
| `sort`          | `latest,featured,difficulty`         | `latest` |
| `limit`         | 1~24                                 | 24       |
| `cursor`        | 이전 응답의 opaque cursor            | 없음     |

같은 축의 값은 OR, 서로 다른 축은 AND로 결합한다. 예를 들어 `technology=gsap,css&trigger=scroll`은 GSAP 또는 CSS이면서 Scroll인 예제를 찾는다.

`practiceReady=true`는 공개된 Entry 가운데 상태가 `ready`인 자체 제작 Practice Kit이 연결된 항목만 반환한다. `/practice` 홈은 이 필터와 cursor를 사용해 Kit을 탐색한다. 다른 값은 `INVALID_FILTER`로 거절한다.

`GET /discovery`의 `categories`는 홈 카테고리 배열이며 `count`의 합이 `totalCount`다. `category` 필터는 이 배열과 같은 기준으로 예제마다 대표 카테고리 하나를 지정한다. `section`은 해당 영역 태그가 포함된 모든 예제를 검색한다.

목록 항목에는 카드에 필요한 값만 포함한다.

```json
{
  "data": {
    "items": [
      {
        "id": "01K...",
        "slug": "scroll-image-reveal",
        "title": "스크롤 이미지 리빌",
        "summary": "스크롤에 따라 이미지가 펼쳐지는 예제",
        "origin": "original-pen",
        "difficulty": "intermediate",
        "featured": false,
        "preview": {
          "kind": "codepen",
          "penId": "abc123",
          "embedUrl": "https://codepen.io/example/embed/abc123"
        },
        "tags": {
          "technology": ["gsap"],
          "trigger": ["scroll"],
          "motion": ["reveal"]
        },
        "publishedAt": "2026-09-15T00:00:00.000Z"
      }
    ],
    "nextCursor": null
  },
  "meta": { "requestId": "01K..." }
}
```

Cursor에는 정렬 기준 값과 ID만 넣고 버전을 포함한다. 서버는 잘못된 cursor를 `INVALID_CURSOR`로 거절한다.

### `GET /examples/:slug`

상세 화면에 필요한 설명, 전체 태그, 출처 표시와 실행 정보를 반환한다.

`preview.kind`는 다음 중 하나다.

- `codepen`: 원본 Pen 임베드. `runtimeVerified=false`이면 현재 실행은 미확인이다.
- `internal`: 서비스 내부 CodePackage의 격리 Preview

Phase 1 공개 데이터에는 `codepen`만 사용한다. 카드와 상세 응답의 `runtimeVerified`는 boolean이며, 실행 검사를 거치지 않은 일회성 공개분은 `false`다. 공개 CodePackage 원문은 Phase 2 API에서 별도로 설계한다.

상세 응답은 `no-store`로 제공해 관리자가 공개 중지한 뒤 같은 브라우저에서 다시 열어도 캐시된 상세가 나타나지 않게 한다. 공개 중지된 slug는 `410 CONTENT_UNPUBLISHED`를 반환한다. 목록과 허브의 기존 캐시는 만료 시 갱신된다.

### `GET /discovery`

Home과 Sections에 필요한 전체 공개 예제 수(`totalCount`), 공개 Section, Pattern과 추천 Collection을 한 번에 반환한다. Section은 공개 예제 수가 1개 이상인 경우만 포함한다. Hero 집계와 공개 필터에는 확정된 Hero Entry Tag만 사용한다. Collection의 대표 예제와 Pattern 집계에도 `published` Entry만 사용한다. 응답은 1분간 캐시한다.

### `GET /sitemap.xml`

Home, Explore, Sections, About, 공개 Section과 실행이 확인된 공개 Entry URL만 XML sitemap으로 반환한다. 실행 미확인 Entry는 목록에서 열 수 있지만 검색 색인 대상으로 내보내지 않는다. draft, unpublished, Saved, 제보와 관리자 경로는 포함하지 않는다.

### `GET /robots.txt`

공개 경로는 허용하고 `/admin/`은 차단하며 sitemap 위치를 알린다.

### `POST /submissions`

로그인 없이 애니메이션 URL을 제보한다.

```json
{
  "url": "https://codepen.io/example/pen/abc123",
  "note": "Hero 영역의 텍스트 효과",
  "turnstileToken": "..."
}
```

규칙:

- URL은 `http` 또는 `https`만 허용한다.
- `note`는 선택이며 300자 이하로 제한한다.
- 요청 본문은 8KB 이하로 제한한다.
- Turnstile 토큰을 서버에서 검증한다.
- canonical URL이 같은 기존 Submission이 있으면 새 행을 만들지 않는다. 기존 Source가 있으면 최초 제보를 `linked` 상태로 저장해 관리자 접수함에서도 확인할 수 있게 한다. 새 주소는 `received` 상태로 저장한다.
- 중복이어도 원본 존재 여부를 노출하지 않고 동일한 `202 Accepted`를 반환한다.

### `POST /examples/:slug/reports`

로그인 없이 공개 예제의 문제를 신고한다. `reasonCode`는 `not-working`, `source-unavailable`, `inappropriate`, `removal-request`, `other` 중 하나다. `note`는 500자 이하이며 삭제 요청에는 10자 이상 필요하다. `turnstileToken`은 필수이며 서버에서 검증한다. 본문은 4KB 이하다. 같은 예제·사유·날짜의 미처리 신고는 하나로 모으고 접수 횟수를 누적한다. 처리한 뒤 같은 문제가 다시 신고되면 새 접수 건을 만든다. 정상 접수는 `202`를 반환하고, 신고만으로 공개 상태를 변경하지 않는다.

## 3. 관리자 API

모든 `/admin/*` API는 Worker가 발급한 GitHub owner 세션을 확인한다. 세션의 숫자 GitHub 사용자 ID가 `ADMIN_GITHUB_USER_ID`와 일치해야 하며, 쿠키가 포함된 같은 origin JSON 쓰기 요청만 허용한다. 세션 쿠키는 HttpOnly이므로 클라이언트 JavaScript에서 읽지 않는다.

### 관리자 인증 API

- `GET /auth/github/start`: OAuth `state` 쿠키를 만들고 최소 권한 GitHub 승인 화면으로 이동한다.
- `GET /auth/github/callback`: `state`, 일회용 code와 숫자 owner ID를 확인하고 8시간 관리자 세션을 발급한다.
- `GET /auth/session`: 현재 관리자 인증 여부와 provider만 반환한다.
- `POST /auth/logout`: same-origin 요청에서 관리자 세션 쿠키를 제거한다.

GitHub access token은 사용자 ID 확인 요청에만 사용하고 DB나 로그에 저장하지 않는다. localhost에서는 `LOCAL_ADMIN_SIMULATION=true`일 때만 로컬 신원 헤더를 허용한다.

### `GET /admin/submissions?status=all|received|linked|rejected&page=0`

소유자 세션에서 URL 제보를 최신순으로 조회한다. 기본 상태는 `all`, 페이지는 0부터 시작하고 페이지 크기는 50이다. 상태별 건수 `counts`, 필터 결과 `total`, `page`, `pageSize`, `items`를 반환한다. 각 항목은 주소·설명·접수 시각·상태와 연결된 공개 예제의 slug를 포함한다. 잘못된 상태·페이지 또는 지원하지 않는 조회 인자는 `400 INVALID_FILTER`를 반환한다. 조회만으로 공개 상태를 변경하지 않는다.

### `GET /admin/example-reports?status=open|closed`

소유자 세션에서 미처리 또는 처리한 신고 최근 100건과 각 상태의 총수를 조회한다. 예제 제목, 신고 사유·내용·횟수, 현재 공개 상태와 실행 URL을 포함한다.

### `POST /admin/example-reports/:id/resolve`

소유자 세션의 같은 출처 요청에서 `{ "action": "dismiss|unpublish", "note": "확인 근거" }`를 받는다. 처리 근거는 3~500자다. `unpublish`는 신고 처리, Entry 공개 중지와 감사 이력을 한 D1 batch에서 기록한다. 이미 비공개된 예제는 신고만 처리한다. 두 번 처리한 신고는 `409`를 반환한다.

### `GET /admin/candidates`

상태, 출처 타입, 실패 코드와 생성일로 후보를 조회한다. 기본 페이지 크기는 50, 최대 100이다.

### `GET /admin/candidates/triage`

owner 전용 읽기 API다. 모든 `review` 후보를 결정적 규칙으로 사전 분류하고 상태별·분류별 건수와 Hero 신호를 반환한다. `invalid-url`, `duplicate`, `known-failure`, `missing-info`, `preview-needed`, `ready` 중 하나를 부여한다. 외부 URL에 실시간 요청하지 않으며 후보 상태를 변경하지 않는다.

### `GET /admin/candidates/:id`

Source, 발견 경로, 추출 메타데이터, 중복 후보, 마지막 검증과 검수 이력을 반환한다.

### `PATCH /admin/candidates/:id`

제목, 작성자, 라이선스, 우선순위와 태그 후보를 수정한다. 낙관적 잠금을 위해 현재 `version`을 반드시 보낸다. 버전이 다르면 `409 VERSION_CONFLICT`를 반환한다.

### `POST /admin/candidates/:id/preview-checks`

관리자가 실제 CodePen embed를 확인한 결과를 저장한다. `result`, `penKey`, `viewport`, 선택적인 실패 코드를 받는다. 서버는 현재 후보의 `penKey`와 일치할 때만 유효한 검사로 기록한다.

### `POST /admin/candidates/:id/approve`

다음을 하나의 원자적 작업으로 수행한다.

1. Candidate가 `review` 상태이며 최신 버전인지 확인
2. 현재 Pen 식별값과 일치하는 최근 Preview 통과 기록 및 필수 출처 정보 확인
3. slug 중복 확인
4. AnimationEntry 생성
5. 확정 TagAssignment 생성
6. ReviewDecision 생성
7. Candidate를 `approved`로 변경

중간 단계가 실패하면 전체 변경을 취소한다. 같은 idempotency key로 재호출해도 Entry가 하나만 생겨야 한다.

### `POST /admin/candidates/:id/reject`

`reasonCode`와 `note`를 필수로 저장한다. 거절된 Candidate와 Source 이력은 삭제하지 않는다.

### `POST /admin/candidates/:id/merge`

병합 대상 Candidate ID와 근거를 저장한다. canonical Source는 하나만 유지하고 발견 경로는 모두 보존한다.

### `PATCH /admin/examples/:id`

제목, 요약, 난이도, featured와 확정 태그를 변경한다. slug 변경은 별도 명시하지 않으면 허용하지 않는다.

### `POST /admin/examples/:id/unpublish`

공개 중지 이유를 기록하고 상태를 `unpublished`로 바꾼다. 기존 URL은 `404` 대신 공개 중지 안내가 가능한 `410 Gone`을 반환한다.

### `GET /admin/examples`, `POST /admin/examples/:id/preview-checks`

Owner는 `filter=unchecked|failed|all|hero`로 상태를 골라 최근 공개 예제 최대 100개와 마지막 공개 Preview 점검 결과를 조회한다. `hero`는 후보 또는 공개 Entry에 Hero 신호가 있는 재분류 대상을 보여주며 확정 여부, 제안 여부, 출처 카테고리, 마지막 분류 결정을 함께 반환한다. 기본 API 필터는 `all`이고 관리자 점검 화면은 `unchecked`로 시작한다. 응답의 `counts`는 목록 100건이 아닌 전체 공개 CodePen의 `total`, `unchecked`, `passed`, `failed` 수다. 실제 실행 화면을 본 뒤 `result`, `viewport`, 실패 사유 코드를 기록한다. 점검 기록만 추가한 경우 `total`은 그대로이며 `unchecked` 또는 `passed`·`failed`가 바뀐다. 실패 기록은 관리자 화면의 오류 목록에 표시된다. 공개 중지한 자동 게시 항목은 묶음 항목에도 `rolled-back`으로 반영된다.

### `POST /admin/examples/:id/hero-review`

Owner 전용 Hero 재분류 결정이다. 본문 `decision`은 `confirm|exclude`이며 `note`와 함께 저장한다. `confirm`은 현재 Pen의 마지막 Entry Preview 검사가 `pass`이고 fingerprint가 일치해야 한다. 확정 Hero Entry Tag를 저장하고 감사 결정(`hero-confirmed`)을 남긴다. `exclude`는 Entry Hero Tag를 제거하고 감사 결정(`hero-excluded`)을 남긴다. 제안 태그는 출처 근거로 보존한다.

### `GET /admin/ingestion-runs`

Owner 전용으로 최근 수집 실행 최대 50건을 최신순으로 반환한다. 각 항목은 출처 이름, 예약·수동 실행 구분, 상태, 발견·신규·중복·실패 수, 실패 코드, 시작·종료 시각과 마지막 checkpoint를 포함한다. 신규 후보가 없는 정상 실행도 `success`와 0건 수치로 반환한다. GitHub Actions가 D1에 실행 기록을 만들기 전에 실패한 경우는 이 목록에 없을 수 있으므로 관리자 화면은 GitHub 실행 기록 링크도 제공한다.

### `GET`, `POST /admin/auto-publication`

Owner 전용 상태 응답의 `queuedCandidateIds`는 현재 자동 공개 묶음에서 예약 처리 중인 후보 ID다. 관리자 추천 검수에서는 이 후보들을 제외하고, 전체 목록에서 선택해도 수동 승인 대신 예약 검사 대기를 안내한다.

owner 세션으로 중지 여부, 최근 검사 실행과 표본 묶음을 조회한다. POST 본문 `{"paused": true|false}`는 D1 중지 스위치를 변경한다. 쓰기는 동일 출처 Origin 검사를 받는다. D-043의 GSAP 자동 공개에서는 표본 승인이 필수가 아니며, 공개 후 선택적으로 확인한다.

### `POST /admin/auto-publication/batches/:id/rollback`

예약 검사를 즉시 중지하고 이 묶음에서 자동 공개한 Entry를 표본 포함 일괄 공개 중지한다. 이미 수동 공개한 표본은 유지한다. 이미 취소된 묶음에 다시 요청해도 결과는 같다.

## 4. 수집 API

### `POST /ingestion/batches`

GitHub Actions 수집기가 후보를 최대 50개씩 전달한다.

필수 헤더:

- `X-Ingestion-Key-Id`
- `X-Ingestion-Timestamp`
- `X-Ingestion-Request-Id`
- `X-Ingestion-Signature`

서명 대상은 `method`, `path`, `timestamp`, `request ID`, `SHA-256(body)`를 줄바꿈으로 연결한 문자열이다. Worker는 Web Crypto HMAC-SHA256으로 검증한다. 허용 시간 차이는 5분이며 request ID를 저장해 재전송 공격을 막는다. 본문은 최대 256 KiB, 한 batch는 0~50개다. 새 Pen이 없는 실행에서 빈 batch는 checkpoint 기록을 위한 실행 ID를 만든다.

요청 본문에는 `runId`, `trigger`, `checkpointBefore`, `items`와 선택적인 `sourceKey`를 전달한다. `sourceKey` 기본값은 `wsss`이고 다른 출처는 키를 명시한다. `items`는 정규화한 CodePen 원본, 출처별 발견 URL과 추천 태그만 포함한다. Spark의 `discoveredVia.url`은 `https://codepen.io/spark/{호 번호}`이며 `externalId`는 호·제작자·Pen ID를 포함한다. The Animated Web의 `externalId`는 발견 글 slug·제작자·Pen ID를 포함한다. CodePen 2.0의 UUID Pen은 `/editor/{creator}/pen/{uuid}`를 canonical URL로 보존한다.

각 항목은 독립 결과를 받는다.

```json
{
  "data": {
    "accepted": 32,
    "duplicates": 15,
    "failed": 3,
    "items": [
      {
        "externalId": "wsss:1234",
        "result": "accepted",
        "candidateId": "01K..."
      }
    ]
  }
}
```

일부 항목이 실패해도 성공 항목을 다시 보낼 필요가 없게 결과를 분리한다. `externalId`와 canonical URL은 멱등 키로 사용한다.

D-071 이후 지정 출처의 신규 `accepted` 항목은 내부 Candidate 및 발견 이력, 공개 Entry, 활성 CodePenRef를 한 작업으로 저장한다. 새 Entry는 `runtimeVerified=false`로 반환한다. 중복은 기존 상태를 보존하며 공개 중지된 원본의 재수집도 중복으로 처리한다.

### `POST /ingestion/checkpoint`

동일한 HMAC 인증으로 `{"category":"Animation/GSAP"}`를 전달하면 WSSS의 최근 `success` 또는 `partial` 수집 실행에 저장된 `checkpointAfter`를 반환한다. Spark는 `{"sourceKey":"spark","category":"CodePen/Spark"}`, The Animated Web은 `{"sourceKey":"animatedweb","category":"TheAnimatedWeb/CodePen"}`, CodeMyUI는 `{"sourceKey":"codemyui","category":"CodeMyUI/All"}`을 사용한다. 기록이 없으면 `null`이다. 예약 실행은 목록을 읽은 뒤 이 값을 받아 이미 저장한 원본을 건너뛴다.

### `POST /ingestion/usage`

Cloudflare GraphQL Analytics에서 조회한 UTC 날짜별 사용량을 저장한다. ingestion HMAC 인증을 그대로 사용한다.

```json
{
  "date": "2026-09-22",
  "workerRequests": 70000,
  "d1RowsRead": 3500000,
  "d1RowsWritten": 70000
}
```

같은 날짜를 다시 제출하면 누적하지 않고 해당 날짜의 절대값 세 개를 교체한다. 응답은 저장된 수치와 `normal`, `warning`, `paused` 판정을 반환한다.

### `POST /ingestion/runs/:id/complete`

checkpoint와 실행 집계를 기록한다. 일부 실패가 있으면 실행 상태는 `partial`, 전체 실패는 `failed`로 저장한다.

CodeMyUI는 게시물에서 원본 Pen 메타데이터를 파싱하지 못한 경우 완료 요청에 `sourceInvalidPostIds`(최대 50개)를 함께 보낸다. Worker는 이 ID들을 `failed_count`, `discovered_count`, `failure_code=SOURCE_ITEM_PARSE_FAILED`, `failure_detail`에 남기며 성공으로 숨기지 않는다. Pen이 애초에 없는 글은 실패가 아닌 제외 대상으로 수집기 로그에 따로 기록한다.

CodeMyUI checkpoint 응답은 최근 partial 실행의 파싱 실패 글 ID를 `knownInvalidPostIds`로 포함한다. 수집기는 같은 글을 계속 재검사하되 이미 알려진 형식 문제를 반복해서 신규 실패로 세지 않고, Pen이 정상 파싱되면 해당 ID를 checkpoint에서 제거한다.

CodeMyUI의 공개 WordPress Section 태그는 `confirmed=0`인 후보 제안으로만 저장한다. 수동 `refresh_tags` 재수집에서 동일한 외부 ID가 중복으로 판정되더라도 상태가 `review`인 기존 후보에 누락된 미확정 태그만 추가할 수 있다. 기존 태그의 확정 여부, 후보 상태와 공개 Entry는 변경하지 않는다.

CodePen 중복 판정에서 제작자 이름의 대소문자 차이는 같은 계정으로 처리하되 Pen ID의 대소문자는 보존한다.

## 5. 상태 코드

| HTTP | 사용 상황                              |
| ---: | -------------------------------------- |
|  200 | 조회 및 동기 변경 성공                 |
|  201 | 관리자에 의한 새 리소스 생성           |
|  202 | 익명 제보 접수                         |
|  400 | 요청 형식, 필터 또는 cursor 오류       |
|  401 | 인증 정보 없음 또는 수집 서명 오류     |
|  403 | 인증됐지만 관리자 허용 목록 불일치     |
|  404 | 공개되지 않았거나 존재하지 않는 리소스 |
|  409 | 버전, slug, idempotency 충돌           |
|  410 | 공개 중지된 기존 공개 URL              |
|  413 | 본문 또는 batch 크기 초과              |
|  429 | 속도 또는 무료 사용량 보호 제한        |
|  500 | 예상하지 못한 서버 오류                |
|  503 | 무료 한도 보호로 쓰기 기능 일시 중지   |

## 6. 캐시와 개인정보

- 공개 목록과 상세는 `ETag`와 짧은 `Cache-Control`을 사용한다.
- 관리자와 수집 응답은 `no-store`다.
- 승인, 수정과 공개 중지는 관련 공개 캐시 버전을 증가시킨다.
- IP 원문, Access 토큰과 Turnstile 토큰을 저장하지 않는다.
- 검색어 집계 전 URL, 이메일 형태와 80자 이후 내용을 제거한다.
- 오류 로그에는 요청 본문과 인증 헤더를 넣지 않는다.

## 7. 계약 검증

구현 시 다음 fixture 기반 계약 검사를 추가한다.

- 정상/잘못된 필터 조합
- 공개되지 않은 Entry 누출 방지
- cursor 정렬 안정성
- 승인 작업 원자성과 멱등성
- Candidate version 충돌
- 수집 HMAC, 만료 timestamp와 request ID 재사용
- Turnstile 성공과 실패
- 응답에 내부 provenance와 운영 메모가 포함되지 않는지 검사

## 8. Phase 2 Practice Kit 읽기

`GET /api/v1/examples/:slug`의 `practiceKitReady`는 공개 Entry에 `ready` Kit이 있는지 나타낸다. false이면 사용자는 빈 기본 코드로 연습할 수 있다.

`GET /api/v1/examples/:slug/practice-kit`은 공개 Entry의 `ready` Kit에 한해서 불변 CodePackageVersion의 ID·버전, HTML·CSS·JavaScript 시작 코드, 상호작용 안내와 공개 가능한 제작·라이선스 정보를 반환한다. Kit이 없거나 중지됐거나 Entry가 비공개이면 `404 PRACTICE_KIT_NOT_FOUND`다. 응답 캐시는 최대 60초다.

초기 버전은 외부 스크립트·스타일·에셋을 포함하지 않는다. `libraries`는 고정 버전 내부 실행 라이브러리 목록이며, 현재 허용값은 `gsap@3.15.0`과 `gsap-scrolltrigger@3.15.0`이다. 후자는 코어와 함께 지정해야 하며, 중복 값과 그 밖의 값은 거부한다. 일반 Kit은 `[]`를 반환한다. Preview는 이 값에 따라 로컬에 묶인 코어·플러그인 코드를 순서대로 주입하고 네트워크 연결을 허용하지 않는다. 내부 provenance 원문과 운영 메모는 API에 노출하지 않는다. Kit의 권리·실행 정책이 계약과 다르면 성공 응답을 만들지 않고 추적 가능한 서버 오류를 남긴다.

## 검증된 자체 실행의 공개 계약 (2026-11-18)

공개 목록·상세의 `preview`는 검증 버전에 한해 `kind: internal`, `runtimeUrl`, `version`을 추가한다. `penId`와 원본 `embedUrl`은 유지한다. 이때 `runtimeVerified`는 선택한 내부 스냅샷의 검증 결과이며 원본 CodePen 상태가 검증됐다는 뜻은 아니다.

`GET|HEAD /runtime/:slug/:version/:file`은 배포 검증 목록에 있는 정확한 버전과 파일만 제공한다. D1의 공개 상태와 원본 URL이 일치해야 하며 미등록·공개 중지·이전 버전 파일은 404다. 앱 HTML로 fallback하지 않는다. CSP sandbox는 `allow-scripts`만 허용하고 리소스는 스냅샷 경로와 명시한 외부 출처로 제한한다. 자격 정보 없는 내부 ASSETS 요청으로 파일을 읽고 CORS `*`, `nosniff`, `no-referrer`, `noindex`를 설정한다. 쓰기 요청은 405다. 이 파일럿은 기존 Entry 집계·후보 상태·CodePenRef를 수정하지 않는다.

## 재구성 Preview · D-080

`preview.kind=internal`의 선택 필드 `reconstruction`은 `{kind:"adapted-original"|"authored",referenceStatus:"not-verified",label:"재구성 예제",notice:string}`다. 실행의 `runtimeVerified=true`는 내부 재구성의 검증 결과이며 원본 복구·원본 화면 비교 성공을 뜻하지 않는다. 원본 `penId/embedUrl`, 제작자와 라이선스는 유지한다. UI는 카드·미리보기·상세에 재구성 표시와 비교 미확인 안내를 제공한다.

### 자체 실행 진입 URL 호환

preview.runtimeUrl은 승인 HTML의 첫 base와 같은 문서를 가리키도록 /runtime/{slug}/{version}/ 또는 해당 경로의 index.html을 반환할 수 있다. 클라이언트는 이 URL을 그대로 사용하고 파일명을 덧붙이지 않는다. 폴더 alias는 공개 상태·버전·파일 검사 후 동일 index.html을 redirect 없이 제공하며 기존 파일 주소도 유효하다.

### Editorial RSS 수집 확장 · D-084

`sourceKey: editorial`의 category는 `Editorial/codepenblog`, `Editorial/csstricks`, `Editorial/codrops`로 분리한다. 마지막 항목은 현재 자동 접근 차단으로 CLI/예약이 비활성이다. 외부 ID는 `editorial:{sourceId}:{articleURL의 SHA-256 앞 16자리}:{creatorSlug의 /를 ~로 치환}:{penId}`다. 기사 URL은 지정 호스트·기사 경로여야 하며 외부 ID의 제공자·제작자·Pen과 category/canonical이 일치해야 한다.

완료 본문의 선택 필드 `sourceFailures: [{url, code}]`는 editorial에만 허용하며 최대 8개의 같은 출처 기사 실패를 기록한다. 일부 저장 성공과 기사 실패가 함께 있으면 `partial`, 성공 없이 실패하면 `failed`이며 `SOURCE_ARTICLE_FAILED`와 URL/코드를 보존한다. 기존 CodeMyUI의 `sourceInvalidPostIds` 계약은 유지한다. 빈 batch도 실행을 만든 뒤 완료 checkpoint에 category와 0건 사유를 저장한다. 기사별 성공 상태와 processedExternalIds, 회전 cursor, 탐색 metrics를 checkpointAfter에 보관한다.

## 신규 수집 자체 실행 게이트 · D-085

신규 수집 accepted는 analyzing Candidate/draft Entry 생성이며 공개 성공이 아니다. `POST /api/v1/ingestion/self-hosting/{claim,report,bootstrap,ready,publish}`는 기존 HMAC·timestamp·request ID replay 검사를 적용한다. claim `{runId,limit:1..5}`은 candidateVersion과 비공개 leaseToken을 반환한다. report는 해당 토큰·버전에 `{state:ready|blocked|failed}`를 결합하며 ready에 version/artifactSha256/proofSha256/준비 기준 commit을 요구한다. 실패 본문은 그대로 저장하지 않고 안전한 failureCode만 기록한다.

bootstrap `{items:[{slug,canonicalUrl}]}`는 최대 50개의 기존 공개 CodePen을 숨기지 않고 큐에 넣는다. ready는 공개 대상이 아닌 배포 대기 `{candidateId,slug,version,commit}` 목록이다. publish `{candidateIds:[...]}`는 한 번에 한 개이며 배포 증거·모든 파일 바이트 SHA를 확인한다. 패키지 전체 40파일 상한으로 Worker 검증 요청을 제한한다. 불일치는 409이며 이미 게시된 동일 증거는 idempotent다.

`GET /api/v1/admin/self-hosting`은 소유자 인증을 요구하며 상태별 counts와 최근 15개 title/state/attempts/failureCode만 반환한다. lease·원문·비밀 값은 노출하지 않는다. 자동 카탈로그의 API/runtime 선택은 D1 `selfHosting.state=published` 및 version 일치가 필수다. 기존 원본·재구성 카탈로그 선택은 유지한다. [상세 절차](AUTOMATIC_SELF_HOSTING.md).

### D-087 정적·입력형 표시와 승인된 빈 템플릿 처리

공개 `preview.kind=internal`의 선택 필드 `displayKind`는 `static|interactive`다. 배포한 검증 프로필과 출처 서명이 결합한 값만 제공한다. `static`은 렌더링 검수 통과를 뜻하며 자동 애니메이션 통과로 집계하지 않는다. 기존 필드와 원본 링크는 유지한다.

HMAC 보호 `POST /api/v1/ingestion/self-hosting/approved-disposition`은 `{policyId:"D087-empty-template-v1"}` 또는 `{policyId:"D090-unverified-bootstrap-v1",slug:"고정 목록의 slug"}`만 받는다. 사용자 지정 Entry/URL/다른 정책은 받지 않는다. D-087은 명시적으로 승인된 기본 템플릿의 canonical·공개 상태·원문 파일 3개의 SHA/바이트를 다시 확인하고 candidate CAS·감사 이력과 함께 비공개 처리한다. 원문이 바뀌거나 접근이 제한되면 중지한다. D-090은 `reviewedQualityHold.json`의 48개에 한정하며 canonical·기존 제목·미검증/blocked·내부 실행 없음까지 대조한다. 일치하는 기존 published 항목만 draft로 되돌리고 기존 원문·실패 증거를 보존한다. 이미 같은 정책으로 처리했으면 idempotent 성공을 반환한다. 일반 삭제/공개 API나 검증 게이트 예외가 아니다.

관리자 자체 실행 요약은 공개 상태·canonical이 맞는 검증된 재구성을 `reconstructed`(재구성 공개), 공개 중지는 `unpublished`(비공개 제외)로 구분해 집계한다. 해당 행에는 원래 `originalConversionState`와 `originalFailureCode`를 함께 반환한다. 이는 읽기 전용 표시이며 DB의 원본 확보 실패나 원본 비교 미확인 상태를 공개 성공으로 덮어쓰지 않는다.

### 내부 ASSETS의 HTML canonical 처리

Cloudflare ASSETS binding도 HTML canonical 규칙을 적용하므로 runtime의 `index.html`이 같은 폴더로 307/308을 반환할 수 있다. 내부 자산 조회는 정확한 `/runtime/{slug}/{version}/index.html`에 한해 같은 origin·slug·version의 폴더 주소 두 표기만 최대 2회 따라간다. 외부·다른 버전·query·fragment·루프는 거절하며 CSS/JS 등 다른 파일의 조회 방식은 유지한다. publish는 마지막 파일의 SHA/바이트까지 검증하고 공개 serving은 D1/버전/allowlist/CSP를 그대로 적용한다. 브라우저에는 이 내부 이동을 전달하지 않는다.

## 공개 자체 코드의 분류·제목 보강 · D-086

- `POST /api/v1/ingestion/code-metadata/queue`: 기존 ingestion HMAC 인증. 본문 `{ "after": "마지막-slug" }`의 after는 선택이다. 공개 활성 Pen을 slug순 200행씩 검사해 자체 코드가 있고 classifier/버전이 아직 다른 `{items:[{slug}], nextCursor, withoutInternalCode}`를 반환한다. 원문·lease·인증값을 반환하지 않는다.
- `POST /api/v1/ingestion/code-metadata`: 같은 서명 인증과 무료 사용량 보호. 본문 `{ "slug": "공개-예제" }`. 클라이언트가 보낸 제목·태그·코드를 신뢰하지 않고 배포된 동일 원본·버전의 내부 파일을 직접 분석한다. 성공은 `{slug,changed,section,titleChanged,title,tags,unresolvedReason}`이며 section/tags는 추론 결과다. 이미 같은 버전이면 `{changed:false,reason:"ALREADY_CLASSIFIED"}`다.
- 내부 코드 미확보·전환 중·배포 파일 누락·CAS 충돌은 409, 공개 중지/삭제는 404로 변경하지 않는다. 기본 제목과 검색어를 함께 갱신하고 기존 제목·관리자/확정 영역 태그는 보호한다. 공개 여부·실행 검증 플래그는 변경하지 않는다.

### D-092 재구성 공개 요청

기존 서명 전용 POST `/api/v1/ingestion/self-hosting/publish`에 `reconstructionSlug`, `version`, `proofSha256`을 함께 보내면 배포된 재구성 목록과 후보 조건을 대조한다. 대상당 한 요청이다. 공개 성공 시 `items`에 결과를 반환한다. 재공개할 수 없는 항목은 `skipped: true`와 빈 배열을 반환하거나 조건 불일치 오류를 반환한다. 실행 파일 해시 검사는 서버에서, 브라우저 검사는 배포 전에 수행한다.

### D-093 운영 관측

- 서명된 POST `/api/v1/ingestion/workflow-failure`는 GitHub 수집 작업의 실패 또는 취소를 `gha-{runId}-{runAttempt}`로 기록한다. 작업 수치가 확인되지 않은 행은 수집 건수에서 제외한다. 성공 체크포인트에 영향을 주지 않는다.
- GET `/api/v1/admin/self-hosting`의 pipeline은 신규 후보가 있었던 최근 20회 수집의 현재 상태를 반환한다. accepted, published(현재 검증 공개), blocked(초안 보류), hidden(비공개)을 구분한다. 나머지는 미연결 또는 진행 중이다.
- D-090 보류 해제는 일반 공개 요청과 동일하게 서명, 배포 파일 해시와 후보 버전을 확인하고 해당 시점에 미처리 신고가 있으면 건너뛴다.

### D-094 탐색 허브 캐시

GET /api/v1/discovery는 익명 data만 최대 60초 공유한다. X-Discovery-Cache 응답 헤더는 HIT, MISS, BYPASS로 Worker 캐시 조회 결과를 구분한다. HIT의 브라우저 max-age는 남은 유효시간이다. requestId는 매 요청마다 발급한다. 공개 변경 후 최대 60초 동안 이전 집계가 표시될 수 있다. 상세와 실행 파일은 여전히 공개 상태를 직접 검사한다.

### Google 저장함

GET /api/v1/library는 로그인 여부와 설정 상태를 반환한다. 로그인 시 두 목록과 세션별 CSRF 토큰도 포함한다. 응답은 공유 캐시에 저장하지 않는다.
같은 경로 아래 POST /challenge에서 받은 nonce로 Google 버튼을 초기화하고 POST /google에 credential을 전달한다. POST /items는 add와 최대 50개의 list, slug 쌍을 받으며 POST /logout은 현재 세션만 폐기한다. 변경 요청에는 동일 출처 JSON과 세션에 연결된 X-Library-Token이 필요하다.
