# 수집부터 자체 실행 공개까지 · D-085

2026-12-09 소유자 요청에 따라 신규 CodePen은 발견만으로 공개하지 않는다. 이 문서가 D-071/D-084의 신규 즉시 공개 규칙을 대체한다. 당시 공개 3,111개 중 신규 102개를 원본 연결을 유지하며 자체 실행으로 교체하는 예외를 두었으나, **D-090이 미검증 공개 예외를 종료했다.** 원본 비교/재구성 카탈로그 3,009개는 보존하고, 신규 102개 중 자체 실행 53개만 공개한다. 미확보·미검증 48개는 정확한 고정 목록으로 draft 복귀했고 빈 템플릿 1개는 unpublished다. 2026-12-15 오전 대조의 공개 수는 3,062개·이후 유입 draft16이었다. [오전 운영 대조](evidence/DAILY_INGESTION_2026-12-15.md).

**2026-12-15 저녁 실제 신규 공개:** 예정 이후 미시작 회차를 한 번씩 수동 보완해 신규 후보4를 저장했고, 그중 `Grackles at Dawn`은 claim·코드 확보·PC/모바일 4회 원본 비교·CI 배포·CI 내부 공개를 거쳐 운영에서 신규 자체 실행 공개1을 확인했다. 준비 기준은 aec43d05, 생성/실제 배포는1875bfc9, runtime은 f02e24f90246735645f8이다. 현재 공개3,063·이후 유입 누계20 중 공개1/draft19이며 D-090 보류48은 별도다. [배포/공개/운영 SHA 증거](evidence/DAILY_INGESTION_2026-12-15_EVENING.md). 수동 수집 보완을 예약 정시 실행 복구로 표시하지 않는다.

**2026-12-16 관측:** 이전 보고 뒤 CSS-Tricks 신규7은 코드 확보까지 성공했으나 중첩 문서 미지원으로 포장/원본 비교/공개0, draft 유지다. 공개3,063·이후 유입27 중 공개1/draft26이며 D-090 보류48은 별도다. 당일 오전 예정 이후 미시작을 확인해 Spark/RSS를 한 번씩 수동 보완했고 모두 정상 실행·신규0이었다. 수동 보완을 예약 복구로 세지 않는다. [일간 증거](evidence/DAILY_INGESTION_2026-12-16.md).

## 실행 순서

2026-12-17 점검에서 RSS 신규1은 claim1·원문 접근 조건 보류1·코드 확보/원본 비교/신규 공개0이었다. 공개3,063·이후 유입28 중 공개1/draft27이다. 전날 CSS-Tricks 중단이 `tee` 때문에 Actions 성공으로 숨겨진 문제를 고쳤으며, 해당 회차는 정상0건으로 집계하지 않는다. [수집 오류 전파 수정과 운영 증거](evidence/DAILY_INGESTION_2026-12-17.md).

