# 2026-12-16 수집·자체 실행·공개 일간 점검

12/16 19:32 KST 예약 점검을 시작했다. [상세 JSON](DAILY_INGESTION_2026-12-16.json)의 checkedAt이 최종 집계 시각이다. GitHub 로그·안전한 artifact·운영 D1 SELECT·공개 API/runtime 바이트를 대조했다. 직접 DB 쓰기는 0행이다.

**이전 저녁 보고 뒤 신규 후보7개, 실제 신규 공개0개다. 공개는 3,063개다.** 오늘 오전 예정 이후 실행이 없어 기존 workflow를 한 번씩 수동 보완했으며, 보완 수집은 세 출처 모두 **정상 실행, 신규 0건**이다. 늦게 도착한 예약의 신규7과 수동 보완의 신규0을 구분한다.

## 지난48시간 예약 수집

| 출처·실행                                                                           | 실제 시작(KST) | accepted / duplicates / failed | 확인 범위·기처리·신규 대상·0건 사유                                             |
| ----------------------------------------------------------------------------------- | -------------- | ------------------------------ | ------------------------------------------------------------------------------- |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/49315942085)        | 12/15 00:00:17 | 0 / 0 / 0                      | 10호·59 호-Pen 항목, 기처리59·대상0, NO_UNSEEN_PENS                             |
| [CodePen Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/49323246594) | 12/15 00:33:45 | 0 / 0 / 0                      | 본문100글·62고유 Pen·64링크, 기처리64·대상0, ALL_DUPLICATES                     |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/49323246594)   | 12/15 00:33:45 | 0 / 0 / 0                      | 피드15글·본문1글·Pen0, NO_CODEPEN_LINKS                                         |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/49632901216)        | 12/16 04:54:15 | 0 / 0 / 0                      | 10호·완료 이력10호·57 호-Pen 항목, 기처리57·대상0, NO_UNSEEN_PENS, checkpoint78 |
| [CodePen Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/49637454116) | 12/16 05:16:33 | 0 / 0 / 0                      | 본문100글·63고유 Pen·65링크, 기처리65·대상0, ALL_DUPLICATES, checkpoint65       |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/49637454116)   | 12/16 05:16:33 | **7 / 0 / 0**                  | 피드15글·본문 대상1글·7고유 Pen/링크, 기처리0·대상7, checkpoint43               |

첫 세 행은 이미 보고한 회차이며 신규로 다시 합산하지 않는다. 새벽 세 행은 12/15 저녁 보고 이후 도착했다. 로그가 정확한 예정 회차 귀속을 입증하지 않아 12/16 오전 예정의 정시 성공으로 부르지 않는다. Spark 항목 수와 전역 고유 Pen 수, API duplicates0과 checkpoint 기처리 수는 서로 다른 지표다. Editorial sourceFailed는 모두0이다.

## 오늘 오전 예정 이후 미시작과 수동 보완

19:34 KST 확인까지 Spark 09:53·RSS 10:11 예정 이후 새 schedule/manual 기록이 없었다. **오늘 실행 미시작/지연** 상태에서, active/master 및 실행 중·대기·동일일 보완 이력을 확인한 뒤 각 workflow를 한 번만 수동 실행했다. 마지막 예약 성공은 위의 Spark 04:54:15·RSS 05:16:33이다. checkpoint·보류를 초기화하지 않았고 출처 순회 전 수집 fixture가 통과했다.

| 출처·수동 실행                                                                      | 실제 시작(KST) | accepted / duplicates / failed | 범위와 정상0건 사유                                                                         |
| ----------------------------------------------------------------------------------- | -------------- | ------------------------------ | ------------------------------------------------------------------------------------------- |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/49776394075)        | 12/16 19:34:51 | 0 / 0 / 0                      | 10호·완료 이력10호·57 항목 전부 기처리, 신규 대상0, NO_UNSEEN_PENS, checkpoint78            |
| [CodePen Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/49776400279) | 12/16 19:34:54 | 0 / 0 / 0                      | 본문100글·63고유 Pen·65링크 전부 기처리, 신규 대상0, ALL_DUPLICATES, checkpoint65           |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/49776400279)   | 12/16 19:34:54 | 0 / 0 / 0                      | 피드15글·본문 대상8글·20고유 Pen/링크 전부 기처리, 신규 대상0, ALL_DUPLICATES, checkpoint43 |

수동 보완은 예약 정시 실행 복구가 아니다. 플랫폼 내부 원인은 미확정이며 cron 변경으로 해결됐다고 주장하지 않는다. 새벽 신규7은 이 수동 실행 전에 이미 등록·검사됐다.

## 신규7개 코드 확보와 보류 원인

[05:18:11 KST 자동 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/49637782113)은 **claim7·코드 확보7·포장0·PC/모바일 4회 원본 비교 통과0·prepared0·held7·failed0·ready0·공개0**이었다. 실제 프로그램은 05:22:04~05:22:12 KST에 실행됐고 준비 기준7fb6067a, generatedCommit은 없다.

