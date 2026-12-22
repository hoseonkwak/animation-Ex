# 신규 수집 경로 사전 검증

2026년 12월 22일 한국 시간 오후 2시 20분, GitHub Actions와 같은 수집 CLI의 읽기 전용 모드로 확인했다. 공개 글의 본문이 제공되는 공식 피드만 읽는다. 글 상세 페이지와 Pen 코드는 이 단계에서 요청하지 않는다.

| 공식 피드 | 확인한 글 | Pen 링크 | 고유 Pen | 기존 공개 목록에 없는 ID | 첫 실행 선별 한도 |
| --- | ---: | ---: | ---: | ---: | ---: |
| [CSS In Real Life](https://css-irl.info/rss.xml) | 268 | 209 | 205 | 200 | 8 |
| [Bram.us](https://www.bram.us/feed/) | 10 | 6 | 6 | 6 | 6 |
| [Smashing Magazine](https://www.smashingmagazine.com/feed/) | 40 | 24 | 24 | 24 | 6 |
| 합계 | 318 | 239 | 235 | 230 | 20 |

첫 실행 선별 20종의 Pen ID는 당일 공개 목록 3,120건에 없었다. 기존 초안, 비공개 이력과 겹칠 수 있다. 운영 수집 API의 신규 등록 수와 실제 검증 후 공개 수는 별도로 확인한다.

## 처리 방식

- Editorial RSS ingestion의 매일 10시 11분 KST 예약에 세 출처를 추가했다. 각 출처는 robots 정책과 주소 허용 목록을 확인하고 별도 체크포인트를 사용한다. Smashing Magazine 피드의 글 주소는 www가 없는 공식 도메인도 허용한다.
- 히어로·대시보드, 모달·갤러리, 배경·카드·로딩·슬라이더 순으로 관련 제목과 기사 주소를 먼저 검사한다. 같은 순위 안에서는 움직임을 시사하는 제목과 주소를 우선한다. 여러 글을 돌아가며 한 개씩 선별해 특집 한 편이 한도를 모두 쓰지 않도록 했다. 이 신호는 우선순위에만 사용하며 분류 확정이나 공개 승인을 대신하지 않는다.
- 세 출처의 합산 요청 한도를 변환 작업 기본 1회분인 20개로 맞췄다. 다른 출처와 변환 대기열을 공유하므로 당일에 전부 변환되지는 않을 수 있다.
- 등록이 확인된 발견 ID만 완료로 기록한다. 이월 항목은 다음 실행의 피드에 남아 있을 때 다시 선별한다. 원본 피드에서 빠진 글까지 따로 보존하지 않는다.
- 관리자 화면에는 우선 선별량과 이월량을 표시한다. GitHub 작업 실패·취소는 수치 미확인 이력으로 분리한다. 최근 50건 밖에 있는 WSSS 최신 예약 수집 결과도 조회한다.

## 재현

저장소 최상위에서 Node.js 24로 수집 테스트를 실행한다. 통과 후 apps/lab에서 출처별로 아래 명령을 실행한다.

```sh
npm run test:ingestion
cd apps/lab
node --experimental-transform-types ingestion/editorial-cli.ts --source cssirl --preflight-live
node --experimental-transform-types ingestion/editorial-cli.ts --source bramus --preflight-live
node --experimental-transform-types ingestion/editorial-cli.ts --source smashing --preflight-live
```

사전 검증은 운영 체크포인트와 인증값을 사용하지 않았다. 수집·관리자 관련 테스트 14개 파일 157건과 해당 파일 ESLint, Node 타입 검사가 통과했다.

## GitHub 수집 실패·취소 이력

[중단 기록 작업](../../.github/workflows/ingestion-failure.yml)은 같은 저장소 master에서 여섯 수집 워크플로가 예약 또는 수동으로 시작되고 실패·취소로 끝난 경우에만 실행한다. master에 있는 서명 클라이언트와 이벤트 메타데이터를 사용한다. 원 실행의 코드, 산출물, 로그는 읽지 않는다.

HMAC 인증 전용 POST `/api/v1/ingestion/workflow-failure`는 `sourceKey`, `runId`, `runAttempt`, `trigger`, `startedAt`, `finishedAt`, `conclusion` 일곱 필드만 받는다. `conclusion`은 failure 또는 cancelled다. 등록된 워크플로 ID와 시도 번호는 양의 정수이며 시각은 UTC 형식이다. 일치하는 재전송은 같은 `gha-{runId}-{runAttempt}` ID를 반환하고 동일 ID의 다른 기록은 409로 거절한다.

기존 실행을 수정하지 않고 `ingestion_runs`에 실패 이력만 별도로 기록한다. 신규·중복·실패 수 열의 기본값은 미확인으로 해석한다. 관리자 화면은 오류 코드 `WORKFLOW_FAILED`, `WORKFLOW_CANCELLED`를 건수 표와 분리하고 GitHub 로그로 연결한다. 매트릭스의 개별 출처 결과가 있어도 워크플로 중단 이력 자체는 별건이다. 성공·부분 성공 체크포인트를 보존한다.

추가한 API 검증은 서명 오류, 입력 제한, 재전송, 충돌, 체크포인트 보존을 포함하며 수집 API 테스트 25건과 Worker 타입 검사가 통과했다. 운영 실패를 일부러 일으키지는 않았다. GitHub 또는 운영 API 자체 장애로 실패 기록 작업까지 중단되면 GitHub 실행 이력에서 확인해야 한다.
