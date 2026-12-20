# 2026-12-20 수집 장애·자체 실행·공개 일간 점검

12/20 19:31 KST 점검을 시작했다. 최종 집계 시각은 [상세 JSON](DAILY_INGESTION_2026-12-20.json)의 checkedAt이다. GitHub 로그·artifact·운영 D1 SELECT·공개 API/runtime을 대조했다. 직접 D1 쓰기는0행이다.

**예약 수집에서 CSS-Tricks·WSSS가 실패했고, 수정 배포 뒤 각1회 정상 workflow 재확인은 성공·신규0건이었다.** 처음 실패한 회차를 정상0건으로 덮지 않는다. Spark·Blog의 예약은 정상0건이며 공개 예제는3,063개다. 새 코드 확보·원본 비교 통과·신규 공개도0이다. 당시 외부 응답의 세부 원인은 미확정이며 진단 보강이 외부 장애를 해결했다는 인과관계는 주장하지 않는다.

## 지난48시간 예약 수집

| 출처·실행                                                                         | 실제 시작(KST) | accepted / duplicates / failed | 범위·기처리·신규 대상·결과                                                                       |
| --------------------------------------------------------------------------------- | -------------- | ------------------------------ | ------------------------------------------------------------------------------------------------ |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/50450868092)      | 12/19 14:49:02 | 0 / 0 / 0                      | 10호·57 호-Pen 항목 전부 기처리, NO_UNSEEN_PENS                                                  |
| [Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/50452538572)       | 12/19 15:07:35 | 0 / 0 / 0                      | 본문100글·63고유 Pen·65링크 전부 기처리, ALL_DUPLICATES                                          |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/50452538572) | 12/19 15:07:35 | 0 / 0 / 0                      | 피드15글·본문1글·1고유 Pen 전부 기처리, ALL_DUPLICATES                                           |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/50587583922)      | 12/20 14:45:57 | 0 / 0 / 0                      | 10호·완료 이력10호·57 항목, 기처리57·신규 대상0, NO_UNSEEN_PENS, checkpoint78                    |
| [Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/50589817929)       | 12/20 15:12:09 | 0 / 0 / 0                      | 피드/본문100글·63고유 Pen·65링크, 기처리65·신규 대상0, ALL_DUPLICATES, checkpoint65              |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/50589817929) | 12/20 15:12:09 | **집계 불가**                  | ARTICLE_STRUCTURE_CHANGED: Unexpected editorial content-type. 결과 JSON0바이트·해당 D1 실행 없음 |

첫 세 행은 전날 보고한 회차이며 다시 신규로 합산하지 않는다. Spark의57은 호-Pen 항목 수로 전역 고유 Pen 수가 아니다. checkpoint 기처리와 API duplicates0도 다르다. 오늘 Blog의 sourceFailed는0이며, 같은 Editorial workflow 안에서 Blog 성공과 CSS-Tricks 실패를 분리했다. 배포 후의 수동 재확인은 아래에 따로 기록한다.

오늘 예정은 Spark 09:53·RSS 10:11 KST였고 실제로14:45·15:12에 지연 시작했다. 미시작 보완은 하지 않았다. 예약 실패 당시 CSS-Tricks의 마지막 성공은 전날15:07 회차, D1 프로그램은15:09:21~15:09:22 KST였다. checkpoint45는 유지됐다. 점검 종료 시점 마지막 성공은 Spark14:45 예약과 Blog/CSS-Tricks19:46 수동 재확인이다. 예약 시작과 수집 프로그램 시작 시각을 구분한다.

## 일요일 WSSS 주간 실패

