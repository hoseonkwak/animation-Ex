# 2026-12-11 수집·자체 실행·공개 일간 점검

최종 확인: **2026-12-11 19:57:33 KST**. GitHub 로그·안전한 artifact·운영 D1의 SELECT·공개 API·실제 runtime 바이트를 대조했다. SQL 직접 쓰기는 0행이며 수집/lease/실패 보고 API로 바뀐 운영 상태는 아래에 별도로 기록한다. 반복 보고는 유지한다.

## 첫 Editorial RSS 예약 성공과 지연

[Editorial RSS 첫 예약 실행](https://github.com/hoseonkwak/animation-Ex/actions/runs/48578996929)은 실제 **12/11 00:20:14 KST**에 시작해 성공했다. 12/10 저녁 보고 이후 늦게 도착한 실행이며 12/11 오전 10:11 예정 시각보다 앞선 별도 실행이다. 첫 예약 성공은 확인됐지만 정시 시작 문제가 해결됐다는 증거는 아니다.

| 출처         | 최근 예약 시작(KST) | accepted / duplicates / failed | 확인 범위                       | 기처리 / 신규 대상 | 결과·0건 사유                      |
| ------------ | ------------------- | ------------------------------ | ------------------------------- | ------------------ | ---------------------------------- |
| Spark        | 12/10 23:55:02      | 0 / 0 / 0                      | 10호·59 호-Pen 항목             | 59 / 0             | 정상 실행, 신규 0건·NO_UNSEEN_PENS |
| CodePen Blog | 12/11 00:20:14      | 0 / 0 / 0                      | RSS 본문100글·64링크·62고유 Pen | 64 / 0             | 정상 실행, 신규 0건·ALL_DUPLICATES |
| CSS-Tricks   | 12/11 00:20:14      | 3 / 0 / 0                      | 피드15글 중 본문1글·3고유 Pen   | 0 / 3              | 신규 후보3·analyzing/draft         |

Spark 전역 canonical 고유 Pen 수는 로그에 없어 59를 전역 고유 수로 부풀리지 않았다. Blog의 기처리64는 이미 API 저장을 마친 링크이며 이번 API duplicates=0과 다르다. CSS-Tricks 신규3을 실제 공개3으로 세지 않았다. D1의 schedule/success·accepted3과 Blog64/CSS-Tricks35 checkpoint를 대조했다.

## 오늘 예정 회차와 수동 보완

최종 workflow 조회까지 **12/11 09:53 Spark·10:11 Editorial 예정 회차는 미시작/지연**이다. workflow는 active, 원격 기본 브랜치는 master다. 마지막 예약 성공은 위 표의 실행이며 GitHub 시작 지연의 정확한 원인은 미확정이다. 대기/실행 중 또는 오늘 예정 이후 실행이 있는지 먼저 확인하고, 없을 때 출처별 한 번만 수동 보완했다.

| 출처                                                                                | 보완 시작(KST) | accepted / duplicates / failed | 확인 범위                       | 기처리 / 신규 대상 | 결과·0건 사유                       |
| ----------------------------------------------------------------------------------- | -------------- | ------------------------------ | ------------------------------- | ------------------ | ----------------------------------- |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/48765706396)        | 12/11 19:39:21 | 0 / 0 / 0                      | 10호·59 호-Pen 항목             | 59 / 0             | 정상 실행, 신규 0건·NO_UNSEEN_PENS  |
| [CodePen Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/48765710734) | 12/11 19:39:22 | 0 / 0 / 0                      | RSS 본문100글·64링크·62고유 Pen | 64 / 0             | 정상 실행, 신규 0건·ALL_DUPLICATES  |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/48765710734)   | 12/11 19:39:22 | 0 / 0 / 0                      | 피드15글·본문 검사0글           | 0 / 0              | 정상 실행, 신규 0건·NO_DUE_ARTICLES |