1. WSSS·Spark·Editorial 등 발견기가 canonical·제작자·출처를 저장한다. 신규 Candidate는 `analyzing`, Entry는 `draft`, `runtime_verified=0`이며 `selfHosting.required=true,state=queued`다. 수집 accepted는 공개 수가 아니다.
2. `Automatic self-hosted conversion`은 수집 완료 후 또는 매일 11:41 KST에 실행된다. 실행당 기본 20개, 최대 50개를 검사하며 5개씩 2시간 lease를 원자적으로 받는다. 같은 실행의 실패 항목을 즉시 반복하지 않는다.
3. 공식 공개 컴파일 문서와 실제 선언된 같은 출처 파일을 확보하고 파일별 SHA·제작자·MIT 근거를 보관한다. 공개 문서가 유료 안내로 redirect되거나 403/429를 반환하면 보류한다. 다른 경로·인증·실행 위치로 우회하지 않는다. 현재 자동 포장기는 패키지 전체 40파일·10MiB를 상한으로 하고 외부 실행 의존성과 지원하지 않는 구문을 이유별로 보류한다. D-089부터 구형 짧은 ID도 아래 공개 srcdoc 경로로 확보한다. 미사용 importmap은 실제 코드 그래프가 사용하지 않음을 확인한 경우에만 제거한다.
4. 원본 파일과 변환 구간을 결합한 패키지를 `sandbox=allow-scripts`, 외부 실행 요청 0인 환경에서 검사한다. PC 1280×800·모바일 390×844를 각각 새로 2회 실행한다. 원본 응답 SHA, 실제 자동 움직임, 비어 있지 않은 화면, 오류·불필요한 overflow 0, 3개 시점 원본 화면 차이 5% 이하를 모두 요구한다. 정적/입력 전용 예제는 임의 클릭의 변화만으로 통과시키지 않는다. 화면 비교 원본은 확보용 Raw File이 아니라 프로젝트가 확인한 공식 codepen.dev 실행 문서다. 동일 Pen UUID와 원문 파일 SHA를 결합하고 계정·앱 데이터가 없는 새 context에서 직접 확인한다. 공식 공식 iframe 실행은 head의 SDK 1노드, 독립 문서는 SDK·OG 2개·Twitter 카드·favicon의 정확한 5노드만 각각 별도 신원 비교 정책으로 제외할 수 있다. 두 형식을 임의의 부분 집합으로 혼합하지 않는다. 그 외 HTML 전체는 확보 원문 SHA와 일치해야 하며 실제 응답 SHA, 정규화 SHA, 삽입 노드와 SDK 응답 SHA를 따로 기록한다. CSS/JS는 실제 응답 SHA의 완전 일치를 요구한다. 실제 원본 응답·헤더를 바꾸거나 로컬 사본을 원본으로 대신하지 않는다. 내부 실행의 opaque iframe 정책은 유지한다.
5. 준비 작업이 실제 24개 비교 PNG의 SHA·크기·CRC와 원본/내부 실행 결과를 검사한다. 비교 PNG는 Git 무시 stage에만 두고 업로드하지 않는다. 통과 실행 파일·제품용 자체 썸네일·캡처 해시/크기/격리/비교 결과를 담은 증거 JSON만 Git에 넣는다. 원문 작업 폴더·lease·토큰도 업로드하지 않는다. CI 정적 감사는 코드/증거/제품 썸네일의 실제 바이트와 24개 비교 캡처의 메타데이터·출처 결합을 대조하며, CI가 비공개 비교 PNG 바이트를 다시 검사한 것으로 주장하지 않는다. bot push는 CI를 자동 유발하지 않으므로 `ci.yml`을 명시적으로 dispatch한다.
6. 보고 `ready`는 배포 준비 상태일 뿐 공개가 아니다. CI가 Preview와 Production을 배포하고, CI 내부 `publish-self-hosted` job이 같은 commit 계보·배포 카탈로그·모든 ASSETS 바이트 SHA를 확인한 뒤에만 공개한다. 새 Entry는 `published/runtime_verified=1`, 기존 Entry는 공개 시각을 유지한다.
7. 공개 API와 `/runtime/`은 DB의 `state=published`와 정확한 버전이 맞아야 자동 카탈로그를 선택한다. 파일만 먼저 배포되거나 ready가 남았어도 노출하지 않는다. 삭제/공개 중지·원본 변경·관리자 편집은 오래된 증거를 무효화한다. CodePen 원본 링크는 계속 제공한다.

D-086부터 6번 공개 transaction에 [코드 기반 분류·기본 제목 보강](CODE_CLASSIFICATION.md)을 함께 저장한다. 실제 배포 바이트를 검사한 코드만 분석하며 구조 추론과 원본 화면 비교를 별도 근거로 기록한다.

## 정적·입력형 예제 검수 · D-087

자동 움직임 검사는 애니메이션 예제의 기본 기준이다. 2026-12-10 검수한 정적 CSS 7개와 입력형 예제에는 canonical·원본 sourceSignature가 모두 일치하는 개별 프로필을 적용한다. 프로필의 관찰만으로 공개하지 않는다. 기존 원본 응답 신원 검사·격리·PC/모바일 각 2회·오류/외부 실행 요청/불필요한 넘침 0과 timed 캡처 24개 검사는 유지한다. 입력형은 같은 행위 체크포인트의 추가 PNG 전체를 원본과 대조하며 실제 출력·이동·복귀 검사를 요구한다. 추가 캡처도 SHA·CRC·viewport를 확인하고 비교 이미지는 private stage에만 보관한다.

