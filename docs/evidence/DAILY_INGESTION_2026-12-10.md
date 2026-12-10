# 2026-12-10 수집·자체 실행·공개 점검

점검 완료: **2026-12-10 20:08:23 KST**. GitHub 실행 로그·job·안전한 artifact, 운영 D1의 SELECT와 공개 API/runtime를 대조했다. SQL 쓰기는 0행이다. 새 브라우저 원본 비교를 이 점검에서 수행했다고 기록하지 않는다.

## 예약 지연과 실제 보완 실행

오늘 Spark 09:53, Editorial 10:11, 자동 변환 11:41, 게시 복구 12:17 KST의 예약 실행 기록은 확인되지 않았다. workflow는 active이고 원격 기본 브랜치는 master/93e1b702다. 시작되지 않은 이벤트의 원인은 미확정이며 스케줄러가 고쳐졌다고 표시하지 않는다. 새 Editorial RSS의 첫 **예약** 성공 증거도 미완료다.

누락된 수집은 기존 workflow를 출처별로 한 번 수동 보완했다. 당일 schedule/manual 실행을 먼저 조회하고 로컬 한 번 실행 표식과 기존 concurrency·checkpoint·중복 검사를 유지했다. 신규 수집은 D-085에 따라 analyzing/draft이며 수집 성공을 공개 성공으로 바꾸지 않았다. 예약 성공과 수동 보완은 구분한다.

| 출처          | workflow 시작           | accepted / duplicates / failed | 확인 범위                                   | 기처리 / 신규 대상 | 결과·0건 사유  |
| ------------- | ----------------------- | ------------------------------ | ------------------------------------------- | ------------------ | -------------- |
| CodePen Spark | 2026-12-10 19:46:54 KST | 0 / 0 / 0                      | 10호 / 59호-Pen 항목 / 전역 고유 Pen 미기록 | 59 / 0             | NO_UNSEEN_PENS |
| CodePen Blog  | 2026-12-10 19:46:56 KST | 0 / 0 / 0                      | 100글 / 64링크 / 62고유 Pen                 | 64 / 0             | ALL_DUPLICATES |
| CSS-Tricks    | 2026-12-10 19:46:56 KST | 12 / 0 / 0                     | 7글 / 12링크 / 12고유 Pen                   | 0 / 12             | 신규 대상 발견 |

Spark와 Blog는 **정상 실행, 신규 0건**이다. Spark는 기존 10호의 59개 호-Pen 항목이 전부 기처리였다. Blog는 64개 링크가 전부 기처리여서 등록 API에 보낸 새 대상이 없다. 따라서 Blog의 ALL_DUPLICATES는 API duplicates=0과 충돌하지 않는다. Spark의 discoveredPens는 호별 external ID 기준이며 전체 canonical 고유 Pen 수는 현재 로그에 없어 추정하지 않았다.

CSS-Tricks의 **신규 후보 12개**는 수집에 성공했지만 공개되지 않았다. D1에서 draft/analyzing/blocked=12, 공개 상세 API 12개는 모두 404임을 확인했다. 이 서비스의 비공개 404와 아래 원문 리소스 404는 서로 다른 관측이다.