CSS-Tricks는 피드가 비어 있는 것이 아니라 새/변경 글과 7일 재점검 시점이 된 기존 글이 없어 본문 요청 대상이 0개였다. 이 회차에서 조사하지 않은 Pen을 발견0으로 단정하거나 기존 코드가 없다고 해석하지 않는다. 보완 실행은 예약 성공으로 기록하지 않았다.

지난 48시간의 [12/9 21:08:16 Spark 예약](https://github.com/hoseonkwak/animation-Ex/actions/runs/48298482478)은 10호/59항목 전부 기처리·0/0/0이었다. 이미 보고한 [12/10 19:46:54 Spark 수동](https://github.com/hoseonkwak/animation-Ex/actions/runs/48528577980)도 0/0/0, [12/10 19:46:56 Editorial 수동](https://github.com/hoseonkwak/animation-Ex/actions/runs/48528582708)은 Blog0/0/0·CSS-Tricks12/0/0이었다. 어제 신규12를 오늘 신규에 다시 더하지 않았다. 각 원래 실행과 checkpoint는 증거 JSON에 보존했다.

## 자동 원본 확보와 실제 공개

늦은 RSS 예약의 신규3은 지원 배포 전에 구형 ID로 등록돼 [12/11 00:26 후속 검사](https://github.com/hoseonkwak/animation-Ex/actions/runs/48579429340)에서 claim3·구형 미지원 보류3이었다. 같은 밤 [Spark 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/48574028471)·[02:15 예약 자동 전환](https://github.com/hoseonkwak/animation-Ex/actions/runs/48601696773)은 대상0이었다.

오전 [D-089 운영 검사](https://github.com/hoseonkwak/animation-Ex/actions/runs/48695325038)의 구형7은 코드 확보7·포장0·보류7·신규 공개0이었다. 이미 오전에 보고한 결과이며 오늘 추가 확보3과 구분한다. 기존 fixture에서 claim 전 실패한 48694171988은 진단 보강 후 83개 전체 검사를 통과한 이 후속 실행으로 회복했으며 기록을 삭제하지 않았다.

이번 점검에서는 새3개의 공개 srcdoc·같은 Pen ID·실제 작성자를 읽기 전용 확인하고 그 slug/canonical만 D-089 재검사 목록에 추가했다. [첫 후속 실행](https://github.com/hoseonkwak/animation-Ex/actions/runs/48765922950)은 수정 푸시와 겹쳐 COORDINATOR_CHANGED_DURING_SYNC로 claim 전에 중단했다. 검사 주체 변경을 허용해 통과시키지 않았다. 이어진 [자동 후속 실행](https://github.com/hoseonkwak/animation-Ex/actions/runs/48765952384)은 최신 준비 기준 commit **258f7c5f**에서 **claim3·코드 확보3·포장0·원본 비교 통과0·보류3·항목 실패0·ready0·실제 공개0**으로 정상 종료했다. 이벤트 head d56b0c8d와 동기화 후 실제 준비 기준 commit을 구분한다.

현재 비공개 유입15개는 **외부 리소스 포장 보류10(오전7+추가3), Raw404 보류5**다. 완전한 포장과 원본 비교를 통과하지 않아 모두 draft/analyzing을 유지한다. 원본 코드 확보를 공개 성공이나 4회 비교 성공으로 표시하지 않는다. sourceAcquired/packaged/ready/published 수를 분리했다.

## 게시 복구 실패와 보강

[12/11 03:09 예약 게시 복구](https://github.com/hoseonkwak/animation-Ex/actions/runs/48612747549)는 ready 처리 전 일반 AUTOMATIC_SELF_HOSTING_FAILED로 종료했다. 당시 로그에는 구체적 예외가 없어 네트워크·DNS·HTTP 원인을 소급 확정하지 못한다. 최신 CI와 공개 상태를 대조해 게시 누락을 추정하지 않았다.

읽기 전용 서명 POST /ready에 네트워크/timeout/5xx만 5초·20초 간격, 총3회 상한을 적용했다. 시도별 안전한 실패 코드·HTTP 상태·허용한 transport 코드를 남기며 인증/403/429/할당량/사용량/프로그램 오류는 재시도하지 않는다. claim/report/publish 쓰기와 원문 요청은 이 재시도에 포함하지 않는다. 5xx 상태에 인증·할당량 코드가 실려도 중단하는 회귀를 포함했다.

최신 [CI](https://github.com/hoseonkwak/animation-Ex/actions/runs/48766386250)는 전체 포맷·타입·lint·단위/계약 검사·실제 브라우저 fixture·Production 배포를 통과했다. CI 내부 publish-self-hosted의 실제 프로그램 보고와 별도 [게시 복구 수동 실행](https://github.com/hoseonkwak/animation-Ex/actions/runs/48767781325)을 대조했다. 복구 결과는 대상/실제 공개0·complete=true이며 새 항목이 공개됐다는 의미가 아니다. 중간 d56b0c8d CI의 공개 job은 더 최신 커밋이 생겨 프로그램을 건너뛰었으므로 job 성공을 공개 실행으로 잘못 세지 않았다.

## 운영 공개·runtime 대조와 남은 일

- 공개 전체 **3110개**. 기존 기준3009와 12/9 유입102의 자체 실행53(원본 비교13·별도 재구성40)/CodePen48/비공개1을 구분한다. 이후 유입15개는 아직 비공개다.
- 이번 점검의 신규 공개0·자체 실행 교체0. 이전 원본 비교 누계13개의 API 버전과 **runtime 64파일 SHA/bytes/CSP**를 새로 읽기 대조했다. 새 브라우저 비교를 수행했다고 주장하지 않는다.
- 운영 전체 selfHosting 상태는 개별 행으로 읽어 집계했다. blocked 안의 이미 재구성한40개를 미전환 공개 수로 합산하지 않는다. 원문·lease·인증값·비교 PNG는 공개하지 않는다.
- WSSS 일요일·The Animated Web 월요일·CodeMyUI 화요일 주간 점검은 오늘 대상이 아니며 지난48시간 새 실행은 없다. 마지막 성공 실행과 링크는 증거 JSON의 workflow 관측에 보관했다. Codrops·FreeFrontend는 비활성을 유지했고 요청/우회하지 않았다.
- 남은 일은 외부 CSS·폰트·이미지를 보존하는 포장, 그 뒤 실제 원본 비교·배포·공개다. Raw404/접근 제한·7일 기사 재점검과 GitHub 예약 시작 지연은 각각 다른 원인으로 유지한다. 반복 보고는 종료하지 않는다.

상세 실행·안전한 artifact 링크·소스별 전체 지표·D1 전후·실제 API/runtime 검사는 [증거 JSON](DAILY_INGESTION_2026-12-11.json)을 참고한다.

## 안전한 artifact와 실제 공개 job

- [48578996929 · editorial-result-codepenblog](https://github.com/hoseonkwak/animation-Ex/actions/runs/48578996929/artifacts/16421925273)
- [48578996929 · editorial-result-csstricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/48578996929/artifacts/16421042748)
- [48765710734 · editorial-result-codepenblog](https://github.com/hoseonkwak/animation-Ex/actions/runs/48765710734/artifacts/16513656094)
- [48765710734 · editorial-result-csstricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/48765710734/artifacts/16512701547)
- [48765952384 · automatic-self-hosting-48765952384](https://github.com/hoseonkwak/animation-Ex/actions/runs/48765952384/artifacts/16513513940)
- [48767781325 · self-hosted-publication-48767781325](https://github.com/hoseonkwak/animation-Ex/actions/runs/48767781325/artifacts/16512743409)
- [48766386250 · self-hosted-publication-48766386250](https://github.com/hoseonkwak/animation-Ex/actions/runs/48766386250/artifacts/16512932783)

- [최신 CI 내부 실제 공개 job](https://github.com/hoseonkwak/animation-Ex/actions/runs/48766386250/job/149922321036): ready 조회1회·오류0·공개0.
