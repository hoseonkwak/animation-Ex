# 신규 수집 자체 실행 자동 공개 운영 검증

2026-12-09 · D-085

수집 후 코드 확보·PC/모바일 반복 원본 비교·Git/CI 배포·CI 내부 자동 공개를 운영에서 확인했다. 소유자가 후보를 승인하는 동작 없이 기존 공개 1개가 자체 실행으로 전환됐다.

| 단계                     | 결과                  |
| ------------------------ | --------------------- |
| 기존 공개 예제 큐 등록   | 102개, 기존 공개 유지 |
| 첫 검사                  | 20개                  |
| 원본 비교·격리 실행 통과 | 1개                   |
| 사유별 보류              | 19개                  |
| 운영 자체 실행 전환      | 1개                   |
| 다음 자동 처리 대기      | 82개                  |
| 전체 공개 수             | 3,111개 유지          |

이는 기존 Entry 교체다. 이번 전환으로 새 Entry가 생긴 수는 0개이며 수집 accepted와 혼동하지 않는다.

## 실제 증거

- [확보·검증·자동 커밋 실행](https://github.com/hoseonkwak/animation-Ex/actions/runs/48267834257): 102개 bootstrap, 검사20/통과1/보류19/프로그램실패0.
- [봇이 시작한 패키지 CI](https://github.com/hoseonkwak/animation-Ex/actions/runs/48268593833): 배포 성공. 이 뒤 별도 workflow_run 공개가 생성되지 않은 문제를 발견했다.
- [수정 후 배포·자동 공개 CI](https://github.com/hoseonkwak/animation-Ex/actions/runs/48275138352): publish-self-hosted job의 실제 공개 결과와 운영 API를 대조했다.
- [운영 자체 실행 예제](https://kwak-motion-lab-production.kwak-motion-lab.workers.dev/examples/pen-01m9csbap08pkw14evpgf1kvgx): 버전 c9114214caae41659b4e; 원본 비교4행·최대 픽셀 차이 1.5650%.
- 운영 API는 internal/runtimeVerified=true이며 4개 실행 파일의 실제 SHA/CSP를 대조했다. 기존 신규 묶음102개도 모두 공개와 canonical을 유지했다. PC/모바일 각각 모달·상세 4행을 실제 브라우저에서 확인했고 선택한 예제의 CodePen 실행 요청은0이었다. 관련된 미전환 예제 카드의 CodePen 썸네일 이미지 요청은 별도로 차단·기록했으며 실행 요청 수에 포함하지 않았다.
- 전환 전에는 API CodePen 연결/runtimeVerified=false와 새 runtime404를 관측했다. 이는 당시 배포/공개 전 관측이며 DB gate만 단독 분리한 실행 검사는 아니다. DB state/version gate는 계약 검사로 별도 확인했다.

## 보류 사유

| 코드                                   | 개수 |
| -------------------------------------- | ---- |
| PUBLIC_RAW_ACCESS_REQUIRED             | 4    |
| EXTERNAL_RESOURCE_NOT_BUNDLED          | 10   |
| BARE_MODULE_SPECIFIER_UNSUPPORTED      | 2    |
| SNAPSHOT_NATIVE_PROOF_REQUIRED         | 1    |
| LEGACY_SOURCE_REQUIRES_APPROVED_IMPORT | 1    |
| UNAPPROVED_REDIRECT_ORIGIN             | 1    |

미지원 외부 의존성·구형 확보 경로·입력 전용 의미 검증은 추가 작업이 필요하다. 원본 접근 제한을 우회하거나 보류 항목을 검증 성공으로 표시하지 않았다. 이들 기존 공개 Entry는 원본 연결을 유지한다. 이후 새 수집은 자체 실행 통과 전에는 draft다.

## 수정한 운영 문제와 확인 범위

봇 토큰이 dispatch한 CI의 완료 뒤 별도 workflow_run에 의존하던 연결을 제거했다. 공개는 CI 안의 배포 의존 job이 직접 수행하며 별도 workflow는 수동/일간 복구용이다. 준비 기준 commit, 자동 생성 commit과 실제 공개 CI commit은 JSON에서 분리한다.

비교 PNG는 Git 무시 private stage에만 보관한다. 준비 단계에서 실제 PNG SHA·CRC·viewport를 검사하고 공개 증거에는 고유 식별자·크기·해시만 남긴다. 제품용 자체 썸네일은 공개한다. CI가 비공개 원본 PNG 바이트를 다시 검사한 것으로 기록하지 않는다. 판정 JSON의 불변 바이트는 .gitattributes로 보존한다.

검증: Vitest121파일/576개, 브라우저 fixture30개, source identity fixture15개, 실제 원본 비교4행, 운영 UI4행. 운영 D1 직접 SQL은 수행하지 않고 서명된 workflow API 결과와 공개 API/runtime를 대조했다.

상세 JSON: [AUTOMATIC_SELF_HOSTING_LIVE_2026-12-09.json](AUTOMATIC_SELF_HOSTING_LIVE_2026-12-09.json). 구현·운영 절차는 [AUTOMATIC_SELF_HOSTING.md](../AUTOMATIC_SELF_HOSTING.md)를 따른다.
