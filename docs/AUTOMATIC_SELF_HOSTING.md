# 수집부터 자체 실행 공개까지 · D-085

2026-12-09 소유자 요청에 따라 신규 CodePen은 발견만으로 공개하지 않는다. 이 문서가 D-071/D-084의 신규 즉시 공개 규칙을 대체한다. 기존 공개 3,111개는 유지하고, 그중 신규 102개는 숨기지 않고 검증된 자체 실행 버전으로 교체한다. 기존 원본 비교/재구성 카탈로그 3,009개는 변경하지 않는다.

## 실행 순서

1. WSSS·Spark·Editorial 등 발견기가 canonical·제작자·출처를 저장한다. 신규 Candidate는 `analyzing`, Entry는 `draft`, `runtime_verified=0`이며 `selfHosting.required=true,state=queued`다. 수집 accepted는 공개 수가 아니다.
2. `Automatic self-hosted conversion`은 수집 완료 후 또는 매일 11:41 KST에 실행된다. 실행당 기본 20개, 최대 50개를 검사하며 5개씩 2시간 lease를 원자적으로 받는다. 같은 실행의 실패 항목을 즉시 반복하지 않는다.
3. 공식 공개 컴파일 문서와 실제 선언된 같은 출처 파일을 확보하고 파일별 SHA·제작자·MIT 근거를 보관한다. 공개 문서가 유료 안내로 redirect되거나 403/429를 반환하면 보류한다. 다른 경로·인증·실행 위치로 우회하지 않는다. 현재 자동 포장기는 패키지 전체 40파일·10MiB를 상한으로 하고 외부 실행 의존성, 구형 ID와 지원하지 않는 구문을 이유별로 보류한다. 미사용 importmap은 실제 코드 그래프가 사용하지 않음을 확인한 경우에만 제거한다.
4. 원본 파일과 변환 구간을 결합한 패키지를 `sandbox=allow-scripts`, 외부 실행 요청 0인 환경에서 검사한다. PC 1280×800·모바일 390×844를 각각 새로 2회 실행한다. 원본 응답 SHA, 실제 자동 움직임, 비어 있지 않은 화면, 오류·불필요한 overflow 0, 3개 시점 원본 화면 차이 5% 이하를 모두 요구한다. 정적/입력 전용 예제는 임의 클릭의 변화만으로 통과시키지 않는다. 화면 비교 원본은 확보용 Raw File이 아니라 프로젝트가 확인한 공식 codepen.dev 실행 문서다. 동일 Pen UUID와 원문 파일 SHA를 결합하고 계정·앱 데이터가 없는 새 context에서 직접 확인한다. 공식 공식 iframe 실행은 head의 SDK 1노드, 독립 문서는 SDK·OG 2개·Twitter 카드·favicon의 정확한 5노드만 각각 별도 신원 비교 정책으로 제외할 수 있다. 두 형식을 임의의 부분 집합으로 혼합하지 않는다. 그 외 HTML 전체는 확보 원문 SHA와 일치해야 하며 실제 응답 SHA, 정규화 SHA, 삽입 노드와 SDK 응답 SHA를 따로 기록한다. CSS/JS는 실제 응답 SHA의 완전 일치를 요구한다. 실제 원본 응답·헤더를 바꾸거나 로컬 사본을 원본으로 대신하지 않는다. 내부 실행의 opaque iframe 정책은 유지한다.
5. 준비 작업이 실제 24개 비교 PNG의 SHA·크기·CRC와 원본/내부 실행 결과를 검사한다. 비교 PNG는 Git 무시 stage에만 두고 업로드하지 않는다. 통과 실행 파일·제품용 자체 썸네일·캡처 해시/크기/격리/비교 결과를 담은 증거 JSON만 Git에 넣는다. 원문 작업 폴더·lease·토큰도 업로드하지 않는다. CI 정적 감사는 코드/증거/제품 썸네일의 실제 바이트와 24개 비교 캡처의 메타데이터·출처 결합을 대조하며, CI가 비공개 비교 PNG 바이트를 다시 검사한 것으로 주장하지 않는다. bot push는 CI를 자동 유발하지 않으므로 `ci.yml`을 명시적으로 dispatch한다.
6. 보고 `ready`는 배포 준비 상태일 뿐 공개가 아니다. CI가 Preview와 Production을 배포하고, CI 내부 `publish-self-hosted` job이 같은 commit 계보·배포 카탈로그·모든 ASSETS 바이트 SHA를 확인한 뒤에만 공개한다. 새 Entry는 `published/runtime_verified=1`, 기존 Entry는 공개 시각을 유지한다.
7. 공개 API와 `/runtime/`은 DB의 `state=published`와 정확한 버전이 맞아야 자동 카탈로그를 선택한다. 파일만 먼저 배포되거나 ready가 남았어도 노출하지 않는다. 삭제/공개 중지·원본 변경·관리자 편집은 오래된 증거를 무효화한다. CodePen 원본 링크는 계속 제공한다.

D-086부터 6번 공개 transaction에 [코드 기반 분류·기본 제목 보강](CODE_CLASSIFICATION.md)을 함께 저장한다. 실제 배포 바이트를 검사한 코드만 분석하며 구조 추론과 원본 화면 비교를 별도 근거로 기록한다.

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
