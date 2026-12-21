# Phase 1 운영 Runbook

문서 상태: Active v0.1
목적: preview와 production을 혼동하지 않고 배포·중지·복구한다.

## 환경

| 환경       | Worker                       | D1                           | 검색 색인      | 수집 기본값 |
| ---------- | ---------------------------- | ---------------------------- | -------------- | ----------- |
| local      | `kwak-motion-lab`            | `kwak-motion-lab-local`      | 해당 없음      | 허용        |
| preview    | `kwak-motion-lab-preview`    | `kwak-motion-lab-preview`    | 전체 차단      | 중지        |
| production | `kwak-motion-lab-production` | `kwak-motion-lab-production` | 공개 경로 허용 | 허용        |

Wrangler binding은 상속되지 않으므로 `wrangler.jsonc`에서 각 환경의 `DB`를 명시한다. 환경별 계약 검사가 세 데이터베이스 이름의 중복을 거절한다.

## 최초 준비

로컬에서는 `apps/lab/.dev.vars.example`을 `.dev.vars`로 복사한다. preview와 production 빌드는 환경 전용 `.dev.vars.preview`, `.dev.vars.production`을 사용해 로컬 값을 읽지 않는다. 이 파일들은 Git에서 제외한다. 실제 preview와 production 비밀 값은 저장소에 넣지 않고 Cloudflare secret으로 등록한다.

브라우저에 노출되는 Turnstile site key는 비밀이 아니므로 `apps/lab/.env.preview`와 `apps/lab/.env.production`의 `VITE_TURNSTILE_SITE_KEY`로 관리한다. 환경 배포 스크립트는 Vite `--mode`를 대상 환경과 일치시켜 다른 환경의 site key가 섞이지 않게 한다.

필수 값:

- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`
- `ADMIN_GITHUB_USER_ID`
- `ADMIN_SESSION_SECRET`
- `INGESTION_KEY_ID`
- `INGESTION_HMAC_SECRET`
- `TURNSTILE_SECRET_KEY`

GitHub OAuth App은 Preview와 Production에 각각 하나씩 만들고 callback URL을 해당 Worker의 `/api/v1/auth/github/callback`으로 설정한다. Worker는 GitHub가 반환한 숫자 사용자 ID를 `ADMIN_GITHUB_USER_ID`와 비교한다. `ADMIN_SESSION_SECRET`은 환경마다 다른 최소 32자 이상의 난수로 만들며 저장소나 명령 기록에 값을 남기지 않는다.

```bash
wrangler secret put GITHUB_CLIENT_ID --env preview
wrangler secret put GITHUB_CLIENT_SECRET --env preview
wrangler secret put ADMIN_GITHUB_USER_ID --env preview
wrangler secret put ADMIN_SESSION_SECRET --env preview
```

Production은 `--env production`으로 같은 네 값을 별도로 등록한다. OAuth App 권한 scope는 비워 두며 로그인 후 `GET /api/v1/auth/session`이 `authenticated: true`를 반환하는지 확인한다.

Turnstile 위젯은 환경별 공개 도메인만 허용하는 `managed` 모드로 만든다. 생성 결과의 site key는 해당 `.env.<환경>`에 기록하고 secret은 터미널 기록이나 Git에 남기지 않은 채 바로 Worker secret으로 등록한다.

```bash
wrangler turnstile widget list
wrangler secret put TURNSTILE_SECRET_KEY --env preview
```

현재 Preview 위젯은 `kwak-motion-lab-preview.kwak-motion-lab.workers.dev`만 허용한다. `/submit`에서 Cloudflare 사람 확인 위젯이 표시되고 토큰 검증 후 제보 버튼이 활성화되는지 배포 직후 확인한다.

Preview D1을 처음 만들거나 빈 데이터베이스를 다시 구성할 때 다음 명령을 실행한다. 이 명령은 `--env preview`와 `--remote`를 고정하며 production D1을 대상으로 하지 않는다.

```bash
npm run db:setup:preview
```

Production D1은 별도 ID를 사용하며 최초 배포 전에 아래 명령으로 구성한다.

```bash
npm run db:setup:production
```

## 배포 전 검증

```bash
npm run verify:deploy:preview --workspace @kwak-motion/lab
npm run verify:deploy:production --workspace @kwak-motion/lab
```

두 명령은 `CLOUDFLARE_ENV`와 Vite mode를 빌드 전에 대상 환경으로 고정한 뒤 Wrangler dry-run을 실행한다. 출력의 Worker 이름, `APP_ENVIRONMENT`와 D1 이름이 대상 환경과 일치해야 한다.

## 배포

`master`에 push하면 GitHub Actions의 CI 통과 후 Preview 배포·smoke, Production 배포·smoke가 순서대로 실행된다. Actions `production` 환경은 `master`만 허용하고, `CLOUDFLARE_ACCOUNT_ID`와 `CLOUDFLARE_API_TOKEN` secret을 보관한다. 배포 token은 이 Cloudflare 계정의 `Workers Scripts Write` 권한만 갖고 2027-10-29에 만료된다. 만료 전에 같은 범위로 갱신하며 저장소 파일이나 로그에 값을 넣지 않는다. 저장소 Actions 일반 변수 `PREVIEW_TURNSTILE_SITE_KEY`, `PRODUCTION_TURNSTILE_SITE_KEY`에는 각 공개 site key를 등록한다. 누락된 값이 있으면 배포 job은 실패한다.

자동 배포는 Worker 코드와 정적 자산에만 적용한다. 새로운 D1 migration이 있는 commit을 `master`에 반영하기 전에 해당 운영 DB를 백업하고 migration을 적용한다. Preview에도 필요한 migration을 먼저 적용한다. `db:seed:production`과 Practice Kit fixture는 CI에서 실행하지 않는다. 배포 job이 실패하면 GitHub Actions의 `deploy-production` 단계와 Preview·Production smoke 결과를 확인하고, 원인을 고친 commit을 다시 push한다. D1 문제에는 Worker 버전 롤백만으로 복구되지 않는다.

```bash
npm run deploy:preview --workspace @kwak-motion/lab
npm run deploy:production --workspace @kwak-motion/lab
```

preview 확인 전 production 배포를 실행하지 않는다. preview의 `/robots.txt`는 `Disallow: /`와 `X-Robots-Tag: noindex, nofollow`를 반환해야 한다.

배포한 Preview는 아래 명령으로 Worker health, 공개 예제, 전체 noindex, 비로그인 홈과 비인증 관리자 API 차단을 확인한다. URL에는 인증 정보나 query를 넣지 않는다.

```bash
PREVIEW_BASE_URL=https://preview.example.com npm run smoke:preview
```

GitHub Actions의 `Preview smoke` workflow에서도 같은 검사를 수동 실행할 수 있다. 이 검사는 비인증 관리자 API 차단을 확인한다. 실제 owner 로그인과 다른 GitHub 사용자 차단은 환경별 OAuth App을 연결한 뒤 브라우저에서 별도로 확인한다.

현재 Preview URL은 `https://kwak-motion-lab-preview.kwak-motion-lab.workers.dev`다. callback URL은 `https://kwak-motion-lab-preview.kwak-motion-lab.workers.dev/api/v1/auth/github/callback`이다. 2026-10-15에 Preview 전용 OAuth App과 네 secret을 연결하고 실제 owner 로그인과 Candidate Inbox 로딩을 확인했다.

Production은 공개 색인 허용, `/admin/` 차단과 sitemap 연결을 별도 smoke로 검사한다.

```bash
PRODUCTION_BASE_URL=https://kwak-motion-lab-production.kwak-motion-lab.workers.dev npm run smoke:production
```

