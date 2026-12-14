---
name: source-ingestion
description: WSSS 등 지정 출처에서 CodePen 후보를 수집하거나 parser, canonicalization, provenance, deduplication과 checkpoint를 변경할 때 적용한다.
---

# Source Ingestion

지정 출처를 CodePen 발견 경로로만 사용하고, 재실행 가능한 Candidate 입력과 실패 증거를 만든다.

## 자체 실행 파일럿 (2026-11-18 소유자 승인)

- 2026-12-03 소유자가 전체 공개 예제로 확대하도록 명시했다. 전체 범위는 `docs/SELF_HOSTED_EXPANSION.md`와 D-078을 따른다. 기존 파일럿 기록은 보존하고 전체 목록·확보·실행·배포 증거를 별도 파일에 기록한다. 범위 확대는 403·429 재시도나 검증 게이트 완화를 허용하는 결정이 아니다.

- 2026-12-04 소유자가 기존 실패 항목의 재확보를 명시했다. 이 새 실행의 공개 응답 사전 확인과 구형 `cdpn.io` 컴파일 문서 확보는 D-079를 따른다. `srcdoc`과 canonical ID를 검증하며 실제 코드 대신 로그인·리디렉션 안내를 확보 성공으로 처리하지 않는다. 정상 동작하는 공개 편집기에서 확인한 주소만 사용하고, 새 403·429에서는 중단한다.

- 소유자가 기존 예제 20~30개의 원본 코드·의존성을 확보해 자체 실행을 검증하도록 요청했다. 이 파일럿의 코드 확보에는 아래 발견 수집 절차 4번의 CodePen 코드 요청 금지를 적용하지 않는다.
- 범위와 완료 기준은 `docs/SELF_HOSTED_PILOT.md`를 따른다. 제작자·원본 링크·실제 코드 라이선스를 패키지에 보관한다.
- 403·429에서는 자동 요청을 중지하고 확보 실패를 기록한다. 정상 Export로 확보한 소스는 파일럿 검증기에 입력할 수 있다.
- 새 공개 편집기의 `Build Output`에서 실제 파일을 열고 현재 WebMCP 읽기 도구가 반환한 `PenVersionDistFile` 식별자로 컴파일 코드를 확보할 수 있다. ID를 추측하거나 원본 Pen을 수정하지 않는다. 편집 파일과 빌드 파일을 별도로 보관하고 파일 해시·Pen 신원·importmap을 확인한다. 파일 확보만으로 실제 원본 PC/모바일 화면 비교를 통과한 것으로 처리하지 않는다.
- 예제 선정, 원본 코드 확보, 런타임 통과, 원본 화면 비교 통과를 별도로 기록한다. 내부 Practice Kit이나 생성한 테스트 코드를 원본 코드 확보 성공으로 집계하지 않는다.

## 필수 순서

1. `docs/WSSS_INGESTION_SPEC.md`와 현재 robots 정책을 확인한다.
2. 실제 요청 전에 `npm run test:ingestion`으로 최소 HTML fixture와 parser 계약을 통과시킨다.
3. 수집 URL은 허용한 출처 host의 카테고리 목록과 숫자 게시물 경로로 제한한다.
4. ZIP, 이미지, 첨부 파일과 CodePen 페이지 또는 코드는 요청하지 않는다.
5. 목록에서 게시물 URL을 찾고 상세에서 모든 CodePen 링크를 보존한다.
6. CodePen URL을 `https://codepen.io/{creator}/pen/{penId}`로 정규화하고 `creator/penId`를 중복 키로 사용한다.
7. WSSS 발견 URL과 canonical CodePen URL을 별도 provenance로 유지한다.
8. API 저장이 확인된 항목까지만 checkpoint를 전진한다.

## 중지 조건

- fixture 실패 상태에서는 실제 출처를 요청하지 않는다.
- robots 비허용, 403 또는 429는 즉시 중지하고 같은 실행에서 재시도하지 않는다.
- 5xx와 timeout은 5초, 20초 후 최대 두 번만 재시도한다.
- 구조 오류가 5개 또는 처리 항목의 10%를 넘으면 `ARTICLE_STRUCTURE_CHANGED`로 중지한다.
- 원인을 기록하지 않은 빈 성공을 만들지 않는다.

## 검증 명령

```bash
npm run test:ingestion --workspace @kwak-motion/lab
npm run ingest:wsss:fixture --workspace @kwak-motion/lab
```

실제 수동 실행은 fixture 검증 후 GitHub Actions의 `WSSS ingestion` workflow에서 수행한다.

## FreeFrontend 발견 경로

