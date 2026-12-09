# Kwak Motion Lab

웹 애니메이션을 찾고, 실제 코드로 실행하고, 직접 수정하며 학습하는 한국어 애니메이션 라이브러리입니다.

현재 구현·운영 상태와 남은 작업은 [프로젝트 진행 상황](docs/PROJECT_STATUS.md)에 정리했습니다.

기존 정적 HTML 기반 GSAP 예제 모음을 보존한 채, `apps/lab`에서 Vue 기반 **Kwak Motion Lab** 리뉴얼을 구현하고 있습니다.

## 프로젝트가 해결하려는 문제

웹에서 좋은 애니메이션을 발견해도 다시 찾기 어렵고, 이미지나 영상만으로는 실제 동작과 코드를 확인하기 어렵습니다.

Kwak Motion Lab은 다음 경험을 한곳에서 제공하는 것을 목표로 합니다.

```text
찾기 → 실제 코드로 실행 → 코드 확인 → 직접 수정 → 원리 학습 → CodePen 저장
```

## 핵심 원칙

- 공개되는 모든 애니메이션은 실제 코드로 실행합니다.
- 이미지, GIF와 녹화 영상으로 실행 화면을 대신하지 않습니다.
- GSAP, Scroll, Hero, Slider 등 여러 분류를 조합해 탐색할 수 있게 합니다.
- 일반 웹 사례는 모션 패턴을 분석하고 코드와 샘플 에셋을 새로 제작합니다.
- 모든 사용자 기능은 로그인 없이 이용할 수 있게 시작합니다.
- 콘텐츠와 실행 코드의 원본은 서비스 내부에서 관리합니다.
- CodePen은 원본 Pen 표시, 외부 편집, Fork, 저장과 공유에 사용합니다.
- 자동 수집과 코드 생성 과정은 검증을 통과한 결과만 공개합니다.
- Phase 1은 월 고정비 없이 운영하며 사용량이 커진 뒤 유료 전환을 검토합니다.

## 주요 기능

### Explore

- 키워드 검색. 문장 입력도 현재는 일반 키워드로 처리
- Technology, Trigger, Motion, Section과 Technique 필터
- 실제 코드가 실행되는 미리보기 카드
- 최신, 추천, 난이도와 학습 상태별 탐색

### Sections

애니메이션을 적용할 웹페이지 영역을 기준으로 탐색합니다.

- Hero
- Navigation
- Gallery
- Slider
- Card
- Button
- Text
- Loading
- Background

### Practice

- HTML, CSS와 JavaScript 편집
- 격리된 Preview에서 보호된 자동 실행
- 자유 연습과 자체 제작 Practice Kit. 단계별 미션은 Phase 3 범위
- 브라우저 임시 저장과 오류 복구
- CodePen으로 내보내기