정적 통과는 `displayKind: static`, 입력형은 `interactive`로 기록한다. 정적 예제를 자동 움직임 통과 수로 집계하지 않는다. 표시 종류는 서명과 일치한 검증 프로필에서만 결정하며 카드·모달·상세·연습에 `정적 예제` 표시를 전달한다. 기존 동결 증거는 수정하지 않는다.

`reviewedSelfHostingPolicies.json`은 실제 수선한 의미 검사 대상의 slug/canonical allowlist다. claim은 기존 `SNAPSHOT_NATIVE_PROOF_REQUIRED`, `SNAPSHOT_EMPTY_RENDER`, `SNAPSHOT_UNSAFE_HTML` 보류만 `D087-native-static-v1` 정책당 한 번 재검사한다. 직전 실행·실패 코드를 metadata에 보존하며 CAS와 새 lease를 요구한다. 접근 제한·유료 안내·알 수 없는 redirect·별 0px 렌더 사례는 이 재시도 목록에서 제외한다.

공식 `og:title` 6노드/두 구간 삽입 차이를 실제 응답으로 확인한 large-card와 marquee 두 canonical은 같은 제한된 정책에서 `SNAPSHOT_REFERENCE_BYTES_CHANGED`도 재검사한다. 다른 원문 변경 사례를 재시도하는 일반 예외가 아니다. 실제 원문 전체 SHA가 달라지면 계속 거절한다. 검수한 코드의 분류·제목은 `reviewedCodeMetadata.ts`의 정확한 원문 서명과 canonical이 일치할 때만 추가하며 관리자·확정 분류와 의미 있는 기존 제목은 보존한다.

프로필 모듈은 공개 증거 생성 후 v1으로 동결한다. 새 기능·프로필은 별도 v2 모듈과 검증 경로를 추가하고 기존 v1 모듈·판정·증거 해시를 보존한다. 기존 proof의 모듈 SHA를 현재 값으로 덮어쓰지 않는다.

v2의 `reviewedSelfHostingPoliciesV2.json`은 pointer 확대/드래그 예제와 Roboto 메일 두 canonical만 추가한다. 정확한 vendoring·네이티브 행위/정적 의미 검수를 마쳤으므로 외부 의존성·입력 검수 보류와 pointer의 bare module 보류를 `D087-native-static-v2`당 한 번 재검사한다. 원본 sourceSignature와 동결 프로필 SHA 검사는 계속 요구한다. Sora·Mermaid 폰트 변경 보류와 접근 제한·유료 안내·redirect는 여기에 포함하지 않는다.

Sora·Mermaid의 별도 고정 폰트 정적 재구성은 D-088과 `QUALITY_GATES.md`를 따른다. 원본 비교의 폰트 바이트 불일치는 유지하고 새 재구성 버전의 렌더·반응형 검수를 별도 기록한다. 준비/배포/공개와 원본 비교/재구성 수를 합쳐 보고하지 않는다.

정적 재구성은 `adapted-static-release.mjs stage / validate / release / check / publish`를 사용한다. `check`는 공개 파일을 쓰지 않으며 실제 private PNG·출처·라이선스·파일을 재감사한다. `publish`도 두 예제의 모든 검사를 먼저 통과한 뒤 기존 카탈로그를 보존하여 파일을 병합한다. 원본 모션 보고서에 활동 성공을 넣지 않는다. 별도 `SELF_HOSTED_ADAPTED_STATIC_RELEASE.json`과 `evidence/adapted-static/`의 공개 projection을 검수한다. 공개 projection은 private PNG 경로를 안전한 파일명으로 바꾸며 원래 준비 증거 SHA를 보존한다. CI는 모든 공개 파일과 캡처 메타데이터를 검사하고 private PNG 바이트를 읽었다고 주장하지 않는다.

