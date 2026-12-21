# 2026-12-21 수집·자체 실행·공개 일간 점검

12/21 19:29 KST 점검을 시작했다. 최종 집계 시각은 [상세 JSON](DAILY_INGESTION_2026-12-21.json)의 checkedAt이다. GitHub 로그·안전한 artifact·운영 D1 SELECT·공개 API/runtime을 대조했다. 직접 D1 쓰기는0행이다.

**오늘 Spark·Blog·CSS-Tricks 예약은 모두 정상 실행, 신규0건이다.** 월요일 The Animated Web 주간 예약도 정상0건이다. 공개 예제는3,063개이며 새 코드 확보·PC/모바일4회 원본 비교 통과·실제 자체 실행 교체·신규 공개는0이다. 오늘 게시 복구 예약의 미시작을 확인해 정상 workflow를 한 번 보완했고 이후 늦게 도착한 예약도 분리해 확인했다.

## 오늘 예약 수집

| 출처·실행                                                                           | 실제 시작(KST) | accepted / duplicates / failed | 범위·기처리·신규 대상·0건 사유                                                       |
| ----------------------------------------------------------------------------------- | -------------- | ------------------------------ | ------------------------------------------------------------------------------------ |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/50744284024)        | 12/21 15:36:30 | 0 / 0 / 0                      | 10호·완료 이력10호·57 호-Pen 항목, 기처리57·신규 대상0, NO_UNSEEN_PENS, checkpoint78 |
| [CodePen Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/50749034428) | 12/21 16:11:06 | 0 / 0 / 0                      | 피드/본문100글·63고유 Pen·65링크, 기처리65·신규 대상0, ALL_DUPLICATES, checkpoint65  |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/50749034428)   | 12/21 16:11:06 | 0 / 0 / 0                      | 피드15글·본문 대상0글·고유 Pen0·신규 대상0, NO_DUE_ARTICLES, checkpoint45            |

Editorial sourceFailed도0이다. Spark의57은 호-Pen 항목 수이며 전역 고유 Pen 수로 바꾸지 않는다. checkpoint 기처리와 API duplicates0도 구분한다. 세 출처의 실제 성공·집계·metrics·zeroReason·checkpoint를 운영 D1과 일치 확인했다.

예정은 Spark 09:53·RSS 10:11 KST였고 실제로15:36·16:11에 지연 시작해 완료됐다. 마지막 성공은 위의 오늘 실행이다. 출처 미시작 상태가 아니므로 **소스 수동 재수집은 하지 않았다.** CSS-Tricks는 전날 오류·수동 재확인 이후 이번 예약도 정상 완료했지만, 본문 대상0이므로 기사 본문 전체를 검증한 것은 아니다. 정시 예약 복구나 전날 외부 오류의 세부 원인 해결을 주장하지 않는다.

## 지난48시간과 이전 보고 후 실행

아래는 전날 보고한 예약이며 오늘 신규로 다시 합산하지 않는다. 오늘 세 행과 합친 전체6행은 JSON의 scheduledSources에 있다.

| 출처·실행                                                                         | 실제 시작(KST) | accepted / duplicates / failed | 결과                                                      |
| --------------------------------------------------------------------------------- | -------------- | ------------------------------ | --------------------------------------------------------- |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/50587583922)      | 12/20 14:45:57 | 0 / 0 / 0                      | 10호·57항목 기처리, NO_UNSEEN_PENS                        |
| [Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/50589817929)       | 12/20 15:12:09 | 0 / 0 / 0                      | 본문100글·63고유 Pen·65링크 기처리, ALL_DUPLICATES        |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/50589817929) | 12/20 15:12:09 | 기록 없음                      | MIME 검사 중단, 빈 결과·해당 D1 실행 없음. 정상0건이 아님 |

전날19:46 RSS/WSSS 수동 재확인은 지난48시간 안이지만 이전 보고 전에 이미 포함했다. 오늘 새 소스 수동 실행으로 다시 세지 않는다. 전날 WSSS 예약 실패도 주간 기록으로 별도 보존한다. [전날 실패·수정·재확인 증거](DAILY_INGESTION_2026-12-20.md)의 unknown 집계를 이번 정상 결과로 덮지 않는다. 이전 보고 이후 새 출처 실행은 오늘 예약뿐이다.

## 주간 출처