- `docs/DISCOVERY_EXPANSION_PLAN.md`의 여섯 공개 목록만 읽는다. robots를 매 실행 확인하고 403·429에서 중지한다.
- 목록의 `data-stash-source`에서 원본 CodePen URL, `data-stash-title`에서 제목, `data-stash-url`에서 발견 글 URL만 추출한다. 원본 코드·이미지·첨부 파일은 내려받지 않는다.
- `FreeFrontend/<분류>` checkpoint를 별도로 관리하고, API가 저장한 external ID만 완료 처리한다.
- 카테고리와 제목은 미확정 태그 제안이다. 특히 Hero는 실행 화면을 확인하기 전까지 확정하지 않는다.
- `npm run ingest:freefrontend:fixture --workspace @kwak-motion/lab`과 `npm run test:ingestion`을 통과한 뒤 `--preflight-live --page <허용된 slug>`로 읽기 전용 확인을 한다. GitHub runner에서 HTTP 403을 반환해 자동 등록은 중지했다. 접근이 허용되기 전까지 재시도하거나 실행 위치를 바꾸지 않는다.

## The Animated Web 발견 경로

- 공개 `/collection/codepen/` 목록과 robots만 읽고 개별 CodePen URL, 제목, `/inspiration/{slug}/` 발견 경로만 후보화한다. 목록의 이미지·영상·원본 코드는 가져오지 않는다.
- `full`, `details` 링크는 `pen` canonical URL로 정규화한다. 출처·제목에서 추론한 태그는 미확정으로 둔다.
- fixture와 `npm run test:ingestion`을 통과한 뒤 `npm run ingest:animatedweb:preflight --workspace @kwak-motion/lab`로 실제 카드 구조를 읽기 전용 확인한다. 403·429에서는 즉시 멈춘다.

## CodeMyUI 발견 경로

- 공개 WordPress API의 게시물 100개 단위, 최대 15페이지만 읽는다. robots를 확인하고 요청 간 1초를 둔다. 403·429는 즉시 중지한다.
- 원본 Pen ID와 제작자가 함께 있는 `codepen` 임베드만 수집한다. Pen 없는 글은 별도 제외 수로 기록하고, 구조가 잘못된 글이 5개 또는 10%를 초과하면 중지한다.
- 글 본문은 파싱 중에만 사용하고 저장하지 않는다. 출처 글 URL·제목·원본 CodePen URL만 후보에 넣는다. Section 태그는 미확정 제안이다.
- 공개 WordPress `tags` ID에서 Section을 추가 추론할 수 있지만 `confirmed=0`으로 둔다. 기존 후보 보강은 수동 workflow의 `refresh_tags`로만 수행하며, 기본 예약 실행은 checkpoint를 따라 완료 글을 건너뛴다.

## 자체 실행 보류 항목의 재검증

- 영상·JavaScript 애니메이션의 캡처 시점 차이를 코드 오류와 구분한다. 자동 반복·음소거 영상은 원본과 내부 실행 모두 2.5초·3초의 실제 영상 프레임으로 맞춘다. seek 완료·디코딩 준비·영상 길이·실제 시점을 기록하며 실패를 빈 영상으로 처리하지 않는다.
- 프레임 생략이 비교를 왜곡하는 예제에는 양쪽 모두 `VERIFY_CLOCK_MODE=frame-stepped`로 검증한다. 항목별 120초 제한·오류 0·픽셀 차이 5%는 유지한다. 고부하로 완료하지 못하면 검증 실패로 남긴다.
- 새 캡처 방식으로 통과한 항목은 `node apps/lab/scripts/self-hosted-catalog.mjs repeat`로 동일 버전·아티팩트·시계 방식에서 다시 검사한다. 두 실행이 모두 통과한 증거만 `repeatValidation`에 기록한다. `summarize` 후 `publish`하며 첫 통과와 재실행 실패를 섞어 성공으로 만들지 않는다.
- `capture-font-vendors.mjs capture`는 원본 코드가 선언한 제한된 CDN 라이브러리만 대상으로 한다. 고정 버전 URL, package.json의 이름·버전·MIT, 실제 LICENSE 파일과 SHA-256을 확인한다. 내부 폰트가 있는 CSS를 같은 패키지의 선언된 경로에서 읽을 수 있다. 원본 파일 서명이 일치할 때만 스냅샷에 합친다.
- 라이선스·패키지 메타데이터·원본 라이브러리·폰트 바이트를 보존하고 공개 패키지에 저작권 고지를 포함한다. data: 폰트, unsafe-eval, allow-same-origin을 허용해 오류를 감추지 않는다. 출처·버전·라이선스가 불확실하면 보류한다.
- 실제 출처 요청 전에 수집 fixture를 통과시킨다. 새 403·429에서는 중지하며 인증 정보나 다른 실행 위치를 이용해 우회하지 않는다. 반복 검사 증거는 `SELF_HOSTED_CATALOG_REPEAT_VALIDATION.json`, 외부 폰트 수선 입력은 `SELF_HOSTED_FONT_VENDOR_REPAIRS.json`에 남긴다.

## 재구성 실행 전환 · D-080