현재 Production URL은 `https://kwak-motion-lab-production.kwak-motion-lab.workers.dev`다. callback URL은 `https://kwak-motion-lab-production.kwak-motion-lab.workers.dev/api/v1/auth/github/callback`이다. Production D1, OAuth App, 세션 비밀값, Turnstile 위젯과 Worker secret은 Preview와 분리한다. 2026-10-15에 Production 전용 OAuth App과 네 secret을 연결하고 실제 owner 로그인과 후보 1,861개 로딩을 확인했다.

## 무료 한도 보호

`daily_metrics`의 `cloudflare` 차원에 아래 키를 날짜별로 저장한다.

- `worker_requests`
- `d1_rows_read`
- `d1_rows_written`

무료 한도 대비 최대 비율이 70% 이상이면 `warning`, 90% 이상이면 `paused`다. `paused`에서는 새 ingestion batch를 `429 INGESTION_PAUSED_LIMIT`로 거절한다. 긴급 중지는 `INGESTION_PAUSED=true`로 강제한다. 기존 실행의 완료 요청은 허용해 상태와 checkpoint를 남긴다.

관리자는 `GET /api/v1/admin/operations`에서 현재 환경, 수집 강제 중지와 사용량 판정을 확인한다. Cloudflare 사용량 동기화가 실패하면 수치를 0으로 간주해 자동 재개하지 말고 `INGESTION_PAUSED=true`를 유지한다.

### Cloudflare 일일 사용량 동기화

