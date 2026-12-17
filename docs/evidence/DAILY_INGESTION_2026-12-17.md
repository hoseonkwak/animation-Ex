# 2026-12-17 수집·자체 실행·공개 일간 점검

12/17 19:32 KST 점검을 시작했다. [상세 JSON](DAILY_INGESTION_2026-12-17.json)의 checkedAt이 최종 집계 시각이다. GitHub 로그·결과 artifact·운영 D1 SELECT·공개 API/runtime을 대조했다. 직접 D1 쓰기는0행이다.

**이전 보고 뒤 신규 후보1·중복1·실제 신규 공개0, 전체 공개3,063개다.** 오늘 Spark·Blog는 **정상 실행, 신규0건**이다. 별도로 전날 밤 CSS-Tricks의 오류가 Actions 성공으로 숨겨진 문제를 발견해 수정했다. 이 실패를 정상0건으로 보고하지 않는다.

## 지난48시간 예약 수집

| 출처·실행                                                                         | 실제 시작(KST) | accepted / duplicates / failed | 범위·기처리·신규 대상·0건 사유                                                                |
| --------------------------------------------------------------------------------- | -------------- | ------------------------------ | --------------------------------------------------------------------------------------------- |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/49632901216)      | 12/16 04:54:15 | 0 / 0 / 0                      | 10호·57 호-Pen 항목 전부 기처리, NO_UNSEEN_PENS, checkpoint78                                 |
| [Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/49637454116)       | 12/16 05:16:33 | 0 / 0 / 0                      | 본문100글·63고유 Pen·65링크 전부 기처리, ALL_DUPLICATES, checkpoint65                         |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/49637454116) | 12/16 05:16:33 | 7 / 0 / 0                      | 피드15글·본문1글·7고유 Pen/링크, 기처리0·대상7, checkpoint43                                  |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/49791168432)      | 12/16 20:58:12 | 0 / 0 / 0                      | 10호·57 호-Pen 항목 전부 기처리, NO_UNSEEN_PENS, checkpoint78                                 |
| [Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/49794906232)       | 12/16 21:19:01 | 0 / 0 / 0                      | 본문100글·63고유 Pen·65링크 전부 기처리, ALL_DUPLICATES, checkpoint65                         |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/49794906232) | 12/16 21:19:01 | **기록 없음**                  | 수집 중단: ARTICLE_STRUCTURE_CHANGED, 결과0바이트·D1 실행 없음. 정상0건이 아님                |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/49994658336)      | 12/17 15:45:10 | 0 / 0 / 0                      | 10호·57 호-Pen 항목 전부 기처리, NO_UNSEEN_PENS, checkpoint78                                 |
| [Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/49998324647)       | 12/17 16:10:35 | 0 / 0 / 0                      | 피드/본문100글·63고유 Pen·65링크 전부 기처리, ALL_DUPLICATES, checkpoint65                    |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/49998324647) | 12/17 16:10:35 | **1 / 1 / 0**                  | 피드15글·본문1글·2고유 Pen/링크, checkpoint 기처리0·전송 대상2, API 신규1·중복1, checkpoint45 |

첫 세 행은 전날 이미 보고한 회차로 신규 합산에서 제외했다. 전날 저녁 이후 늦게 도착한 20:58/21:19 회차도 빠짐없이 포함했다. 정상 Editorial 결과의 sourceFailed는0이며, 중단된 CSS-Tricks 회차의 수치는 알 수 없어 null로 기록한다. 관측한 출처 중단1회를 candidate failed1로 바꾸지 않는다. Spark 항목57을 전역 고유 Pen57로, checkpoint 기처리 수를 API duplicates로 바꾸지 않는다.

오늘 예정은 Spark 09:53·RSS 10:11 KST다. 두 workflow가 각각 15:45·16:10에 지연 시작해 완료됐다. 마지막 성공은 위의 오늘 실행이며 **미시작 상태가 아니므로 추가 수동 보완은 하지 않았다.** 이전 보고 이후 manual 실행도 없다. 예약이 실제 실행됐다는 증거와 정시 실행이 복구됐다는 주장을 구분한다.

## 발견한 장애와 수정