[WSSS 예약](https://github.com/hoseonkwak/animation-Ex/actions/runs/50593919802)은 오늘10:37 예정에서 **15:59:03 KST**에 지연 시작했고16:01:16에 `ARTICLE_UNAVAILABLE: fetch failed`로 실패했다. 배포81dd1044의 `ingestion/cli.ts:78` 호출 위치가 **robots.txt 확인 단계**임을 대조했다. 카테고리·게시물 순회 전 실패이므로 확인 글·고유 Pen·accepted/duplicates/failed 집계는 알 수 없으며0건 성공으로 만들지 않는다.

예약 실패 당시 마지막 성공은 [12/13 23:57:45 KST 예약](https://github.com/hoseonkwak/animation-Ex/actions/runs/49124642013)이었고, D1 프로그램은23:58:58~23:58:59에0/0/0으로 완료됐다. GSAP processedExternalIds15·completedPostIds15를 확인했다. 이 누계를 오늘 읽은 게시물 수로 표시하지 않는다. 오늘 실패 회차의 D1 실행·후보 쓰기는 관측되지 않았다. 이후 같은 경로의19:46 수동 재확인은 성공했다.

CodeMyUI는 화요일, The Animated Web은 월요일 주간 점검으로 오늘 추가 실행하지 않았다. WSSS 실패는 일일 Spark/RSS 집계에 섞지 않는다.

## 실패 원인 분석과 수정 범위

CSS-Tricks는 허용된 콘텐츠 유형 검사에서 중단됐으나 당시 로그에 실제 MIME·요청 목적이 없었다. WSSS는 robots 요청의 네트워크 오류가 `fetch failed`로만 남아 DNS·TLS·timeout 세부 원인을 구분할 수 없었다. 과거 응답이나 버린 오류 원인을 복원할 수 없어 사이트 차단·서버 장애 같은 세부 원인을 단정하지 않는다.

수정 **a970e565af9f5023fbf903773025181998b109f5**에서:

- Editorial MIME 실패에 feed/article 목적·정규화한 MIME·HTTP 상태를 남긴다. 헤더 파라미터·응답 본문은 기록하지 않는다. 허용 MIME 검사와 중단 조건은 유지한다.
- WSSS 요청마다20초 timeout을 둔다. 기존 명세대로 timeout/5xx만5초·20초 후 최대2회 재시도하고 DNS/TLS·일반 네트워크 오류는 즉시 중단한다.
- WSSS 로그에는 허용된 원인 코드·origin/path·시도 횟수만 남긴다. query·본문·임의 오류 메시지·인증값은 제외한다.
- 가짜 MIME·DNS/TLS·일반 오류·timeout으로 비공개 정보가 진단에 섞이지 않고 재시도 경계가 유지되는 검사를 추가했다. 수집·계약25파일/258검사, 앱·Node·Worker 타입 검사, 변경 파일 린트·서식 검사가 통과했다.

이는 **진단과 요청 제한의 수정**이다. 배포 성공만으로 출처 복구를 주장하지 않았다. 12/17에 고친 실패 전파는 이번 CSS-Tricks를 실제 Actions failure로 표시했으며 Summary도 실패해 오류가 성공으로 숨지 않았다.

### 배포 완료와 한 차례 정상 workflow 재확인

[수정 CI 50614216618](https://github.com/hoseonkwak/animation-Ex/actions/runs/50614216618)은19:45:20 KST에 verify·Production 배포/스모크·CI 내부 공개까지 성공했다. 실제 deploymentCommit은a970e565, 내부 공개 프로그램19:45:02~19:45:03에 complete=true·ready0·공개0이었다.

원래 실패는 HTTP403/429가 관측된 차단이 아니라 MIME 검사 중단과 전송 오류였다. 새 진단을 적용한 뒤 **같은 GitHub workflow·같은 고정 경로로 각각 한 번만** 재확인했다. fixture 선검증·checkpoint·보류·접근 중단 정책을 유지했고 URL·DNS·실행 위치를 바꾸지 않았다. 추가 반복 재실행은 하지 않았다.

| 수동 재확인                                                                       | 시작(KST) | accepted / duplicates / failed | 실제 결과                                                     |
| --------------------------------------------------------------------------------- | --------- | ------------------------------ | ------------------------------------------------------------- |
| [Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/50615155668)       | 19:46:22  | 0 / 0 / 0                      | 피드/본문100글·63고유 Pen·65링크 전부 기처리, ALL_DUPLICATES  |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/50615155668) | 19:46:22  | 0 / 0 / 0                      | 피드15글·본문 대상0·Pen0, NO_DUE_ARTICLES, checkpoint45 유지  |
| [WSSS](https://github.com/hoseonkwak/animation-Ex/actions/runs/50615157941)       | 19:46:23  | 0 / 0 / 0                      | robots·목록 경로 정상 완료, 신규 후보0·GSAP checkpoint15 유지 |

RSS는19:48:09, WSSS는19:48:15 KST에 성공 완료됐다. 정상 결과와 D1 저장을 다시 대조했다. CSS-Tricks는 이번에 본문 대상이 없었으므로 기사 본문 전체가 정상이라는 검증으로 확대하지 않는다. WSSS checkpoint15도 이번에15글을 읽었다는 뜻이 아니다. 이는 현재의 정상 접근·수집 결과이며 정시 예약 복구나 과거 실패 원인 해결을 입증하지 않는다. 다음 예약 결과를 계속 확인한다.

## 자동 변환·실제 공개

| 단계                                                                                  | 시작(KST) | 결과                                                                   |
| ------------------------------------------------------------------------------------- | --------- | ---------------------------------------------------------------------- |
| [Spark 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/50587693340)     | 14:47:17  | claim·코드 확보·포장·prepared·보류·실패·ready·공개 모두0               |
| [RSS 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/50589960709)       | 15:13:46  | 원래 수집 workflow 실패로 skipped. 실행 검증 통과로 세지 않음          |
| [WSSS 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/50594140632)      | 16:01:20  | 원래 수집 workflow 실패로 skipped. 실행 검증 통과로 세지 않음          |
| [정기 전환](https://github.com/hoseonkwak/animation-Ex/actions/runs/50603242285)      | 17:42:12  | 성공, 전역 큐 claim·코드 확보·포장·prepared·보류·실패·ready·공개 모두0 |
| [정기 게시 복구](https://github.com/hoseonkwak/animation-Ex/actions/runs/50607004864) | 18:21:44  | complete=true·ready0·published0·newlyPublished0·실패0                  |

실행된 두 변환의 준비 기준은81dd1044이며 generatedCommit은 없다. 오늘 PC/모바일4회 원본 비교 통과0·실제 자체 실행 교체0·신규 공개0이다. source 실패 후속의 skipped를 처리 성공이나 후보 소실로 바꾸지 않는다. 정기 게시 프로그램은18:23:31~18:23:32 KST에 deploymentCommit81dd1044로 종료했다.

수동 재확인 뒤의 [RSS 후속50615323584](https://github.com/hoseonkwak/animation-Ex/actions/runs/50615323584)와 [WSSS 후속50615333595](https://github.com/hoseonkwak/animation-Ex/actions/runs/50615333595)도 각각19:52:21·19:56:24 KST에 성공 완료했다. 둘 모두 claim·코드 확보·포장·prepared·보류·실패·ready·공개가0이며 실제 준비 기준은a970e565, generatedCommit은 없다. 마지막 대기 후속까지 완료를 확인했고 준비나 배포를 신규 공개로 세지 않았다.

[직전 CI 50476490666](https://github.com/hoseonkwak/animation-Ex/actions/runs/50476490666)의 verify·Production 배포·CI 내부 publish-self-hosted는 성공했다. 실제 내부 공개 프로그램은 전날19:38:51~19:38:52 KST에 ready0·published0이었다. 진단 수정 commit의 CI·실제 배포·내부 공개 결과는 상세 JSON에서 별도 기록하며, 원본 예제 준비 기준aec43d05/생성 패키지1875bfc9와 섞지 않는다. GITHUB_TOKEN 후속 workflow_run이나 배포 성공만으로 신규 공개를 추정하지 않는다.

## 운영 상태와 검증 한계

- 공개 **3,063 = 기존3009 + bootstrap 자체 실행53 + 이후 실제 신규 공개1**이다. Grackles at Dawn의 이전 공개를 오늘 신규로 세지 않았다.
- 이후 유입28 중 공개1·draft27, 기존 D-090 검수 복귀48은 별도여서 총 draft75다. 빈 템플릿 unpublished1도 별도다. draft27의 사유는 외부 의존성12·원문404 5·bare module1·Raw 접근 조건2·중첩 문서7로 같다.
- 자동 전환분14개·운영 runtime69파일의 D1/공개 API 버전·파일 SHA/bytes/CSP 일치를 읽기 대조했다. 실제 새 원본 브라우저 비교나 기존3009개 전체 재실행은 하지 않았다. 저장된 원본 비교4회 증거와 현재 운영 바이트 검사를 구분한다.
- 구형 auto_publication 표의 published4묶음/22항목·awaiting-sample1은 과거 기록이다. 현재 신규 성과나 소유자 승인 요청으로 세지 않는다.
- raw403/429·유료 안내·미지원 의존성 보류는 보존했다. Codrops·FreeFrontend는 비활성이며 요청·재시도·우회하지 않았다.

## 안전한 artifact

- [CSS-Tricks 빈 결과와 실패 로그](https://github.com/hoseonkwak/animation-Ex/actions/runs/50589817929/artifacts/17351242232)
- [Blog 정상0건 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50589817929/artifacts/17350244648)
- [정기 전환 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50603242285/artifacts/17356907015)
- [정기 게시 복구 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50607004864/artifacts/17358322495)
- [수정 CI 내부 공개 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50614216618/artifacts/17362000316)
- [CSS-Tricks 수동 정상0건 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50615155668/artifacts/17361572064)
- [Blog 수동 정상0건 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50615155668/artifacts/17361304553)

Spark·WSSS에는 별도 결과 artifact가 없어 로그와 D1을 근거로 썼다. 빈 CSS artifact는 실패 증거로만 연결하며 수집 지표 근거로 쓰지 않는다. 비교 PNG·원문 작업 폴더·lease·인증값은 올리지 않았다. 반복 점검은 유지한다.