- [Spark 보완 실행](https://github.com/hoseonkwak/animation-Ex/actions/runs/48528577980)
- [Editorial 보완 실행·출처별 Summary](https://github.com/hoseonkwak/animation-Ex/actions/runs/48528582708)

## 지난 48시간과 늦은 실행

- [12/8 20:26:56 KST Spark 예약](https://github.com/hoseonkwak/animation-Ex/actions/runs/48049849356): 10호·새 호 0, accepted/duplicates/failed=0/0/0, 구형 호 단위 건너뛰기의 NO_NEW_ISSUES였다. 현재의 Pen 재대조 결과와 동일시하지 않는다.
- [12/9 15:53:42 KST Spark 수동 보완](https://github.com/hoseonkwak/animation-Ex/actions/runs/48247382028): 10호·59항목·기처리39/대상20, accepted/duplicates/failed=20/0/0. 이전 보고의 결과이며 오늘 신규로 더하지 않는다.
- [12/9 16:00:42 KST Editorial 수동](https://github.com/hoseonkwak/animation-Ex/actions/runs/48248345968): Blog 100글/64링크/62고유 Pen·기처리0/대상64·62/2/0, CSS-Tricks 8글/20고유 Pen·기처리0/대상20·20/0/0. 역시 이전 결과다.
- [이전 보고 후 늦게 시작된 12/9 21:08:16 KST Spark 예약](https://github.com/hoseonkwak/animation-Ex/actions/runs/48298482478): 정상 실행, 신규 0건. 10호·59항목·기처리59/대상0·0/0/0, NO_UNSEEN_PENS. 오늘 보완 실행도 같은 기처리 결과를 확인했다.

## 자동 코드 확보·원본 비교·공개

아래 시각은 workflow 이벤트 생성이 아닌 로그에 기록된 변환 프로그램 시작이다. prepared/ready는 배포 준비이며 실제 공개 수가 아니다. 반복 검사가 같은 후보를 다시 검사하므로 claimed/held를 서로 다른 후보의 수로 합산하지 않는다.

| 실행                                                                               | 프로그램 시작           | 모드    | claimed | prepared | held | failed | ready | 프로그램 내 published / 신규 Entry |
| ---------------------------------------------------------------------------------- | ----------------------- | ------- | ------: | -------: | ---: | -----: | ----: | ---------------------------------: |
| [48298715666](https://github.com/hoseonkwak/animation-Ex/actions/runs/48298715666) | 2026-12-09 21:12:45 KST | run     |      20 |        0 |   20 |      0 |     0 |                              0 / 0 |
| [48449398145](https://github.com/hoseonkwak/animation-Ex/actions/runs/48449398145) | 2026-12-10 10:37:26 KST | run     |      50 |        0 |   50 |      0 |     0 |                              0 / 0 |
| [48459997029](https://github.com/hoseonkwak/animation-Ex/actions/runs/48459997029) | 2026-12-10 11:55:44 KST | run     |      24 |       11 |   13 |      0 |    11 |                              0 / 0 |
| [48470944064](https://github.com/hoseonkwak/animation-Ex/actions/runs/48470944064) | 2026-12-10 13:20:52 KST | run     |       2 |        1 |    1 |      0 |     1 |                              0 / 0 |
| [48528887196](https://github.com/hoseonkwak/animation-Ex/actions/runs/48528887196) | 2026-12-10 19:52:22 KST | run     |      12 |        0 |   12 |      0 |     0 |                              0 / 0 |
| [48528920356](https://github.com/hoseonkwak/animation-Ex/actions/runs/48528920356) | 2026-12-10 19:56:11 KST | run     |       0 |        0 |    0 |      0 |     0 |                              0 / 0 |
| [48530778219](https://github.com/hoseonkwak/animation-Ex/actions/runs/48530778219) | 2026-12-10 20:01:27 KST | publish |       0 |        0 |    0 |      0 |     0 |                              0 / 0 |

오늘 보완의 첫 후속 자동 변환은 신규 12개를 claim했으나 완전한 코드 패키지 확보 0·PC/모바일 독립 4회 원본 비교 통과 0·준비 0·보류 12였다. 원문 리소스 HTTP 404가 5개, 구형 Pen의 승인된 코드 확보 경로 미지원이 7개다. 원문 리소스 404를 Pen 전체 삭제로 단정하거나 draft를 공개하지 않았다. 이전 실행들의 코드 확보 수는 별도 카운터가 없어 prepared보다 넓은 확보 수를 추정하지 않았다.

원문 발견 글 두 개를 robots 허용 범위에서 다시 읽어 12개의 실제 Pen 링크와 canonical을 대조했고 모두 일치했다. 발견 parser가 잘못 만든 ID라는 근거는 없었다. CodePen의 다른 경로·인증·실행 위치로 재시도하지 않았다.

- [스타일 쿼리 글](https://css-tricks.com/css-style-queries-as-conditional-modifiers/): 명시 링크 5개, 응답 SHA 56db8485ec52ed92e262abc292a932673a5dcf861efd77a19a27b239d79aefb2.
- [간결한 CSS 기능 글](https://css-tricks.com/7-css-features-for-concise-code/): 명시 링크 7개, 응답 SHA 76b4fd3f2f9e11cf8b2f4553ca04758c1a2e4930009ae572f8732ba56d4bd4e9.

두 번째 자동 변환은 이미 보류된 항목을 다시 claim하지 않고 대상 0개로 정상 종료했다. 별도 [게시 복구 실행](https://github.com/hoseonkwak/animation-Ex/actions/runs/48530778219)도 성공했으며 ready/공개 대상이 없어 실제 공개 0개였다. 이전 복구 workflow의 실패 상태와 구분되는 현재 복구 경로의 빈 실행 증거다.

## 실제 운영 공개 대조

오전 수동 전환의 준비 11개와 1개는 [CI 내부 공개 job](https://github.com/hoseonkwak/animation-Ex/actions/runs/48462734434/job/148869816397), [pointer 공개 job](https://github.com/hoseonkwak/animation-Ex/actions/runs/48471368037/job/148898603897)에서 기존 Entry **12개를 자체 실행으로 교체**했다. D1 전환 시각은 12:21~12:22 KST 11개, 13:29:34 KST 1개다. 새 Entry가 12개 늘어난 것이 아니다.

이전 1개를 포함한 자동 원본 비교 공개 누계는 13개다. 공개 API 버전과 64개 실제 runtime 파일의 SHA/bytes/CSP를 읽기 전용 대조했고 원래 비교 증거와 결합했다. [최신 CI 내부 공개 job](https://github.com/hoseonkwak/animation-Ex/actions/runs/48475612482/job/148912924497)의 성공도 확인했다. GITHUB_TOKEN dispatch 뒤 workflow_run만으로 공개를 추정하지 않았다.

| 범위            | 현재 상태                                                       |
| --------------- | --------------------------------------------------------------- |
| 기존 공개 기준  | 3,009개. 이번 점검에서 전부 새 브라우저 검수를 수행한 것은 아님 |
| 12/9 유입 102개 | 자체 실행53(자동 원본비교13·별도 재구성40), CodePen48, 비공개1  |
| 12/10 신규 12개 | draft12·검증보류12·신규 공개0                                   |
| 전체 공개       | **3,110개** 유지                                                |

이전의 미분류 74개 감사는 12/9 유입 102개의 부분집합이다. 그 감사의 자체 실행52/비공개1/CodePen21을 전체 유입 결과로 확장하지 않는다. 재구성40은 자동 원본 비교 통과13과 구분한다. D1 원본 변환 metadata의 blocked101에는 이미 재구성된40과 비공개1이 포함되어 있으므로 이 값을 미전환 공개 수로 그대로 표시하지 않는다.

운영 체크포인트는 Spark75, Blog64, CSS-Tricks32개의 processed external ID를 유지한다. D1 최신 수집 실행의 trigger는 manual이며 API가 저장한 신규12/실패0과 일치했다. SQL 쓰기·lease/토큰 조회는 수행하지 않았다.

## 주간 보관 출처와 중단 정책

WSSS는 일요일 10:37, The Animated Web은 월요일 10:17, CodeMyUI는 화요일 10:37 KST이므로 오늘은 주간 예약 대상이 아니다. 지난 48시간의 이전 보관 실행은 증거 JSON의 workflow 기록과 대조한다. Codrops·FreeFrontend는 접근 차단으로 비활성이며 요청·재시도·다른 실행 위치 사용을 하지 않았다.

원문 작업 폴더·비교 PNG·lease·토큰은 공개하지 않는다. 이 보고서는 API·코드/배포 증거 metadata와 제품 상태를 기록하며 이미지·영상을 실행 화면으로 대체하지 않는다. 새 RSS 첫 예약 성공은 여전히 후속 확인 대상이며 이 반복 점검은 종료하지 않는다.

## 안전한 결과 artifact

- [editorial-result-codepenblog](https://github.com/hoseonkwak/animation-Ex/actions/runs/48528582708/artifacts/16397857125)
- [editorial-result-csstricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/48528582708/artifacts/16397787151)
- [automatic-self-hosting-48528887196](https://github.com/hoseonkwak/animation-Ex/actions/runs/48528887196/artifacts/16396413607)
- [automatic-self-hosting-48528920356](https://github.com/hoseonkwak/animation-Ex/actions/runs/48528920356/artifacts/16398309876)
- [self-hosted-publication-48530778219](https://github.com/hoseonkwak/animation-Ex/actions/runs/48530778219/artifacts/16397544486)

Spark에는 현재 별도 결과 artifact가 없어 실행 로그를 근거로 사용했다. Editorial은 출처별 Summary와 JSON artifact가 있다. 상세 집계·D1 읽기 관측·공개 API 대조는 [증거 JSON](DAILY_INGESTION_2026-12-10.json)에 보관한다.