12/16 21:19 CSS-Tricks 수집기는 **ARTICLE_STRUCTURE_CHANGED: Unexpected editorial content-type**으로 비정상 종료했다. 하지만 기본 `bash -e`의 `node … | tee editorial-result.json`에서 마지막 tee가 성공해 job 전체가 success로 표시됐다. Summary도 JSON 오류를 문구로만 남기고 성공했으며 [artifact](https://github.com/hoseonkwak/animation-Ex/actions/runs/49794906232/artifacts/16997971928)의 JSON은0바이트였다. D1에 해당 CSS-Tricks 실행이 없다는 점까지 대조했다. 같은 matrix의 Blog 성공과 CSS-Tricks 실패를 분리했다.

수정 commit **7d690031710c48a18e6725c365abdd17eb93f625**에서:

- 수집 단계에 명시적 `shell: bash`와 `set -euo pipefail`을 적용해 CLI 실패를 tee 성공이 덮지 못하게 했다.
- Summary는 JSON뿐 아니라 runId·accepted/duplicates/failed 정수 집계를 검사하고, 빈/손상/필수 필드 누락 결과에서 실패한다.
- 실제 workflow 스크립트에 종료19의 가짜 수집기를 주입해 schedule/manual 양쪽에서 실패가 전파되는 회귀 검사를 추가했다. Summary의 빈/손상/필수 필드 누락/유효한0건도 각각 검사했다.
- 로컬 수집·계약 **25파일/255검사**, 타입 검사, 변경 파일 린트·서식 검사가 통과했다. 최초 루트 cwd 실행에서 migration 경로 초기화가 실패한 것은 `apps/lab` cwd로 바로잡아 전체를 다시 통과했다.

원본의 content-type 검사는 완화하지 않았다. 과거 응답 바이트가 없어 그 응답의 상세 원인을 단정하지 않는다. 이미 다음 정상 예약이 성공했으므로 실패 회차를 재실행하거나 출처/위치를 바꿔 요청하지 않았다. Codrops·FreeFrontend도 요청하지 않았다. 수정 commit의 CI·Production 배포·내부 공개 결과는 상세 JSON의 ciProgress/publisherResults에서 준비·공개 증거와 분리한다.

**[수정 CI 50033490810](https://github.com/hoseonkwak/animation-Ex/actions/runs/50033490810)은 19:47:26 KST에 성공 완료했다.** verify·Production 배포/스모크·CI 내부 publish-self-hosted가 모두 성공했고 실제 deploymentCommit은7d690031이다. 공개 후처리는 19:47:13~19:47:14 KST에 complete=true·ready0·공개0·실패0이었다. 배포 성공을 신규 예제 공개로 집계하지 않았다. workflow의 향후 오류 경계는 로컬 회귀 검사와 CI로 검증했으며, 오류를 만들기 위해 운영 수집을 추가 실행하지 않았다.

## 신규1의 자동 확보·검증·공개

[16:12:34 후속 변환](https://github.com/hoseonkwak/animation-Ex/actions/runs/49998621723)은 **claim1·코드 확보0·포장0·PC/모바일 4회 원본 비교 통과0·prepared0·held1·failed0·ready0·실제 자체 실행 교체0·신규 공개0**이다. 실제 프로그램은 16:15:52~16:15:57 KST, 준비 기준30236cee, generatedCommit은 없다.

대상은 `my proof of concept`이며 [발견 기사](https://css-tricks.com/scrollytelling-css-animation-timelines/)의 Pen이다. 원본 공개 Raw 접근 조건 미충족인 **PUBLIC_RAW_ACCESS_REQUIRED**로 보류됐고 D1 draft/runtime_verified=0/state=blocked를 확인했다. 코드 확보 성공이나 유료 결제가 필요한 예제로 단정하지 않으며 다른 endpoint·인증·실행 위치로 우회하지 않았다.

나머지 수집 후속과 [17:48:53 정기 변환](https://github.com/hoseonkwak/animation-Ex/actions/runs/50013840758)은 추가 claim0·실패0이다. 전날 중첩 문서7건을 다시 claim하거나 통과로 기록하지 않았다.

## 실제 게시·운영 상태

- 전날 [CI 49778427574](https://github.com/hoseonkwak/animation-Ex/actions/runs/49778427574)의 verify·Production 배포·내부 publish-self-hosted는 모두 성공했다. 배포30236cee, 실제 공개 프로그램19:54:39~19:54:40 KST에 ready0·published0이다. CI 배포만으로 신규 공개 성공이라 하지 않는다.
- [12/16 23:22:05 게시 복구](https://github.com/hoseonkwak/animation-Ex/actions/runs/49818623434)와 [12/17 18:48:23 게시 복구](https://github.com/hoseonkwak/animation-Ex/actions/runs/50024389362)도 complete=true·ready0·published0·newlyPublished0이다.
- 공개 **3,063 = 기존3009 + bootstrap 자체 실행53 + 이후 신규 공개1**이다. 이전에 공개한 Grackles at Dawn을 오늘 공개로 다시 세지 않았다.
- 이후 유입28 중 공개1·draft27이다. 보류 사유는 외부 의존성12·원문404 5·bare module1·Raw 접근 조건2·중첩 문서7이다. D-090 검수 복귀48은 별도이며 총 draft75, 빈 템플릿 unpublished1도 별도다.
- 운영 D1·공개 API·runtime에서 자동 카탈로그14개·69파일의 버전·SHA/bytes/CSP가 일치했다. 저장된 네 번의 원본 비교 증거를 읽었으며 새 원본 브라우저 비교를 수행한 것은 아니다. 나머지 재구성/기존3009개 전체를 이번에 새로 실행했다고 집계하지 않는다.
- 구형 자동 공개 표의 published4묶음/22항목·awaiting-sample1은 과거 기록이다. 현재 신규 자체 실행 성과나 소유자 승인 대기로 바꾸지 않는다.

WSSS는 일요일, CodeMyUI는 화요일, The Animated Web은 월요일 주간 점검이다. 지난48시간의 CodeMyUI 예약은 [12/16 05:49:55](https://github.com/hoseonkwak/animation-Ex/actions/runs/49644141403) 성공0/0/0·candidates0·checkpoint1140이며 전날 보고한 회차다. 오늘 추가 주간 순회는 없다. 나머지 주간 출처의 마지막 결과는 [전날 보고](DAILY_INGESTION_2026-12-16.md)를 유지한다.

## 안전한 artifact

- [오늘 CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/49998324647/artifacts/17090066613)
- [오늘 Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/49998324647/artifacts/17090276327)
- [신규1 자동 변환·보류](https://github.com/hoseonkwak/animation-Ex/actions/runs/49998621723/artifacts/17089899166)
- [오늘 정기 게시 복구](https://github.com/hoseonkwak/animation-Ex/actions/runs/50024389362/artifacts/17102565511)
- [수정 CI 내부 공개 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50033490810/artifacts/17106880578)

비교 PNG·원문 작업 폴더·lease·인증값은 올리지 않았다. 공개에는 검증 메타데이터와 제품 썸네일만 사용한다. 반복 점검은 유지한다.
