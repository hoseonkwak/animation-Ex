# 2026-12-19 수집·자체 실행·공개 일간 점검

12/19 19:26 KST 점검을 시작했다. 최종 집계 시각은 [상세 JSON](DAILY_INGESTION_2026-12-19.json)의 checkedAt이다. GitHub 로그·결과 artifact·운영 D1 SELECT·공개 API/runtime을 대조했으며 직접 D1 쓰기는0행이다.

**오늘 세 출처 모두 정상 실행, 신규0건이다.** 확인한 Pen이 모두 checkpoint의 기처리 항목이어서 신규 대상이 없었다. API 신규·중복·실패와 실제 신규 공개는 모두0이고 공개 예제는3,063개다.

## 오늘 예약 결과

| 출처·실행                                                                           | 실제 시작(KST) | accepted / duplicates / failed | 확인 범위·기처리·신규 대상·0건 사유                                                    |
| ----------------------------------------------------------------------------------- | -------------- | ------------------------------ | -------------------------------------------------------------------------------------- |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/50450868092)        | 12/19 14:49:02 | 0 / 0 / 0                      | 10호·완료 이력10호·57 호-Pen 항목, 기처리57·신규 대상0, NO_UNSEEN_PENS, checkpoint78   |
| [CodePen Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/50452538572) | 12/19 15:07:35 | 0 / 0 / 0                      | 피드/본문100글·63고유 Pen·65링크, 기처리65·신규 대상0, ALL_DUPLICATES, checkpoint65    |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/50452538572)   | 12/19 15:07:35 | 0 / 0 / 0                      | 피드15글·본문 대상1글·1고유 Pen/링크, 기처리1·신규 대상0, ALL_DUPLICATES, checkpoint45 |

Editorial sourceFailed도0이다. Spark의57은 호-Pen 항목 수이며 전역 고유 Pen 수로 표시하지 않는다. checkpoint의 기처리 수와 API duplicates0은 구분한다. 출처별 상태·집계·metrics·zeroReason·checkpoint를 운영 D1과 일치 확인했다.

예정 시각은 Spark 09:53·RSS 10:11 KST다. 오늘은14:49·15:07에 지연 시작해 모두 완료됐다. 마지막 성공도 위의 오늘 실행이며 미시작 상태가 아니다. 실행 중/대기/수동 기록까지 확인했고 **이전 보고 이후 수동 실행과 이번 점검의 추가 보완은 없다.** 지연 완료를 정시 예약 복구로 부르지 않는다. workflow들은 active다.

## 지난48시간 예약

전날 이미 보고한 아래 세 행과 오늘 세 행, 총6행이 현재48시간 범위다. 이전 보고 이후 늦게 도착한 새 출처 회차는 오늘14:49/15:07의 예약뿐이다.

| 출처·실행                                                                         | 실제 시작(KST) | accepted / duplicates / failed | 확인 범위·0건 사유                                           |
| --------------------------------------------------------------------------------- | -------------- | ------------------------------ | ------------------------------------------------------------ |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/50236410312)      | 12/18 14:59:45 | 0 / 0 / 0                      | 10호·57항목 전부 기처리, NO_UNSEEN_PENS                      |
| [Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/50240402775)       | 12/18 15:29:40 | 0 / 0 / 0                      | 본문100글·63고유 Pen·65링크 전부 기처리, ALL_DUPLICATES      |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/50240402775) | 12/18 15:29:40 | 0 / 0 / 0                      | 피드15글·본문3글·10고유 Pen/링크 전부 기처리, ALL_DUPLICATES |

전날0건을 오늘 신규로 다시 합산하지 않는다. 12/16 실패는 현재48시간 밖이며 [12/17 실패·수정 증거](DAILY_INGESTION_2026-12-17.md)를 보존한다. 새 content-type 중단이나 빈 결과는 관측하지 않았다.

## 자동 변환·실제 공개

