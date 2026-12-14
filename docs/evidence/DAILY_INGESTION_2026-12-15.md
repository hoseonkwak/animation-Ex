# 2026-12-15 수집·자체 실행·공개 일간 점검

확인: **2026-12-15 08:25:27 KST**. GitHub 실행 로그·안전한 artifact·운영 D1 SELECT·공개 API·실제 runtime 바이트를 대조했다. 직접 DB 쓰기는 0행이며 수집/공개/재검사 API를 새로 실행하지 않았다. 일일 보고는 계속 유지한다.

## 지난 48시간 예약 수집

**정상 실행, 신규 0건.** 세 출처 모두 accepted/duplicates/failed=0/0/0이며 sourceFailed도 0이다. 수집 미실행과 기처리/대상 없음은 구분한다.

| 출처                                                                                | 실제 시작(KST) | accepted/duplicates/failed | 확인 범위                   | 기처리/신규 대상 | 0건 사유 또는 결과 |
| ----------------------------------------------------------------------------------- | -------------- | -------------------------- | --------------------------- | ---------------- | ------------------ |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/49118453814)        | 12-13 22:58:07 | 0/0/0                      | 10호·59 호-Pen 항목         | 59/0             | NO_UNSEEN_PENS     |
| [CodePen Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/49121044460) | 12-13 23:22:59 | 0/0/0                      | 본문100글·62고유 Pen·64링크 | 64/0             | ALL_DUPLICATES     |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/49121044460)   | 12-13 23:22:59 | 0/0/0                      | 피드15글·본문0글·0고유 Pen  | 0/0              | NO_DUE_ARTICLES    |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/49315942085)        | 12-15 00:00:17 | 0/0/0                      | 10호·59 호-Pen 항목         | 59/0             | NO_UNSEEN_PENS     |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/49323246594)   | 12-15 00:33:45 | 0/0/0                      | 피드15글·본문1글·0고유 Pen  | 0/0              | NO_CODEPEN_LINKS   |
| [CodePen Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/49323246594) | 12-15 00:33:45 | 0/0/0                      | 본문100글·62고유 Pen·64링크 | 64/0             | ALL_DUPLICATES     |

Spark의 59는 호-Pen 항목 수다. 전역 canonical 고유 Pen 수가 별도로 기록되지 않아 59고유 Pen이라고 쓰지 않았다. Blog의 기처리64는 링크 단위이며 이번 API duplicates=0과 다르다. CSS-Tricks 최신 실행은 새/변경·재점검 대상 본문1글을 실제 읽었지만 CodePen 링크가 없었다. 앞선 실행은 재점검 시점이 된 글이 없었다. 각 결과의 status·counts·zeroReason·checkpoint를 D1과 일치 확인했다.

## 이전 보고 뒤 늦게 도착한 실행

12/11 19:57 KST 일간 보고 후의 실행 중 지난48시간 밖에 있는 회차도 누락하지 않았다. 아래 신규1을 오늘 신규로 중복 합산하지 않는다.

| 출처                                                                                | 실제 시작(KST) | accepted/duplicates/failed | 확인 범위                   | 기처리/신규 대상 | 0건 사유 또는 결과 |
| ----------------------------------------------------------------------------------- | -------------- | -------------------------- | --------------------------- | ---------------- | ------------------ |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/48819143246)        | 12-12 00:55:52 | 0/0/0                      | 10호·59 호-Pen 항목         | 59/0             | NO_UNSEEN_PENS     |
| [CodePen Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/48823773686) | 12-12 01:20:14 | 0/0/0                      | 본문100글·62고유 Pen·64링크 | 64/0             | ALL_DUPLICATES     |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/48823773686)   | 12-12 01:20:14 | 1/0/0                      | 피드15글·본문1글·1고유 Pen  | 0/1              | 신규 후보 저장     |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/48989822182)        | 12-13 00:10:56 | 0/0/0                      | 10호·59 호-Pen 항목         | 59/0             | NO_UNSEEN_PENS     |
| [CodePen Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/48992098722) | 12-13 00:33:11 | 0/0/0                      | 본문100글·62고유 Pen·64링크 | 64/0             | ALL_DUPLICATES     |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/48992098722)   | 12-13 00:33:11 | 0/0/0                      | 피드15글·본문0글·0고유 Pen  | 0/0              | NO_DUE_ARTICLES    |