- 원본이 끝내 복구되지 않는 예제는 소유자의 2026-12-08 승인에 따라 별도 재구성 패키지로 검증한다. 기존 확보 코드의 수정과 새 저작을 구분하고 원본 비교 성공 수에 포함하지 않는다.
- `self-hosted-catalog.mjs reconstruct:stage / reconstruct:serve / reconstruct:verify / reconstruct:repeat / reconstruct:publish`는 별도 stage·검증 보고서·공개 카탈로그를 사용한다.
- `QUALITY_GATES.md` 9절을 따른다. 원본 파일 해시·라이선스와 수정 근거를 보존하고 무관한 템플릿을 원본의 대체 성공으로 집계하지 않는다.
- 기존 원본 복구·비교 결과를 덮어쓰지 않는다. 재구성 공개에는 `재구성 예제` 표시와 원본 화면 미검증 안내를 유지한다.

## 일간 RSS 발견 · D-084 (2026-12-09)

- Spark는 소개된 모든 유효 Pen을 발견한다. 완료한 호라도 현재 Pen 목록을 다시 대조하고 API가 저장한 external ID만 건너뛴다. 키워드가 없다는 이유로 후보를 버리지 않는다.
- Editorial 수집은 `CodePen Blog /feed/`와 `CSS-Tricks /feed/` 및 그 피드에 실제 실린 동일 출처 기사만 읽는다. 고정 경로 allowlist·robots 검사, 요청 간격, 기사별 checkpoint·부분 실패를 지킨다. 코드·에셋·CodePen 페이지는 발견 수집에서 요청하지 않는다.
- 새 출처의 fixture/API 계약 검사 후 `npm run ingest:editorial:preflight --workspace @kwak-motion/lab -- --source codepenblog` 또는 CLI `--source csstricks --preflight-live`로 쓰기 없이 확인한다. 실제 등록은 배포 확인 후 `Editorial RSS ingestion` workflow에서 수행한다.
- Codrops는 2026-12-09 첫 기사 접근에서 `SOURCE_RATE_LIMITED`로 중지됐다. config의 `automationDisabledReason`을 유지하고 공식 접근 허용 근거가 생기기 전에는 live/preflight·다른 위치 요청을 하지 않는다. 차단된 출처가 없는 것처럼 신규 0건 성공으로 기록하지 않는다.

## 신규 자동 자체 실행 공개 · D-085

- 신규 발견은 analyzing Candidate/draft Entry로 저장한다. accepted를 공개 수로 보고하지 않는다. 기존 102개 bootstrap의 공개 유지 예외는 D-090으로 종료됐다. 검증된 자체 실행 53개만 공개하고 고정 목록의 미검증 48개는 draft, 빈 템플릿 1개는 unpublished를 유지한다. 기존 원본 링크·실패 증거를 보존하며 기본 제목·빈 코드·미검증 상태로 재공개하지 않는다.
- `AUTOMATIC_SELF_HOSTING.md`의 claim → acquire → package → 4회 원본 비교 → Git/CI → 배포 바이트 확인 → publish 순서를 따른다. 코드 확보·검증·배포·공개는 별도 상태다.
- 공식 raw 문서가 유료 안내로 redirect되거나 403/429이면 held로 끝내고 다른 endpoint/인증/실행 위치로 대체하지 않는다. 원문·source SHA·MIT·변환 구간을 보존한다. 미지원 외부 의존성과 정적/입력 전용 의미 검증 필요는 실패 코드로 남긴다.
- 자동 패키지는 opaque allow-scripts와 외부 실행 요청 0을 유지한다. 신규 공개는 한 번에 한 항목·전체 40파일 상한으로 배포된 ASSETS 바이트를 확인한다. ready만으로 공개하거나 bot push를 CI 성공으로 취급하지 않는다.
- 원문 작업 폴더·leaseToken·HMAC·GitHub 토큰은 Git/Actions artifact에 넣지 않는다. 안전한 report.json과 출처 결합된 공개 증거만 남긴다.

D-087부터 검토한 정적·입력형은 정확한 sourceSignature·canonical·동결 행위 프로필에 맞는 실제 의미 검사와 PC/모바일 반복 원본 비교로 전환할 수 있다. 정적을 자동 애니메이션 통과로 기록하거나 입력 변화만으로 공개하지 않는다. `example-validation` Skill과 `QUALITY_GATES.md`의 추가 캡처·표시·출처 결합 기준을 따른다.

D-089부터 구형 짧은 ID의 공개 srcdoc 확보도 자동 경로에 연결한다. 유일한 result-iframe·동일 Pen ID·실제 canonical/작성자를 검증하고 원본 wrapper/저작 바이트를 따로 보존한다. `anon`은 작성자 확인의 입력일 뿐 다른 ID를 허용하지 않는다. 실제 원본 frame과 반복 비교하고 코드 확보·포장·검증·공개 수를 각각 보고한다. 404/접근 차단 뒤의 대체 경로나 UUID 추측은 허용하지 않는다. 검토한 slug/canonical 목록(초기 7개·첫 RSS 예약 추가 3개)의 과거 미지원 보류만 정책당 한 번 재검사하며 외부 의존성 검사는 유지한다.