| 단계                                                                                  | 시작(KST) | 결과                                                     |
| ------------------------------------------------------------------------------------- | --------- | -------------------------------------------------------- |
| [Spark 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/50451011344)     | 14:50:37  | claim·코드 확보·포장·prepared·보류·실패·ready·공개 모두0 |
| [RSS 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/50452706578)       | 15:09:27  | claim·코드 확보·포장·prepared·보류·실패·ready·공개 모두0 |
| [정기 변환](https://github.com/hoseonkwak/animation-Ex/actions/runs/50465475788)      | 17:29:46  | claim·코드 확보·포장·prepared·보류·실패·ready·공개 모두0 |
| [정기 게시 복구](https://github.com/hoseonkwak/animation-Ex/actions/runs/50469297798) | 18:11:48  | complete=true·ready0·published0·newlyPublished0·실패0    |

세 변환의 준비 기준은 e615ad25이고 generatedCommit은 없다. 오늘 PC/모바일4회 원본 비교 통과0·실제 자체 실행 교체0·신규 공개0이다. 기존 보류75개는 초기화하거나 검증 없이 공개하지 않았다. 정기 게시 프로그램은18:13:29~18:13:30 KST에 deploymentCommit e615ad25로 종료했다.

[최근 CI 50277481093](https://github.com/hoseonkwak/animation-Ex/actions/runs/50277481093)는 전날19:35:57에 시작해19:44:00 KST에 성공했다. verify·Production 배포·CI 내부 publish-self-hosted가 모두 성공했고 실제 공개 후처리는19:43:45 KST에 complete=true·ready0·published0을 기록했다. CI 배포나 후속 workflow_run만으로 신규 공개를 추정하지 않았다. 실패 은폐 수정7d690031은 배포 e615ad25에 포함되며 이전 예제 준비 기준aec43d05·생성 패키지1875bfc9와 구분한다.

## 운영 상태와 검증 범위

- 공개 **3,063 = 기존3009 + bootstrap 자체 실행53 + 이후 실제 신규 공개1**이다. Grackles at Dawn의 이전 공개를 오늘 새 공개로 세지 않았다.
- 이후 유입28개는 공개1·draft27이다. 사유는 외부 의존성12·원문404 5·bare module1·Raw 접근 조건2·중첩 문서7로 같다. D-090 검수 복귀48은 별도여서 총 draft75, 기본 빈 템플릿 unpublished1도 별도다.
- 자동 카탈로그14개·runtime69파일을 실제 운영에서 읽어 D1·공개 API 버전·파일 SHA/bytes/CSP 일치를 확인했다. JSON에는 확인한 버전·파일 수와 고정 catalog SHA를 남기고 동일 파일별 SHA는 [전날 증거](DAILY_INGESTION_2026-12-18.json)의 publicRuntimeCheck에 연결했다. 저장된 원본 비교4회 증거를 읽었으며 새 원본 브라우저 비교나 기존3009개 전체 재실행을 수행한 것은 아니다.
- 구형 auto_publication 표의 published4묶음/22항목·awaiting-sample1은 과거 기록이다. 현재 신규 성과나 소유자 승인 요청으로 해석하지 않는다.
- WSSS는 일요일, CodeMyUI는 화요일, The Animated Web은 월요일 주간 점검이다. 현재48시간에 새 주간 실행이 없어 오늘 일일 수집에 합산하거나 추가 순회하지 않았다. 마지막 주간 결과는 [12/16 보고](DAILY_INGESTION_2026-12-16.md)에 있다.
- Codrops·FreeFrontend는 비활성 유지, 요청·재시도·위치 변경·우회 없음이다. raw403/429·유료 안내·미지원 의존성 보류도 보존했다.

## 안전한 artifact

- [오늘 CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/50452538572/artifacts/17295670888)
- [오늘 Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/50452538572/artifacts/17295666131)
- [정기 변환](https://github.com/hoseonkwak/animation-Ex/actions/runs/50465475788/artifacts/17301345203)
- [정기 게시 복구](https://github.com/hoseonkwak/animation-Ex/actions/runs/50469297798/artifacts/17302641027)
- [최근 CI 내부 공개 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50277481093/artifacts/17218453980)

Spark에는 별도 결과 artifact가 없어 로그와 D1을 근거로 썼다. 비교 PNG·원문 작업 폴더·lease·인증값은 올리지 않았다. 오늘은 제품 코드 변경 없이 증거 문서만 갱신하며 서식·공백을 검사했다. 반복 보고는 유지한다.