`npm run sync:cloudflare-usage`는 지정한 UTC 날짜의 Worker 요청 수와 D1 읽기·쓰기 행 수를 GraphQL Analytics에서 조회하고 `/api/v1/ingestion/usage`에 제출한다. `USAGE_DATE`를 생략하면 현재 UTC 날짜를 사용한다.

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_D1_DATABASE_ID`
- `CLOUDFLARE_WORKER_SCRIPT_NAME`
- `CLOUDFLARE_ANALYTICS_API_TOKEN`: 계정 Analytics 읽기 권한만 부여한 토큰
- `INGESTION_API_URL`
- `INGESTION_KEY_ID`
- `INGESTION_HMAC_SECRET`

GitHub Actions의 `Cloudflare daily usage` workflow는 같은 값을 repository secrets에서 읽으며 초기에는 수동 실행한다. 최초 원격 동기화에서 관리자 운영 화면의 날짜와 수치를 확인한 뒤 하루 1회 예약 실행을 활성화한다.

Preview 최초 동기화는 2026-09-22에 완료했다. Wrangler OAuth는 로컬 검증에만 사용하고 GitHub Actions에는 저장하지 않는다. workflow 자동화 전 Analytics 읽기 전용 API token을 별도로 발급한다.

Production 최초 동기화도 2026-09-22 UTC 사용량으로 완료했다. Worker 요청 6, D1 읽기 1,284, 쓰기 1,134를 기록했고 무료 한도 판정은 `normal`이었다.

## 장애 대응

1. 공개 조회가 정상인지 `/api/v1/health`로 확인한다.
2. 수집 장애이면 먼저 `INGESTION_PAUSED=true`로 새 batch를 막는다.
3. 관리자 ingestion run과 개별 실패 코드를 확인한다.
4. 마지막 성공 checkpoint에서 수동 workflow를 재실행한다.
5. 공개 콘텐츠 오류이면 해당 Entry를 unpublish하고 원인을 기록한다.

### Worker 버전 롤백

데이터 migration이 원인이 아니고 Worker 코드나 정적 자산 배포가 원인일 때만 이전 Worker 버전으로 롤백한다. D1을 포함한 binding 자원은 Worker 롤백으로 되돌아가지 않는다.

```bash
wrangler deployments list --env preview
wrangler rollback <검증된-version-id> --env preview --message "rollback reason" --yes
PREVIEW_BASE_URL=https://kwak-motion-lab-preview.kwak-motion-lab.workers.dev npm run smoke:preview
```

2026-09-22 Preview에서 `96ef0bdd`를 이전 검증 버전 `3e0b8209`로 롤백해 smoke 5개를 통과한 뒤 `96ef0bdd`를 다시 활성화하고 같은 smoke를 통과했다.

## 백업과 복구

production 변경 전 `wrangler d1 export kwak-motion-lab-production --remote --output <경로>`로 SQL export를 만든다. 복구 연습은 production에 직접 import하지 않고 새 local D1에 export를 적용한 뒤 핵심 테이블 수와 공개 예제 조회를 확인한다.

로컬 리허설은 다음 명령으로 재현한다.

```bash
npm run db:setup:local
npm run db:rehearse:restore
```

리허설은 로컬 D1을 SQL로 export하고 운영체제 임시 폴더의 새로운 D1에 export를 적용한다. 공개 Entry 15개 이상, Source 15개 이상과 Tag 존재를 확인한 뒤 export SHA-256과 복구 집계를 JSON으로 출력하고 임시 파일을 삭제한다.

D1 Time Travel 복구는 현재 상태를 덮어쓰므로 장애 원인과 복구 시점을 확정한 뒤에만 실행한다. 복구 전 현재 bookmark 또는 export를 먼저 남긴다.

## 오류 로그

예상한 입력·인증 오류는 기존 API 오류 코드로 응답한다. 처리하지 못한 예외는 `request_error` JSON 객체로 기록하고 사용자에게는 `500 INTERNAL_ERROR`를 반환한다.

로그 필드:

- `requestId`
- HTTP method와 path
- 실행 환경
- 오류 이름과 메시지

요청 본문, GitHub access token, session cookie, 사용자 식별자와 IP는 로그에 넣지 않는다. 사용자에게 반환한 request ID로 Workers Logs에서 같은 오류를 찾는다.

## 예약 실행이 예정 이후 시작되지 않은 경우

Codrops·FreeFrontend처럼 접근 차단으로 비활성화한 출처는 이 절차로 재실행하거나 다른 위치에서 요청하지 않는다.

1. KST 예정 시각 이후 GitHub의 scheduled/manual 실행, pending/queued/in-progress와 오늘 보완 이력을 확인한다. 자정의 이전 실행을 오전 예정 이후 실행으로 간주하지 않는다.
2. workflow active·기본 브랜치 master·해당 파일 존재를 확인한다. 예약 내부 원인을 GitHub API만으로 단정하지 않는다. [GitHub 공식 문서](https://docs.github.com/en/actions/how-tos/troubleshoot-workflows#scheduled-workflows-running-at-unexpected-times)는 예약 이벤트의 지연/누락 가능성을 설명하지만 개별 장애 원인을 입증하지는 않는다.
3. 예정 이후 실행이 없을 때만 해당 출처의 정상 workflow_dispatch를 한 번 보완한다. checkpoint와 기존 보류·승인을 초기화하지 않으며 workflow의 fixture 선검증을 유지한다. 실행/대기 또는 이미 보완한 회차가 있으면 중복 dispatch하지 않는다.
4. manual과 schedule의 시각·count·0건 사유를 분리하고 실제 API 저장을 D1과 대조한다. 이후 scheduled가 늦게 도착하면 다음 보고에 포함한다. 수동 성공을 정시 예약 복구로 표시하지 않는다.
5. 자동 전환의 코드 확보/원본 비교/ready와 CI 내부 publish-self-hosted의 실제 결과를 구분한다. 실제 D1 published·버전·공개 API·runtime SHA를 확인해야 신규 공개로 보고한다. 접근 차단과 미지원 의존성의 보류를 억지로 풀지 않는다.

2026-12-15에는 위 절차로 후보4를 보완했고, 그중1개가 자동 원본 비교·배포·자체 실행 공개까지 통과했다. 나머지3은 보류했다. [운영 사례와 증거](evidence/DAILY_INGESTION_2026-12-15_EVENING.md).

## Editorial 수집 결과와 Actions 성공 여부가 다를 때

- CLI를 `tee`로 기록하는 단계는 명시적 `shell: bash`와 `set -euo pipefail`을 사용한다. 수집기의 nonzero 종료를 마지막 `tee`의 성공으로 덮지 않는다.
- 결과 Summary는 JSON 파싱과 runId·accepted/duplicates/failed의 정수 집계를 검사한다. 빈 파일·손상된 JSON·필수 필드 누락은 Summary도 실패로 기록한다. 정상 신규0건은 유효한 결과 JSON과 운영 실행 기록으로 구분한다.
- 2026-12-16 21:19 KST CSS-Tricks 실행은 `ARTICLE_STRUCTURE_CHANGED: Unexpected editorial content-type`으로 수집기가 중단됐지만 기본 Bash 파이프가 성공으로 끝났다. artifact가 0바이트이고 해당 D1 실행도 없으므로 정상0건·failed0으로 보정하지 않는다. 12/17 점검에서 오류 전파를 수정하고 실제 workflow 스크립트의 실패 수집기·빈/손상/정상0건 결과 회귀 검사를 추가했다.
- 원문 응답의 content-type이나 접근 정책을 느슨하게 바꾸지 않는다. 이미 정상 완료된 다음 예약이 있으면 과거 실패 회차를 추가 재실행하지 않고, 다음 결과와 실패 기록을 함께 보고한다.

2026-12-20 CSS-Tricks의 content-type 중단과 WSSS의 `fetch failed`가 재발했다. 두 실행은 결과 JSON·D1 집계를 만들기 전 중단됐으므로 수치를 unknown으로 남긴다. 과거 응답을 보존하지 않아 실제 MIME/네트워크 원인을 복원할 수 없으며, 단순 배포나 진단 보강을 출처 복구 성공으로 보고하지 않는다. 향후 MIME 오류에는 feed/article 목적·정규화한 MIME·HTTP 상태만, WSSS 네트워크 오류에는 허용된 원인 코드·안전한 경로·시도 횟수만 기록한다. 본문·헤더 파라미터·query·임의 오류 메시지·인증값은 넣지 않는다. WSSS 요청은20초로 제한하고 timeout/5xx만 기존5초·20초 재시도를 유지한다. 차단 가능성이 불명확한 실패를 다른 위치/주소에서 재현하거나 검사를 완화하지 않는다.

같은 날 진단 수정의 CI·실제 배포를 확인한 뒤, HTTP403/429가 관측되지 않은 두 실패에 한해 동일한 정상 workflow를 각각 한 번 재확인했다. 같은 경로·GitHub runner·fixture 선검증·checkpoint·보류를 유지했고 RSS/WSSS 모두 성공·신규0건이었다. 수동 재확인 성공을 원래 예약 성공이나 과거 외부 장애 원인 해결로 바꾸지 않는다. [예약 실패·배포·수동 재확인 증거](evidence/DAILY_INGESTION_2026-12-20.md).

## 게시 복구 예약이 시작되지 않은 경우

`Publish self-hosted examples`의12:17 KST 예정 이후에도 기록이 없으면 source 수집과 분리해 workflow active·현재 배포 commit·실행 중/대기·당일 수동 보완 이력을 확인한다. 예정 이후 실행이 없을 때 기존 멱등 workflow를 한 번만 보완하고, 배포 바이트·ready·실제 published 결과를 검사한다. 늦게 도착한 scheduled 회차가 같은 concurrency group에서 이어 실행되면 각각 기록하며 같은 항목을 신규 공개로 두 번 세지 않는다. CI 내부 publish-self-hosted의 성공을 별도 정기 workflow의 정시 실행 증거로 바꾸지 않는다. [12/21 지연·보완 관측](evidence/DAILY_INGESTION_2026-12-21.md).