전체 재구성 발행도 마지막 정상 카탈로그를 병합 보존한다. 모션 검수 경로 밖에서 별도로 통과한 정적 버전을 모션 재준비만으로 삭제하거나 실패 버전으로 덮어쓰지 않는다. release 계약 검사는 모션 보고서와 정적 보고서의 합집합을 실제 배포 카탈로그·파일 전체와 대조한다.

독립 검증 증거가 이미 기록한 v7 물결 검수 모듈은 LF·전체 파일 SHA를 동결한다. 이 파일은 원문·배포 코드와 마찬가지로 formatter의 자동 재작성에서 제외하고 실제 모듈 SHA·원문 서명·native 증거 감사와 lint는 유지한다. 형식 정리를 이유로 기존 기능 검수의 해시를 새 값으로 덮어쓰지 않는다.

승인된 빈 템플릿 비공개는 수동 workflow 입력 `apply_reviewed_disposition=true`에서만 수행한다. 서명 요청은 고정 `D087-empty-template-v1`만 지정할 수 있으며 원문 파일 3개를 다시 대조한 뒤 이력과 함께 soft unpublish한다. Entry/Source는 삭제하지 않는다. 원문이 달라지거나 접근이 제한되면 운영 상태를 바꾸지 않는다.

이미 검증한 재구성 묶음은 `SELF_HOSTED_PUBLISH_SLUGS=<쉼표로 구분한 slug>`와 `self-hosted-catalog.mjs reconstruct:publish`로 선택 발행할 수 있다. 요청한 모든 slug의 완료·반복·버전·아티팩트·실제 파일 검사는 그대로 요구하며 기존 카탈로그를 병합 보존한다. launcher가 전체 범위를 설정한다. 하위 prepare 스크립트로 직접 재구성을 발행할 때 전체 범위가 없으면 pilot 목록으로 잘못 재생성하지 않고 시작 전에 중지한다.

## 상태와 실패

| 상태      | 의미                                   | 공개 여부   |
| --------- | -------------------------------------- | ----------- |
| queued    | 코드 변환 대기                         | 신규 비공개 |
| leased    | 확보·실행 검증 중                      | 신규 비공개 |
| ready     | 검증 통과, 배포/공개 확인 대기         | 신규 비공개 |
| published | 배포된 검증 버전 공개                  | 공개        |
| retryable | 네트워크/일시 실행 실패                | 신규 비공개 |
| blocked   | 접근 제한·미지원 의존성·의미 검증 필요 | 신규 비공개 |

기존 공개 예제는 위 변환 상태와 무관하게 기존 연결을 유지하다가 `published`에서 교체한다. 실패 코드는 관리자 **자체 실행 자동 변환**에서 확인한다. 새로고침은 수동이며 상태 조회가 코드를 실행하거나 공개하지 않는다. 무료 사용량 90% 보호 시 claim/bootstrap/publish를 중지하며 이미 받은 lease의 실패 보고는 허용한다.

`publicationProof.commit`은 파일 생성 전 준비 기준 commit이다. 생성 파일을 담은 실제 배포 commit과 구분하고 publisher는 전자가 후자의 ancestor인지 검사한다. 동일 문서에 자기 자신의 Git commit을 넣는 식의 순환 증거를 만들지 않는다.

## 운영 명령

### 구형 공개 결과 문서 · D-089

`automatic-legacy-source.mjs`는 확인한 `cdpn.io/{creator}/fullpage/{shortId}?anon=true&view=` 문서의 유일한 result-iframe과 정확한 srcdoc를 읽는다. 요청한 Pen ID·canonical·실제 작성자를 검증하고 wrapper/저작 HTML SHA를 분리한다. `anon` 링크는 응답에서 실제 작성자를 확인할 수 있지만 Pen ID를 바꾸지는 못한다. 작성자 정보는 source manifest·MIT 고지에 보존한다. 다른 host로 이동하거나 UUID를 추측하지 않는다.

