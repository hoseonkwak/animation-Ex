# 2026-12-18 수집·자체 실행·공개 일간 점검

12/18 19:31 KST 점검을 시작했다. [상세 JSON](DAILY_INGESTION_2026-12-18.json)의 checkedAt이 최종 집계 시각이다. GitHub 로그·안전한 artifact·운영 D1 SELECT·공개 API/runtime을 대조했다. 직접 D1 쓰기는0행이다.

**오늘 세 출처 모두 정상 실행, 신규0건이다.** 신규 후보·중복·실패·신규 공개는 모두0이며, 공개 예제는3,063개다. 신규0의 원인은 실행 누락이 아니라 확인한 Pen이 모두 기존 checkpoint에 있기 때문이다.

## 오늘 예약 결과

| 출처·실행                                                                           | 실제 시작(KST) | accepted / duplicates / failed | 확인 범위·기처리·신규 대상·0건 사유                                                      |
| ----------------------------------------------------------------------------------- | -------------- | ------------------------------ | ---------------------------------------------------------------------------------------- |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/50236410312)        | 12/18 14:59:45 | 0 / 0 / 0                      | 10호·완료 이력10호·57 호-Pen 항목, 기처리57·신규 대상0, NO_UNSEEN_PENS, checkpoint78     |
| [CodePen Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/50240402775) | 12/18 15:29:40 | 0 / 0 / 0                      | 피드/본문100글·63고유 Pen·65링크, 기처리65·신규 대상0, ALL_DUPLICATES, checkpoint65      |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/50240402775)   | 12/18 15:29:40 | 0 / 0 / 0                      | 피드15글·본문 대상3글·10고유 Pen/링크, 기처리10·신규 대상0, ALL_DUPLICATES, checkpoint45 |

Editorial의 sourceFailed도0이다. Spark의57은 호-Pen 항목 수이며 전역 고유 Pen 수로 바꾸지 않는다. checkpoint에서 건너뛴 기처리57/65/10과 API duplicates0은 서로 다른 지표다. 각 출처의 실행 상태·집계·metrics·zeroReason·checkpoint 누계를 운영 D1과 일치 확인했다.

예정 시각은 Spark 09:53·RSS 10:11 KST다. 오늘은 각각14:59·15:29에 지연 시작해 성공했다. 마지막 성공도 위의 오늘 실행이며, **미시작 상태가 아니므로 수동 보완을 하지 않았다.** 이전 보고 이후 manual 실행도 없다. 실제 예약 성공과 정시 실행 복구를 구분한다. workflow들은 active다.

## 지난48시간과 이전 보고 후 지연 회차

아래는 전날 이미 보고한 회차이며 오늘 신규 수에 다시 합산하지 않는다. 오늘 회차를 합친 전체9행과 근거는 상세 JSON의 scheduledSources에 있다.

| 출처·실행                                                                         | 실제 시작(KST) | accepted / duplicates / failed | 범위·결과                                                                  |
| --------------------------------------------------------------------------------- | -------------- | ------------------------------ | -------------------------------------------------------------------------- |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/49791168432)      | 12/16 20:58:12 | 0 / 0 / 0                      | 10호·57항목 전부 기처리, NO_UNSEEN_PENS                                    |
| [Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/49794906232)       | 12/16 21:19:01 | 0 / 0 / 0                      | 본문100글·63고유 Pen·65링크 전부 기처리, ALL_DUPLICATES                    |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/49794906232) | 12/16 21:19:01 | 기록 없음                      | ARTICLE_STRUCTURE_CHANGED로 중단, 빈 artifact·D1 실행 없음. 정상0건이 아님 |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/49994658336)      | 12/17 15:45:10 | 0 / 0 / 0                      | 10호·57항목 전부 기처리, NO_UNSEEN_PENS                                    |
| [Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/49998324647)       | 12/17 16:10:35 | 0 / 0 / 0                      | 본문100글·63고유 Pen·65링크 전부 기처리, ALL_DUPLICATES                    |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/49998324647) | 12/17 16:10:35 | 1 / 1 / 0                      | 피드15글·본문1글·2고유 Pen, 기처리0·전송 대상2, API 신규1·중복1            |

이전 보고 이후 새로 도착한 출처 회차는 오늘14:59/15:29의 예약뿐이다. 전날 확인한 content-type 실패의 수치는 여전히 unknown/null이며, 이번 정상 실행 때문에 과거 실패를 정상0건으로 덮지 않는다. 실패 전파 수정7d690031은 현재 배포379e489f에 포함돼 있고 오늘 RSS는 유효한 결과 JSON·Summary·D1 실행을 남겼다. 운영에서 오류를 인위적으로 만들거나 과거 실패를 재실행하지 않았다.