[12/12 01:20:14 RSS 예약](https://github.com/hoseonkwak/animation-Ex/actions/runs/48823773686)의 CSS-Tricks 신규1은 analyzing/draft로 저장됐다. [01:21:56 후속 전환](https://github.com/hoseonkwak/animation-Ex/actions/runs/48824103941)은 **claim1·코드 확보1·포장0·PC/모바일 4회 원본 비교 통과0·보류1·실패0·ready0·공개0**이었다. 이유는 EXTERNAL_RESOURCE_NOT_BUNDLED다. 준비 기준은 7f962028이고 generatedCommit은 없다. 이후 실제 운영 배포본 890bf8ea와 동일한 준비 commit인 것처럼 기록하지 않는다.

## 오늘 예약 시각과 주간 출처

점검 시각은 12/15 **Spark 09:53 / Editorial 10:11 / CodeMyUI 10:37 KST 예정 전**이다. 오늘 예정 이후 미시작/지연으로 판정하지 않고 중복 수동 실행도 하지 않았다. 마지막 성공은 Spark **12/15 00:00:17**, RSS **00:33:45**다. 과거 예정 회차의 정확한 귀속은 GitHub 로그만으로 단정하지 않는다. 실제로 자정/밤에 시작한 이력이 있으므로 정시 시작이 복구됐다는 증거로 보지 않는다. workflow 상태는 모두 active다.

- WSSS는 일요일: [12/13 23:57:45](https://github.com/hoseonkwak/animation-Ex/actions/runs/49124642013) 성공, 0/0/0, Animation/GSAP checkpoint 누계15 유지. 누계15를 이번에 읽은 글15로 바꾸지 않는다.
- The Animated Web은 월요일: [12/15 00:40:09](https://github.com/hoseonkwak/animation-Ex/actions/runs/49324641021)에 늦게 성공, candidates0·0/0/0·checkpoint 누계131. 일일 출처로 합산하지 않는다.
- CodeMyUI는 화요일 10:37 예정 전이다. 마지막 예약 성공은 [12/8 21:17:53](https://github.com/hoseonkwak/animation-Ex/actions/runs/48058181109)이다.
- Codrops·FreeFrontend는 접근 차단 비활성을 유지했다. 재시도·인증/실행 위치 변경·우회 요청을 하지 않았다.

## 자동 변환과 실제 공개

지난48시간 **자동 변환 8회·공개 복구 2회는 모두 성공**했다. 변환 대상이 없었으므로 코드 확보/원본 비교/실제 공개 성공으로 부풀리지 않는다. 보류된 항목을 강제 재시도하거나 재승인을 요구하지 않았다.

| 실행                                                                               | 시작(KST)      | trigger      | claim/코드 확보/포장/4회 비교 통과/보류/실패/ready/공개 |
| ---------------------------------------------------------------------------------- | -------------- | ------------ | ------------------------------------------------------- |
| [49118595288](https://github.com/hoseonkwak/animation-Ex/actions/runs/49118595288) | 12-13 22:59:36 | workflow_run | 0/0/0/0/0/0/0/0                                         |
| [49121221636](https://github.com/hoseonkwak/animation-Ex/actions/runs/49121221636) | 12-13 23:24:41 | workflow_run | 0/0/0/0/0/0/0/0                                         |
| [49124771393](https://github.com/hoseonkwak/animation-Ex/actions/runs/49124771393) | 12-13 23:59:04 | workflow_run | 0/0/0/0/0/0/0/0                                         |
| [49135140084](https://github.com/hoseonkwak/animation-Ex/actions/runs/49135140084) | 12-14 01:36:43 | schedule     | 0/0/0/0/0/0/0/0                                         |
| [49316328550](https://github.com/hoseonkwak/animation-Ex/actions/runs/49316328550) | 12-15 00:02:01 | workflow_run | 0/0/0/0/0/0/0/0                                         |
| [49323772521](https://github.com/hoseonkwak/animation-Ex/actions/runs/49323772521) | 12-15 00:36:07 | workflow_run | 0/0/0/0/0/0/0/0                                         |
| [49324981581](https://github.com/hoseonkwak/animation-Ex/actions/runs/49324981581) | 12-15 00:41:41 | workflow_run | 0/0/0/0/0/0/0/0                                         |
| [49354134643](https://github.com/hoseonkwak/animation-Ex/actions/runs/49354134643) | 12-15 02:57:24 | schedule     | 0/0/0/0/0/0/0/0                                         |

| 공개 복구 실행                                                                     | 시작(KST)      | ready | 실제 공개 |
| ---------------------------------------------------------------------------------- | -------------- | ----- | --------- |
| [49141786708](https://github.com/hoseonkwak/animation-Ex/actions/runs/49141786708) | 12-14 02:39:17 | 0     | 0         |
| [49369691673](https://github.com/hoseonkwak/animation-Ex/actions/runs/49369691673) | 12-15 04:12:41 | 0     | 0         |

최신 배포 근거 [CI 48944989645](https://github.com/hoseonkwak/animation-Ex/actions/runs/48944989645)는 **890bf8ea**의 Production 배포/스모크와 내부 publish-self-hosted의 실제 Publish deployed self-hosted examples를 모두 성공했다. 프로그램 보고의 ready0·공개0·complete=true를 확인했다. GITHUB_TOKEN dispatch 뒤 workflow_run만으로 공개를 주장하지 않았다. 이번 점검 중 신규 배포나 신규 공개를 수행한 것은 아니다.

## 운영 상태와 판정 한계

- 공개 **3,062개** = 기존 기준3,009 + 이후 유입의 자체 실행53(이전 원본 비교13·별도 재구성40). 신규 후보 accepted와 공개 수는 다르다.
- 기존 유입102개는 공개 내부실행53·D-090 draft복귀48·빈 템플릿 unpublished1이다. 각 상세 API의 200/404/410을 대조했다. 12/12에 의도적으로 제외한48개를 이번 수집 실패 또는 예기치 않은 공개 감소로 기록하지 않는다.
- 그 이후 유입은 **16개 비공개**: 외부 의존성 포장 보류11·원문404 보류5. 이전 보고15개에 늦게 들어온 위 CSS-Tricks1이 더해졌다. 총 draft64는 D-090의48 + 이후 유입16이다. ready/lease/queued/retryable는 0이다.
- 공개 중이나 원래 확보 실패 metadata를 유지하는40개는 검증된 별도 재구성으로 제공된다. 이를 다시 미전환 공개40개로 세지 않았다.
- 기존 원본 비교13개의 공개 API 버전·canonical·D1 state/version과 **runtime 64파일 SHA/bytes/opaque sandbox CSP**가 일치했다. 새 PC/모바일 화면 비교를 수행했다고 주장하지 않는다.
- 구형 auto_publication 테이블은 run published4/no-batch53, batch published4, item published22/awaiting-sample1이다. 역사적 표본 상태1을 현재 D-085 대기나 소유자 추가 승인 필요로 오인하지 않는다.
- 최근 예약 실패나 실제 공개 버전/파일 불일치는 없었다. 새 코드 수선·품질 기준 완화 없이 읽기 대조만 했다. 대신 D-090과 충돌하던 명세/Skill의 오래된 bootstrap 공개 유지 문장을 최신 결정에 맞췄다.

## 증거

상세 회차·출처 지표·checkpoint 대조·runtime 파일 해시·현재 배포 commit은 [안전한 JSON](DAILY_INGESTION_2026-12-15.json)에 기록했다. Spark/WSSS/Animated Web에는 해당 실행 artifact가 없어 로그와 D1을 근거로 썼으며 존재하지 않는 artifact/고유 Pen 수를 만들지 않았다.

- [48823773686 · editorial-result-csstricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/48823773686/artifacts/16543828118)
- [48823773686 · editorial-result-codepenblog](https://github.com/hoseonkwak/animation-Ex/actions/runs/48823773686/artifacts/16542149980)
- [48824103941 · automatic-self-hosting-48824103941](https://github.com/hoseonkwak/animation-Ex/actions/runs/48824103941/artifacts/16542394135)
- [48944989645 · self-hosted-publication-48944989645](https://github.com/hoseonkwak/animation-Ex/actions/runs/48944989645/artifacts/16604439175)
- [49323246594 · editorial-result-csstricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/49323246594/artifacts/16773777514)
- [49323246594 · editorial-result-codepenblog](https://github.com/hoseonkwak/animation-Ex/actions/runs/49323246594/artifacts/16772813072)
- [49354134643 · automatic-self-hosting-49354134643](https://github.com/hoseonkwak/animation-Ex/actions/runs/49354134643/artifacts/16793000329)
- [49369691673 · self-hosted-publication-49369691673](https://github.com/hoseonkwak/animation-Ex/actions/runs/49369691673/artifacts/16796979717)