일곱 예제는 모두 CSS-Tricks의 [frame-sizing 기사](https://css-tricks.com/almanac/properties/f/frame-sizing/)에서 발견됐다. 원문 확보 후 `iframe`/`object`/`embed`/`srcdoc`를 거부하는 포장기의 `NESTED_DOCUMENT_NOT_SUPPORTED`로 보류됐다. 제목·기사 출처·D1 draft 상태와 해당 결정적 검사를 대조했다. 지원하지 않는 중첩 문서를 정상 애니메이션 검증 통과로 바꾸거나 임의로 제거해 공개하지 않았다. 이 점검에서 원본 화면을 새 브라우저로 재실행한 것은 아니다.

이 항목들의 임시 `CodePen Embed …` 제목은 **비공개 draft**에만 있다. 해당 제목으로 공개됐거나 의미 있는 제목 검사를 통과했다고 집계하지 않는다. 원문 코드 확보와 실행 적합성·제목 확정·원본 비교 통과는 별개다. 기존 raw403/429·유료 안내·미지원 의존성 보류도 유지했다.

새벽의 [Spark 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/49633271244), [주간 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/49644547653), [07:04:41 정기 변환](https://github.com/hoseonkwak/animation-Ex/actions/runs/49658906828)은 추가 claim0·실패0이다. 수동 보완 뒤 [Spark 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/49776733679)과 [RSS 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/49776812472)도 각각 19:40:21·19:44:39 KST에 성공 완료했다. 둘 다 claim/코드 확보/포장/준비/보류/실패/ready/공개가 모두0이며 generatedCommit은 없다. 대기 중이던 RSS 후속까지 종료를 확인했으며 앞선 보류7을 다시 성공으로 집계하지 않았다.

## 실제 공개·운영 대조

- [최근 CI 49522853013](https://github.com/hoseonkwak/animation-Ex/actions/runs/49522853013)의 verify·Production 배포·CI 내부 publish-self-hosted가 성공했다. 실제 배포7fb6067a는 전날 생성된 자체 실행 패키지1875bfc9의 후속 commit이다. CI 내부 공개 후처리는 ready0·추가 공개0이다.
- [08:04:06 정기 게시 복구](https://github.com/hoseonkwak/animation-Ex/actions/runs/49669865843)는 complete=true·ready0·published0·newlyPublished0이다. 배포나 코드 확보만으로 오늘 공개 성공을 주장하지 않는다.
- 공개 **3,063 = 기존3009 + 12/9 유입 공개53 + 이후 실제 신규 공개1**이다. 전날 공개한 Grackles at Dawn을 오늘 새 공개로 다시 세지 않았다.
- 이후 유입 누계27개 중 공개1·draft26이다. draft 사유는 외부 의존성12·원문404 5·bare module1·Raw 제한1·이번 중첩 문서7이다. D-090 검수 복귀48은 별도이며 총 draft74, 기존 빈 템플릿 unpublished1도 별도다.
- 자동 카탈로그14개·운영 runtime69파일의 SHA/bytes/CSP와 D1·공개 API 버전이 일치했다. 실제 원본 비교4회는 저장된 러너 증거로 확인했다. 이번 점검이 새 원본 화면 비교를 수행했다는 의미는 아니다. 비교 PNG·원문 작업 폴더·lease·토큰은 공개하지 않았다.
- 구형 auto_publication 표의 published4묶음/22항목과 awaiting-sample1은 과거 기록이다. 이를 신규 자동 전환 수나 현재 소유자 승인 요청으로 표시하지 않는다.

## 주간 출처와 안전한 증거

WSSS는 일요일, The Animated Web은 월요일, CodeMyUI는 화요일 주간 점검이다. [The Animated Web 12/15 00:40:09](https://github.com/hoseonkwak/animation-Ex/actions/runs/49324641021)은 지난48시간의 주간 성공0/0/0·candidates0·checkpoint131이다. [CodeMyUI 12/16 05:49:55](https://github.com/hoseonkwak/animation-Ex/actions/runs/49644141403)는 늦은 주간 성공0/0/0·candidates0·checkpoint1140이다. 누계1140을 이번 글 수로 세지 않았다. WSSS 마지막 [12/13 23:57:45](https://github.com/hoseonkwak/animation-Ex/actions/runs/49124642013) 성공은 지난48시간 밖이며 checkpoint15, 0/0/0이다. 수요일에 주간 출처를 추가 순회하지 않았다. Codrops·FreeFrontend는 비활성으로 유지하며 재시도·우회하지 않았다.

- [예약 CSS-Tricks 수집 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/49637454116/artifacts/16926741277)
- [예약 Blog 수집 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/49637454116/artifacts/16924549285)
- [신규7 자동 변환 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/49637782113/artifacts/16927040689)
- [수동 CSS-Tricks 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/49776400279/artifacts/16987664283)
- [수동 Blog 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/49776400279/artifacts/16987644073)
- [정기 게시 복구 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/49669865843/artifacts/16940748863)

Spark·CodeMyUI에는 별도 결과 artifact가 없어 로그와 D1을 근거로 썼다. 정상0건 보고와 예약 지연·보류 감시는 계속 유지한다.