## 자동 전환·실제 공개 결과

| 자동 단계                                                                             | 시작(KST) | 실제 결과                                                |
| ------------------------------------------------------------------------------------- | --------- | -------------------------------------------------------- |
| [Spark 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/50236666952)     | 15:01:33  | claim·코드 확보·포장·prepared·보류·실패·ready·공개 모두0 |
| [RSS 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/50240680836)       | 15:31:35  | claim·코드 확보·포장·prepared·보류·실패·ready·공개 모두0 |
| [정기 변환](https://github.com/hoseonkwak/animation-Ex/actions/runs/50259310407)      | 17:43:05  | claim·코드 확보·포장·prepared·보류·실패·ready·공개 모두0 |
| [정기 게시 복구](https://github.com/hoseonkwak/animation-Ex/actions/runs/50267463408) | 18:34:25  | complete=true·ready0·published0·newlyPublished0·실패0    |

세 변환 모두 준비 기준379e489f이며 generatedCommit은 없다. 오늘 PC/모바일4회 원본 비교 통과0·실제 자체 실행 교체0·신규 공개0이다. 기존 보류75개를 초기화하거나 검증 없이 공개하지 않았다. 게시 복구 프로그램은18:35:41~18:35:42 KST, deploymentCommit379e489f로 실제 종료했다.

[최신 CI 50035243424](https://github.com/hoseonkwak/animation-Ex/actions/runs/50035243424)는 전날19:48:34에 시작해19:57:32 KST에 성공했다. verify·Production 배포·CI 내부 publish-self-hosted가 모두 성공했다. 실제 내부 공개 프로그램19:57:15~19:57:16에 complete=true·ready0·published0이었다. bot 후속 workflow_run이나 배포 성공만으로 공개 성공을 추정하지 않았다. 실패 은폐 수정7d690031과 실제 후속 배포379e489f, 이전 예제 준비 기준aec43d05/생성 패키지1875bfc9를 구분한다.

## 운영 상태와 검증 범위

- 공개 **3,063 = 기존3009 + bootstrap 자체 실행53 + 이후 실제 신규 공개1**이다. 이전 Grackles at Dawn 공개를 오늘 신규로 세지 않았다.
- 이후 유입28개는 공개1·draft27이다. draft 사유는 외부 의존성12·원문404 5·bare module1·Raw 접근 조건2·중첩 문서7로 전날과 같다. D-090 검수 복귀48은 별도이며 총 draft75다. 기본 빈 템플릿 unpublished1도 별도다.
- 자동 카탈로그14개·운영 runtime69파일은 D1·공개 API 버전·SHA/bytes/CSP와 일치했다. 원본 PC/모바일 각2회 증거는 저장된 러너 결과를 읽어 대조했으며 이번에 새로 브라우저 비교한 것은 아니다. 기존3009개 전체 재실행도 주장하지 않는다.
- 구형 auto_publication 표의 published4묶음/22항목·awaiting-sample1은 과거 기록이며 신규 성과나 소유자 조치 요청이 아니다.
- WSSS는 일요일, CodeMyUI는 화요일, The Animated Web은 월요일 주간 점검이다. 지난48시간 새 주간 실행이 없어 오늘 일일 수집에 합산하거나 추가 순회하지 않았다. 마지막 주간 결과는 [12/16 보고](DAILY_INGESTION_2026-12-16.md)에 있다.
- Codrops·FreeFrontend는 비활성 유지, 요청·재시도·실행 위치 변경·우회 없음이다. raw403/429·유료 안내·미지원 의존성의 기존 보류도 보존했다.

## 안전한 artifact

- [오늘 CSS-Tricks 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50240402775/artifacts/17201268763)
- [오늘 Blog 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50240402775/artifacts/17200818785)
- [정기 변환 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50259310407/artifacts/17210302192)
- [정기 게시 복구 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50267463408/artifacts/17213710925)
- [최근 CI 내부 공개 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50035243424/artifacts/17105469908)

Spark에는 별도 결과 artifact가 없어 workflow 로그와 D1을 근거로 썼다. 비교 PNG·원문 작업 폴더·lease·인증값은 올리지 않았다. 오늘은 제품 코드 변경 없이 증거 문서만 갱신했으며 서식·공백을 검사했다. 반복 보고는 유지한다.