원본 browser 검사는 실제 공개 wrapper를 로드하고 그 안의 실제 srcdoc frame을 비교한다. 저장한 HTML을 원본으로 실행하지 않는다. private wrapper SHA는 확보 당시 기록이며, 이후 원본 응답은 wrapper의 동적 바이트 대신 저작 srcdoc 전체 SHA·canonical·실제 frame SHA를 다시 결합한다. 기존 viewport·독립 재시작·움직임/동결 의미 프로필·픽셀 비교·에셋 SHA 조건은 유지한다. 고정 host/경로/속성에 맞는 플랫폼 runtime/favicon의 제거 구간만 별도로 감사한다.

자동 결과의 `counts.sourceAcquired`는 정상 원본 HTML 또는 srcdoc 확보 수, `counts.packaged`는 완전한 실행 패키지 생성 수다. 외부 의존성 때문에 포장하지 못한 경우에도 원본 확보와 포장 보류를 구분한다. 이 두 수는 원본 비교 통과·prepared·ready·published와 다르다. `acquisitionDiagnostic`은 원문/포장 단계·파일 경로·마지막 HTTP 상태만 남긴다. 코드·lease·인증값을 보고서에 넣지 않는다.

검토한 기존 구형 7개와 첫 RSS 예약에서 배포 전에 들어온 3개는 `reviewedLegacyAcquisitionPolicies.json`의 slug/canonical과 과거 실패 코드가 모두 맞을 때 D-089 정책당 한 번 재검사한다. 403/429·UUID 404·다른 예제·이미 재구성한 공개 예제를 포괄적으로 재시도하지 않는다. 후속 실패는 새 원인으로 보존한다. 새로 수집되는 구형 예제는 일반 queued 경로에서 이 확보기를 사용한다.

게시 복구의 서명된 `/ready` POST는 읽기 전용 조회다. 네트워크 실패·timeout·5xx에서만 5초/20초 간격으로 총 3회까지 조회하고 매 시도의 안전한 코드·HTTP 상태·허용한 transport 코드를 `readyQueries`에 기록한다. 인증/403/429/할당량·프로그램 오류와 claim/report/publish 쓰기를 이 경로에서 재시도하지 않는다. 원문 사이트 접근의 대체 경로나 재시도 규칙을 넓히지 않는다. 과거 일반 오류만 남은 실행의 정확한 네트워크 원인을 소급 확정한 것으로 보고하지 않는다.

GitHub Actions `Automatic self-hosted conversion` 수동 실행에서 `limit`를 지정한다. 기존 102개는 `bootstrap_existing=true`로 한 번 큐에 등록하며 재실행은 중복 등록하지 않는다. 로컬 `run`은 `--push` 없이 공개 파일/카탈로그를 변경하지 않지만, 서명된 운영 API에서 lease를 받고 결과 메타데이터를 갱신한다. 읽기 전용 명령은 아니며 운영 공개는 하지 않는다. `--push`는 해당 저장소의 master Actions에서만 허용한다.

```bash
# 저장소 루트에서
npm run test:ingestion
# apps/lab에서, 서명 환경변수 필요
node --experimental-transform-types scripts/automatic-self-hosting.mjs run --limit 20
```

Actions 결과 artifact는 안전한 `report.json`만 14일 보관한다. `ready` 뒤 CI dispatch가 실패하면 다음 실행이 재dispatch하고, 별도 `Publish self-hosted examples`는 수동 또는 매일 12:17 KST에 복구한다. 보류를 성공으로 세거나 runtime 배포 성공만으로 신규 공개 성공을 보고하지 않는다.