Phase 2 Kit 10개와 연습 목록은 [Preview의 자유 연습 화면](https://kwak-motion-lab-preview.kwak-motion-lab.workers.dev/practice)에서 확인할 수 있습니다. Production에는 아직 Kit을 공개하지 않았습니다.

### Learn

- 모든 예제의 짧은 구현 분석
- 선별된 예제의 단계별 튜토리얼
- 난이도, 기술과 구현 패턴별 학습
- 자동 미션 판정과 단계별 힌트

### Personal

- 북마크
- 나중에 연습
- 최근 연습과 작성 코드 복원
- 로그인 없는 브라우저 저장

## 콘텐츠 수집

다음 경로로 애니메이션 후보를 확보하거나 확보할 계획입니다.

1. 관리자가 URL 직접 등록
2. WSSS 등 지정 출처 정기 순회
3. 일반 웹 자동 검색 (후속 단계)
4. 사용자의 로그인 없는 URL 제보

초기 핵심 출처에는 [WSSS](https://wsss.tistory.com/), CodePen, GSAP Showcase, Awwwards와 Godly가 포함됩니다.

후보 수집량은 최대화하되 실행 가능한 코드가 없는 콘텐츠는 공개하지 않습니다. 품질 점수는 수집 여부가 아니라 코드 생성과 튜토리얼 제작의 우선순위를 정하는 데 사용합니다.

## 자동화 흐름

```text
Discovery
→ Extraction
→ Deduplication
→ Classification
→ 출처·실행 조건 확인
→ 수동 승인 또는 엄격한 자동 공개
→ Publishing
→ Monitoring
```

수동 승인과 엄격한 조건을 통과한 GSAP/Loading 후보의 자동 공개를 운영합니다. 2026-10-27의 일회성 대기 후보 공개는 별도 결정이며 실행 미확인 표시를 유지합니다. 현재 정책과 예외는 [프로젝트 진행 상황](docs/PROJECT_STATUS.md)과 [결정 기록](docs/DECISIONS.md)을 참고합니다.

## 콘텐츠 분류

| 분류       | 예시                                      |
| ---------- | ----------------------------------------- |
| Technology | GSAP, CSS, JavaScript, Three.js, WebGL    |
| Trigger    | Load, Scroll, Hover, Click, Drag          |
| Motion     | Slide, Fade, Scale, Rotate, Morph, Reveal |
| Section    | Hero, Gallery, Card, Navigation, Button   |
| Technique  | Mask, Parallax, Pin, Scrub, Stagger       |
| Difficulty | Beginner, Intermediate, Advanced          |
| Mood       | Minimal, Dynamic, Cinematic, Playful      |

## 출시 계획

### Phase 1 · Executable Library

- Vue 기반 사용자 사이트
- 기존 GSAP 예제 이전
- WSSS 관련 CodePen 수집
- 실행형 카드와 상세 화면
- 검색, 태그, 필터와 Hero 컬렉션
- 관리자 승인과 기본 검증

### Phase 2 · Practice

- 자체 코드 편집기
- 격리된 자동 실행
- 자유 연습
- 브라우저 저장
- CodePen 내보내기

### Phase 3 · Generation and Learning

- 일반 웹 애니메이션 분석
- 실행 코드 자동 생성과 검증
- 단계별 미션
- 튜토리얼 생성

### Phase 4 · Automated Operation

- 지정 출처 정기 순회 확대
- 일반 웹 자동 발견
- 조건부 자동 승인과 공개
- 사용자 요청 기반 제작 우선순위

## 현재 저장소

기존 HTML·CSS·JavaScript GSAP 갤러리를 보존하면서, Vue 앱과 Cloudflare Worker API를 `apps/lab`에 구현했습니다. Phase 1은 완료됐고 Home·Explore·상세·Sections·Saved·URL 제보, owner 관리자와 WSSS 예약 수집이 운영 중입니다. Phase 2 Practice 코드와 자체 제작 Kit 10건은 Preview에서 검증 중이며 Production Kit은 아직 공개하지 않았습니다.

```text
animation-Ex/
├─ apps/lab/              Vue 3 + Worker 애플리케이션
├─ index.html
├─ css/
├─ js/
├─ images/
├─ pages/animation/gsap/
└─ docs/
```

## 실행 방법

### 1. 준비 사항

- Node.js 24.12 이상
- npm 10 이상
- Git

저장소의 `.nvmrc`에는 현재 검증 버전인 Node 24.19.0이 지정되어 있습니다. nvm-windows를 사용한다면 다음 명령으로 버전을 맞춥니다.

```powershell
nvm install 24.19.0
nvm use 24.19.0
node --version
```

`node --version` 결과가 `v24.19.0`이거나 24.12 이상의 버전인지 확인합니다.

### 2. 의존성 설치

저장소 루트에서 실행합니다.

```bash
npm ci
npm run db:setup:local
```

`npm ci`는 `package-lock.json`에 기록된 버전을 그대로 설치합니다. 의존성을 변경하는 작업이 아니라면 `npm install`보다 `npm ci`를 사용합니다.

`db:setup:local`은 현재 0001~0014 migration을 로컬 D1에 적용하고 공개·검수·수집 fixture를 넣습니다. 0008에는 기존 GSAP 공개 예제 15개가, `wp4.sql`에는 관리자 검수용 실제 CodePen 후보가, `wp5.sql`에는 WSSS 발견 출처와 수집 태그가, `wp6.sql`에는 공개 Pattern과 Collection이 포함됩니다. `practice_phase2.sql`은 자체 제작 Practice Kit 10건을 로컬에서만 제공합니다. 이미 적용한 migration과 seed는 다시 실행해도 중복 데이터를 만들지 않습니다.

처음 한 번 `apps/lab/.dev.vars.example`을 `apps/lab/.dev.vars`로 복사합니다. `.dev.vars`는 Git에서 제외되며 로컬 관리자, GitHub OAuth와 수집 서명 모의 값만 담습니다. 로컬 관리자 화면은 `LOCAL_ADMIN_SIMULATION=true` 설정을 사용하므로 실제 GitHub OAuth App이 없어도 실행됩니다.

### 3. 개발 서버 실행

```bash
npm run dev
```

개발 서버가 준비되면 다음 주소를 사용합니다.

| 용도             | 주소                                    |
| ---------------- | --------------------------------------- |
| Home             | `http://localhost:5173`                 |
| Explore          | `http://localhost:5173/explore`         |
| Sections         | `http://localhost:5173/sections`        |
| Saved            | `http://localhost:5173/saved`           |
| URL 제보         | `http://localhost:5173/submit`          |
| Worker 상태 확인 | `http://localhost:5173/api/v1/health`   |
| 공개 예제 API    | `http://localhost:5173/api/v1/examples` |
| 관리자 검수      | `http://localhost:5173/admin/review`    |

URL 제보는 로컬에서 `local-test-token`으로 Turnstile을 모의합니다. 원격 환경은 공개 site key를 `apps/lab/.env.<환경>`의 `VITE_TURNSTILE_SITE_KEY`에 두고, 비밀 키는 Cloudflare Worker의 `TURNSTILE_SECRET_KEY` secret으로 등록해야 합니다. 환경별 배포 명령은 해당 모드의 env 파일을 읽어 빌드합니다.

Vue 파일과 Worker 코드를 수정하면 개발 서버가 변경 사항을 자동으로 반영합니다. 로컬 관리자 화면은 `owner@local.test` 신원을 모의합니다. Preview와 Production에서는 GitHub OAuth로 확인한 숫자 사용자 ID가 `ADMIN_GITHUB_USER_ID`와 일치해야 합니다. 서버를 종료할 때는 실행 중인 터미널에서 `Ctrl+C`를 누릅니다.

원격 관리자 인증에는 환경별 GitHub OAuth App과 다음 Worker secret이 필요합니다.

```text
GITHUB_CLIENT_ID
GITHUB_CLIENT_SECRET
ADMIN_GITHUB_USER_ID
ADMIN_SESSION_SECRET
```

Production OAuth callback URL은 `https://kwak-motion-lab-production.kwak-motion-lab.workers.dev/api/v1/auth/github/callback`이다. Preview는 Preview Worker URL을 사용하고 별도 OAuth App과 secret을 등록한다. `ADMIN_SESSION_SECRET`은 최소 32자 이상의 환경별 난수를 사용한다. GitHub 권한 scope는 요청하지 않으며, access token은 숫자 사용자 ID 확인 후 저장하지 않는다.

### 4. Production build와 미리보기

`master` push는 CI 통과 후 Preview와 Production Worker를 순서대로 자동 배포하고 각 환경의 smoke를 실행합니다. 배포 인증값은 GitHub Actions의 `production` 환경 secret, 공개 Turnstile site key는 저장소 Actions 변수로 관리합니다. D1 migration은 운영 백업 후 별도로 적용하며, Practice Kit fixture는 소유자 검수 전까지 Production에 넣지 않습니다. 설정과 실패 복구 절차는 [운영 Runbook](docs/RUNBOOK.md#배포)을 따릅니다.

```bash
npm run build
npm run preview
```

빌드 결과는 `apps/lab/dist`에 생성됩니다. `preview`는 production build 결과를 로컬에서 확인할 때 사용합니다.

### 5. 코드 품질 검사

| 명령                               | 검사 내용                            |
| ---------------------------------- | ------------------------------------ |
| `npm run format:check`             | Prettier 형식 검사                   |
| `npm run typecheck`                | Vue와 Worker TypeScript 검사         |
| `npm run lint`                     | ESLint 정적 검사                     |
| `npm run test`                     | Vitest 단위 테스트                   |
| `npm run test:contracts`           | API 계약 테스트                      |
| `npm run test:ingestion`           | 수집 파이프라인 테스트               |
| `npm run ingest:wsss:fixture`      | 저장된 최소 HTML로 parser 실행       |
| `npm run ingest:wsss:preflight`    | 현재 WSSS 한 건을 읽기 전용으로 점검 |
| `npm run ingest:wsss:live`         | 서명된 batch API로 후보 제출         |
| `npm run ingest:spark:fixture`     | Spark 피드 fixture 검사              |
| `npm run ingest:spark:preflight`   | Spark 피드를 읽기 전용으로 점검      |
| `npm run ingest:spark:live`        | Spark 모션 후보를 batch API로 제출   |
| `npm run sync:cloudflare-usage`    | Cloudflare 일일 사용량 동기화        |
| `npm run smoke:preview`            | 배포한 Preview의 핵심 경로 점검      |
| `npm run smoke:production`         | 배포한 Production의 핵심 경로 점검   |
| `npm run test:e2e`                 | 실제 브라우저 E2E 테스트             |
| `npm run build`                    | production build 검사                |
| `npm run db:migrate:local`         | 로컬 D1 migration 적용               |
| `npm run db:seed:local`            | 로컬 D1 예제 데이터 입력             |
| `npm run db:setup:local`           | migration과 seed 순차 실행           |
| `npm run db:setup:preview`         | 원격 Preview D1 migration과 seed     |
| `npm run db:setup:production`      | 원격 Production D1 migration과 seed  |
| `npm run db:rehearse:restore`      | D1 export를 임시 새 D1에 복구 검증   |
| `npm run verify:deploy:preview`    | preview 환경과 D1 binding dry-run    |
| `npm run verify:deploy:production` | production 환경과 D1 binding dry-run |

환경별 빌드와 배포 절차, 무료 한도 중지와 복구는 [`docs/RUNBOOK.md`](docs/RUNBOOK.md)를 따릅니다.

현재 공개 Production URL은 `https://kwak-motion-lab-production.kwak-motion-lab.workers.dev`입니다.

일반적인 변경을 마친 뒤에는 다음 순서로 확인합니다.

```bash
npm run format:check
npm run typecheck
npm run lint
npm run test
npm run build
```

### 6. WSSS 후보 수집

실제 출처를 순회하기 전에 fixture와 읽기 전용 사전 점검을 실행합니다.

```bash
npm run test:ingestion
npm run ingest:wsss:fixture
npm run ingest:wsss:preflight
```

후보를 서버로 제출할 때는 `apps/lab`에서 다음 환경 변수를 설정한 뒤 live 명령을 실행합니다.

- `INGESTION_API_URL`: 배포한 Worker 기준 URL
- `INGESTION_KEY_ID`: Worker의 `INGESTION_KEY_ID`와 같은 키 식별자
- `INGESTION_HMAC_SECRET`: Worker secret과 같은 HMAC 비밀값

```bash
npm run ingest:wsss:live -- --max-articles 50 --max-pages 1
```

GitHub Actions의 `WSSS ingestion` workflow도 같은 세 비밀값을 사용하며 매일 예약 실행합니다. 필요하면 수동 실행으로 복구할 수 있습니다. 운영 확인 근거는 [Phase 1 마감 검증](docs/evidence/PHASE1_CLOSEOUT_2026-10-21.md)에 있습니다.

CodePen Spark 수집은 먼저 `npm run test:ingestion`과 `npm run ingest:spark:fixture --workspace @kwak-motion/lab`을 통과한 뒤 `npm run ingest:spark:preflight --workspace @kwak-motion/lab`으로 읽기 전용 결과를 확인합니다. 같은 세 환경 변수를 설정하고 `npm run ingest:spark:live --workspace @kwak-motion/lab -- --remote-checkpoint`를 실행하면 `CodePen/Spark` 후보를 제출합니다. 예약 작업은 `.github/workflows/spark-ingestion.yml`에서 실행하며 후보 등록과 공개는 별개입니다.

Cloudflare 사용량은 `Cloudflare daily usage` workflow 또는 `npm run sync:cloudflare-usage`로 동기화합니다. Worker 요청 수와 D1 읽기·쓰기 행 수를 GraphQL Analytics에서 읽고 HMAC 인증 API를 통해 `daily_metrics`에 저장합니다. 필요한 변수와 비밀값은 [`docs/RUNBOOK.md`](docs/RUNBOOK.md)에 정리되어 있습니다.

### 7. Playwright E2E 실행

처음 한 번 Playwright용 Chromium을 설치합니다.

```bash
npx playwright install chromium
```

설치 후 다음 명령을 실행합니다.

```bash
npm run test:e2e
```

E2E 하네스는 Cloudflare 개발 서버를 자동으로 시작하고 테스트가 끝나면 종료합니다. 현재 실제 브라우저에서 다음 항목을 확인합니다.

- Vue 첫 화면 렌더링
- Worker의 `/api/v1/health` 응답
- 공개 Explore 검색·필터·Preview 회귀
- owner Candidate Inbox와 실제 CodePen Preview 확인
- 관리자 API의 인증 차단
- 상세 출처와 실제 CodePen 실행
- Saved·나중에 연습의 브라우저 재시작 복원
- Sections, URL 제보, 테마 복원과 404 noindex
- 자유 연습의 브라우저 저장·격리 실행·CodePen 내보내기와 자체 제작 Kit 10건의 실행

기본 E2E는 Chromium을 사용합니다. 연습 화면의 Firefox·WebKit 검증을 추가로 실행하려면 브라우저를 설치한 뒤 PowerShell에서 다음을 실행합니다.

```powershell
npx playwright install firefox webkit
$env:KWAK_CROSS_BROWSER = "1"
node apps/lab/tests/e2e/run.mjs --project=firefox --project=webkit
```

Windows에 설치된 Chrome을 직접 사용하려면 PowerShell에서 실행 경로를 지정할 수 있습니다.

```powershell
$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
npm run test:e2e
```

### 8. 자주 발생하는 실행 문제

#### Node 버전 오류

Vite 또는 Vue가 Node 버전을 지원하지 않는다는 메시지가 나오면 `node --version`을 확인하고 Node 24.12 이상으로 전환합니다.

#### 5173 포트가 이미 사용 중인 경우

기존 `npm run dev` 프로세스를 종료한 뒤 다시 실행합니다. E2E 테스트는 5173 포트를 고정으로 사용하므로 같은 포트의 개발 서버가 남아 있으면 시작하지 못합니다.

#### Playwright 브라우저가 없다는 오류

```bash
npx playwright install chromium
```

위 명령으로 브라우저를 설치하거나 `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`에 로컬 Chrome 경로를 지정합니다.

## 설계 문서

- [프로젝트 진행 상황과 남은 작업](docs/PROJECT_STATUS.md)
- [Motion Lab 소개](docs/MOTION_LAB.md)
- [리뉴얼 제품 설계서](docs/RENEWAL_PRODUCT_SPEC.md)
- [결정 기록](docs/DECISIONS.md)
- [개념 아키텍처](docs/ARCHITECTURE.md)
- [개념 데이터 모델](docs/DATA_MODEL.md)
- [콘텐츠 스키마 계약](docs/CONTENT_SCHEMA.md)
- [사용자 경험 상세 명세](docs/UX_SPEC.md)
- [Phase 1 무료 운영 기술 설계](docs/PHASE1_TECHNICAL_DESIGN.md)
- [Phase 1 API 계약](docs/API_CONTRACT.md)
- [Phase 1 D1 스키마 설계](docs/D1_SCHEMA.md)
- [관리자 검수 화면 명세](docs/ADMIN_REVIEW_SPEC.md)
- [WSSS 수집 파이프라인 명세](docs/WSSS_INGESTION_SPEC.md)
- [다중 출처 탐색 확대 계획](docs/DISCOVERY_EXPANSION_PLAN.md)
- [디자인 시스템](docs/DESIGN_SYSTEM.md)
- [Phase 1 공개 화면 명세](docs/PUBLIC_SCREEN_SPEC.md)
- [Phase 1 실행 계획](docs/PHASE1_EXECUTION_PLAN.md)
- [Phase 2 자유 연습 상세 설계](docs/PHASE2_PRACTICE_SPEC.md)
- [Phase 2 실행 계획과 완료 기준](docs/PHASE2_EXECUTION_PLAN.md)
- [Phase 2 Preview 위협 모델](docs/PHASE2_PREVIEW_THREAT_MODEL.md)
- [Phase 2 Practice 운영 점검·중지 절차](docs/PHASE2_OPERATIONS.md)
- [WP0 구현 결과](docs/evidence/WP0_REPORT.md)
- [WP1 구현 결과](docs/evidence/WP1_REPORT.md)
- [WP2 구현 결과](docs/evidence/WP2_REPORT.md)
- [WP3 구현 결과](docs/evidence/WP3_REPORT.md)
- [WP4 구현 결과](docs/evidence/WP4_REPORT.md)
- [WP5 구현 결과](docs/evidence/WP5_REPORT.md)
- [WP6 구현 결과](docs/evidence/WP6_REPORT.md)
- [품질 게이트](docs/QUALITY_GATES.md)
- [Phase 1 완료 기준](docs/PHASE1_ACCEPTANCE.md)
- [하네스 확장 로드맵](docs/HARNESS_ROADMAP.md)

제품 요구사항과 주요 결정은 구현 과정에서도 위 문서를 기준으로 관리합니다.

## 콘텐츠 및 출처

- 일반적인 모션 패턴을 새 코드와 샘플 에셋으로 제작한 예제는 Kwak Motion Lab 콘텐츠로 표시합니다.
- 기존 CodePen을 실행하거나 공개 Pen의 코드를 활용하는 경우 원작자, 원본 Pen과 적용 라이선스를 표시합니다.
- 자동화 과정에서 확인한 원본과 발견 경로는 중복 방지와 감사 추적을 위해 내부에 보관합니다.

## License

프로젝트 자체 코드의 라이선스는 아직 정하지 않았습니다. 외부 CodePen과 에셋에는 각 원본의 라이선스가 적용됩니다.

### 검증된 예제의 자체 실행

카드에 `자체 실행`이 표시된 예제는 미리보기 모달과 상세보기에서 내부 스냅샷을 실행합니다. 원본 CodePen은 외부 편집·공유 링크로 유지합니다. 아직 비교 검증을 통과하지 않은 예제는 CodePen으로 실행합니다. 파일럿 결과·재현 명령·확대 조건은 [자체 실행 파일럿](docs/SELF_HOSTED_PILOT.md)을 참고하세요.

2026-12-03부터 [전체 공개 예제 전환](docs/SELF_HOSTED_EXPANSION.md)을 진행합니다. `node apps/lab/scripts/self-hosted-catalog.mjs inventory`로 전체 목록을 조사하고, Raw URL은 `acquire`, 공개 구형 컴파일 문서는 `acquire-legacy`로 확보합니다. `audit`, `dependencies`, `stage` 이후 별도 터미널의 `serve`를 유지한 채 `verify`, `summarize`, `publish` 순서로 검증된 버전만 추가합니다. 최신 확보·검증·보류 수는 [전체 대응 보고서](docs/evidence/SELF_HOSTED_CATALOG_STATUS.json)를 기준으로 확인합니다. 원본 확보·실행 통과·화면 비교 통과·운영 반영 수를 구분하며 기존 파일럿 증거와 마지막 정상 실행 버전을 유지합니다.

### 수집한 예제의 자체 실행 자동 공개

신규 CodePen은 수집 즉시 공개하지 않고 코드 확보·PC/모바일 반복 비교·배포 검증을 마친 뒤 공개합니다. GitHub Actions `Automatic self-hosted conversion`과 CI 내부 `publish-self-hosted` 작업이 연결되며, 별도 `Publish self-hosted examples`는 복구용으로 사용합니다. 관리자 **자체 실행 자동 변환**에서 대기·보류 사유·공개 상태를 확인할 수 있습니다. 접근 제한이나 미지원 의존성은 보류로 남깁니다. 기존 공개 예제는 검증된 버전으로 교체할 때까지 유지합니다.

운영 명령, 상태 계약과 실패 복구는 [자동 자체 실행 공개](docs/AUTOMATIC_SELF_HOSTING.md)를 참고하세요.