- [The Animated Web](https://github.com/hoseonkwak/animation-Ex/actions/runs/50749847000)은 월요일10:17 예정에서 오늘 **16:16:51 KST**에 지연 시작해 성공했다. accepted/duplicates/failed=0/0/0, candidates0·checkpoint 누계131이다. 세부 글·고유 Pen·기처리 수는 이번 로그에 없어 만들어 채우지 않는다. 누계131을 이번 조회 수로 바꾸지 않았다. D1의 schedule/success·집계·checkpoint와 대조했다.
- WSSS는 일요일이다. 전날15:59 예약 실패와19:46 재확인 성공·GSAP checkpoint15를 전날 증거대로 유지하며 월요일에 다시 순회하지 않았다.
- CodeMyUI는 화요일 주간 점검이다. 오늘 추가 실행하지 않았다. 일일 출처와 주간 출처의 수를 합쳐 신규 성과로 부풀리지 않는다.

## 자동 전환과 실제 게시

| 자동 단계                                                                         | 시작(KST) | 실제 결과                                                |
| --------------------------------------------------------------------------------- | --------- | -------------------------------------------------------- |
| [Spark 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/50744471989) | 15:37:56  | claim·코드 확보·포장·prepared·보류·실패·ready·공개 모두0 |
| [RSS 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/50749297237)   | 16:13:00  | claim·코드 확보·포장·prepared·보류·실패·ready·공개 모두0 |
| [주간 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/50750104645)  | 16:18:41  | claim·코드 확보·포장·prepared·보류·실패·ready·공개 모두0 |
| [정기 변환](https://github.com/hoseonkwak/animation-Ex/actions/runs/50771416558)  | 18:35:40  | claim·코드 확보·포장·prepared·보류·실패·ready·공개 모두0 |

네 변환 모두 성공·complete=true이고 준비 기준2bf3d864, generatedCommit은 없다. 오늘 새 원본 비교 통과·실제 교체·신규 공개는0이다. 기존 보류75개를 초기화하거나 검증 없이 공개하지 않았다.

[직전 CI 50616278737](https://github.com/hoseonkwak/animation-Ex/actions/runs/50616278737)의 verify·Production 배포·CI 내부 publish-self-hosted는 모두 성공했다. 실제 내부 공개 프로그램은 전날20:06:05 KST에 complete=true·ready0·published0을 기록했고 deploymentCommit은2bf3d864다. 진단 수정a970e565를 포함한 배포와 이전 예제 준비 기준aec43d05·생성 패키지1875bfc9를 구분한다. CI 배포나 GITHUB_TOKEN 후속 workflow_run만으로 공개 성공을 추정하지 않는다.

### 게시 복구 예약 지연과 한 번의 보완

`Publish self-hosted examples`는 매일12:17 KST 예정이다. 19:32 점검 당시 예정 이후 schedule/manual 실행·실행 중/대기·오늘 보완 이력이 없었다. workflow active·master·현재 배포2bf3d864를 확인한 뒤 정상 멱등 workflow를 **한 번만 수동 보완**했다. 소스 수집·checkpoint·기존 보류를 변경하지 않았다. 마지막 이전 예약 성공은 [12/20 18:21:44](https://github.com/hoseonkwak/animation-Ex/actions/runs/50607004864)였고 이후 CI 내부 공개는 위의 전날20:06이었다.

수동 보완이 시작된 뒤 오늘 scheduled 실행도 늦게 도착해 같은 concurrency group에서 대기했다. 둘을 별개 실행으로 기록하고 각각의 complete·ready·published 결과를 확인했다. 수동 성공을 예약 정시 복구로 표시하거나 같은 대상을 두 번 신규 공개로 세지 않는다. 실제 실행 시각·결과·안전한 artifact는 상세 JSON의 publisherResults에 있다. GitHub 내부 지연 원인은 미확정이다.

| 게시 복구                                                                          | workflow 접수/시작(KST) | 실제 게시 프로그램(KST) | 결과                                       |
| ---------------------------------------------------------------------------------- | ----------------------- | ----------------------- | ------------------------------------------ |
| [수동 보완](https://github.com/hoseonkwak/animation-Ex/actions/runs/50781088912)   | 19:31:58                | 19:33:30                | 성공·complete=true·ready0·published0·실패0 |
| [뒤늦은 예약](https://github.com/hoseonkwak/animation-Ex/actions/runs/50781139029) | 19:32:16                | 19:35:09                | 성공·complete=true·ready0·published0·실패0 |

GitHub API의 workflow 접수 시각과 대기 뒤 실제 프로그램 실행을 구분했다. 두 실행 모두 deploymentCommit2bf3d864를 확인했고 전체 공개 수는 유지됐다. 마지막 게시 복구 성공은 오늘19:35:14 KST에 완료한 scheduled 회차다.

## 운영 상태와 검증 범위

- 공개 **3,063 = 기존3009 + bootstrap 자체 실행53 + 이후 실제 신규 공개1**이다. Grackles at Dawn의 이전 공개를 오늘 신규로 세지 않았다.
- 이후 유입28 중 공개1·draft27이다. 사유는 외부 의존성12·원문404 5·bare module1·Raw 접근 조건2·중첩 문서7이다. D-090 검수 복귀48은 별도로 총 draft75, 빈 템플릿 unpublished1도 별도다.
- 자동 전환분14개·실제 runtime69파일을 읽어 D1·공개 API 버전·파일 SHA/bytes/CSP 일치를 대조했다. JSON의 catalog commit/SHA와 버전별 확인 수를 기록하고 파일별 SHA는 기존 고정 증거에 연결한다. 새 원본 브라우저 비교나 기존3009개 전체 재실행을 수행한 것은 아니다.
- 구형 auto_publication 표의 published4묶음/22항목·awaiting-sample1은 과거 기록이다. 현재 성과나 소유자 승인 대기로 표시하지 않는다.
- raw403/429·유료 안내·미지원 의존성의 보류는 보존한다. Codrops·FreeFrontend는 비활성이며 요청·재시도·위치 변경·우회하지 않았다.

## 안전한 artifact

- [오늘 CSS-Tricks 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50749034428/artifacts/17416375234)
- [오늘 Blog 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50749034428/artifacts/17415379538)
- [정기 전환 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50771416558/artifacts/17423684250)
- [최근 CI 내부 공개 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50616278737/artifacts/17362396927)
- [수동 게시 복구 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50781088912/artifacts/17429336003)
- [늦게 도착한 예약 게시 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50781139029/artifacts/17428994032)

Spark·The Animated Web에는 별도 결과 artifact가 없어 로그와 D1을 근거로 썼다. 비교 PNG·원문 작업 폴더·lease·인증값은 올리지 않았다. 오늘은 제품 코드 변경 없이 운영 보완과 증거 문서만 갱신하고 서식·공백을 검사한다. 반복 보고는 유지한다.