배포 후 공개는 CI 내부 job이 직접 실행한다. 봇의 `GITHUB_TOKEN`으로 dispatch한 CI 뒤에 `workflow_run`이 이어지지 않은 운영 사례를 확인했기 때문이다. 별도 workflow 간 완료 이벤트를 필수 연결로 삼지 않는다. [GitHub의 토큰 이벤트 제한](https://docs.github.com/en/actions/concepts/security/github_token)을 참고한다.

Cloudflare ASSETS의 정상 index canonical 이동은 내부 binding에서 같은 예제·버전의 두 폴더 표기만 최대 2회 처리한다. 원격 파일의 일반 redirect를 허용하는 규칙이 아니며 최종 SHA/바이트와 D1 공개 조건은 유지한다. 같은 기본 설정의 작은 Miniflare Worker에서 원래 index307/폴더200과 수정 후 4개 파일의 SHA 일치를 재현했다.

운영에서 자동 코드 확보·검증·배포·자체 실행 공개까지 확인한 결과는 [2026-12-09 운영 증거](evidence/AUTOMATIC_SELF_HOSTING_LIVE_2026-12-09.md)에 기록했다. 첫 검사20개 중1개가 전환됐으며19개 보류·82개 대기는 완료와 구분한다.

[2026-12-11 일간 운영 증거](evidence/DAILY_INGESTION_2026-12-11.md)에서 첫 RSS 예약 후보3개의 자동 코드 확보·포장 보류, 구형 확보 누계10개와 비공개15개의 상태, CI 내부 공개 및 별도 게시 복구의 실제 대상0 종료를 대조했다. 게시 복구의 과거 일반 오류 원인은 미확정으로 보존하고 읽기 조회 진단·제한 재시도와 인증/할당량 중단을 검증했다. 공개 총수3,110과 이전 원본 비교13개의 실제 runtime 64파일 SHA/CSP를 확인했으며 신규 공개는0이다.

## 2026-12-22 구형 CSS Highlight 예제 검증

QwKPxZN과 ByLEVgo의 확인된 두 문서 SHA에서만 호출이 없는 플랫폼 감시 스크립트를 제외한다. 호출이 존재하는 dPpgJOa와 바이트가 달라진 문서에는 적용하지 않는다. D087-native-static-v3는 문장·강조 범위·색상·취소선·밑줄·표시 영역을 확인한다. 두 예제는 포장까지 성공했지만 원본 wrapper에 참조 페이지 경고가 나타나 모바일 잘림 또는 PC 화면 차이로 검증을 통과하지 못했다. 이 상태를 SNAPSHOT_LEGACY_REFERER_REQUIRED로 구별한다. 요청 헤더나 원본 화면을 변경하지 않으며, 기존 운영 보류를 해제하지 않는다.

## 2026-12-22 CSS 툴팁 동작 확인

CSS-Tricks에서 발견한 단일 예제의 slug, canonical과 코드 서명을 D087-tooltip-v4에 고정했다. 첫 버튼에 포인터를 올려 첫 문구가 표시되는지, 이웃 버튼으로 옮길 때 두 번째 문구로 전환되는지, 벗어나면 닫히는지 확인한다. PC와 모바일 크기 각 2회에서 초기·첫 호버·이웃 호버·종료의 네 상태를 원본과 대조한다. 모바일 크기에서도 포인터로 확인하며 터치 검증으로 집계하지 않는다. 대기 시간 자체의 정밀도는 측정하지 않는다.

기존 SNAPSHOT_NATIVE_PROOF_REQUIRED 상태에서만 한 번 다시 검사한다. 이전 결과와 실패 코드는 보존한다. 서명이 일치하는 경우에만 검토된 한국어 제목과 버튼 분류를 사용한다.

### 재구성 예제 검증과 공개 (D-092)

- 기존 27건은 외부 의존성 12건, 패키지 경로 1건, 중첩 프레임 7건, 404 응답 5건, 원본 접근 제한 2건이다. 신규 29건은 외부 의존성 13건, 참조 페이지 제약 9건, 리디렉션 6건, 비교 불일치 1건이다.
- `apps/lab`에서 보류 시점의 읽기 전용 후보 목록(`.wrangler/rebuild-live.json`의 rows)을 이용해 `node --experimental-transform-types scripts/verify-rebuilds.mjs reference layouts dependencies`를 실행했다. 중첩 프레임 시연은 한 문서 안에서 크기 조절과 배치 동작을 재현한다. 원본과의 일치 여부는 검증 대상에서 제외하고 새 코드의 동작을 확인한다.
- 데스크톱 1280×800과 모바일 390×844를 각각 독립적으로 두 번 실행한다. 네트워크 차단, 실행 오류, 가로 넘침과 시간 경과 또는 조작에 따른 픽셀 변화를 검사한다. [결과](evidence/REBUILT_PREVIEWS_2026-12-22.json)는 공개 전 브라우저 검증 기록이다.
- 저장소만으로 `node --experimental-transform-types scripts/publish-rebuilds.mjs`를 실행하면 소스, 파일, 썸네일과 증거를 대조한다. master 배포 뒤 CI가 서명 요청을 보내며 서버는 공개 직전에 후보와 배포 파일을 재검사한다. 실제 공개 확인은 D1 게시 상태, 상세 API의 internal 버전 및 공개 파일 해시로 별도 수행한다.

### 신규 보류의 일일 복구 (D-093)

1. Node 24에서 apps/lab 기준 `node scripts/recovery-queue.mjs`로 운영 D1을 읽기 전용 조회한다. .wrangler/recovery-queue.json은 커밋하지 않는다. 미처리 신고와 비공개, 임의 보류를 제외한다.
2. 대상별 원본 복구 가능성을 먼저 검토한다. 원본 비교, 제한 응답 중단, 콘텐츠 출처 및 라이선스 정책을 유지한다. 복구가 불가하면 공개 근거에서 확인되는 동작을 독립적으로 구현해 scripts/rebuild-recovery.mjs의 examples에 추가한다. 원본 링크, 제목, 영역, 근거, 의미 있는 상호작용과 예상 결과를 포함한다. 근거가 부족하면 보류 사유를 남긴다.
3. REBUILD_INPUT=.wrangler/recovery-queue.json 과 REBUILD_SLUGS=쉼표로구분한대상 만 설정하고 `node --experimental-transform-types scripts/verify-rebuilds.mjs recovery`를 실행한다. 데스크톱·모바일에서 각각 두 번 검증한다. 검증 결과와 화면을 확인하고 `node --experimental-transform-types scripts/publish-rebuilds.mjs`로 매니페스트를 대조한다. 미확인 항목은 공개 카탈로그에 포함하지 않는다.
4. 계약 검사 후 해당 버전 파일과 썸네일, 증거, 카탈로그와 소스만 커밋한다. master CI에서 배포한 뒤 서명된 공개 단계, 운영 DB와 API의 버전 및 실제 파일을 비교한다. 원본 비교와 재구성 통계를 분리한다.

D-093의 일일 검증 기록은 한국 날짜별 REBUILT_PREVIEWS_YYYY-MM-DD.json으로 분리한다. 공개 검사는 모든 날짜의 증거를 합쳐 하나의 slug가 여러 기록에 중복되면 중단한다. [12월 23일 검증과 이전 공개 결과](evidence/DAILY_INGESTION_2026-12-23.md)를 참고한다.

### 변환 실행의 저장소 전송 지연 대응

[2026년 12월 25일 실행](evidence/DAILY_INGESTION_2026-12-25.md)에서 Git fetch가 작업 제한까지 지연됐다. 변환 작업만 master 최신 1개 커밋을 받아 시작한다. Git HTTP 전송이 90초 동안 초당 1,024바이트에 미달하면 전송을 중단해 checkout의 재시도를 허용하고, checkout 단계 자체는 10분으로 제한한다. 저장소가 불완전해도 루트에서 결과 부재를 요약한다. 실제 서명 공개와 복구 공개는 기존과 같이 전체 이력을 받아 준비 커밋의 조상 관계를 확인한다.

[12월 28일 운영 대조](evidence/DAILY_INGESTION_2026-12-28.md)에서 Walking pup은 준비 기준 38678f5c와 실제 배포 22b4f372를 구분해 CI 내부 신규 공개 1건과 운영 파일 5개의 해시를 확인했다.

[12월 29일 대화상자 교정](evidence/DAILY_INGESTION_2026-12-29.md)은 한정된 기존 재구성 버전과 증거가 일치할 때만 서명 경로에서 교체한다. 재구성 공개 결과는 신규 published와 기존 버전 교체 replaced를 별도로 집계한다. 격리된 대화상자는 열기와 선택 후 종료, 결과 및 초점 복귀를 함께 검사한다.
