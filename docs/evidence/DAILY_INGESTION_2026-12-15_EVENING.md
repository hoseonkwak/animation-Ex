# 2026-12-15 저녁 예약 누락 보완·신규 자체 실행 공개

최종 확인: **2026-12-15 19:47 KST**. 오전 [일간 보고](DAILY_INGESTION_2026-12-15.md) 이후 관측이다. 오전의 신규0을 지우거나 저녁 수동 실행을 예약 성공으로 바꾸지 않는다. [상세 JSON](DAILY_INGESTION_2026-12-15_EVENING.json)에 소스별 로그·checkpoint·안전한 artifact와 D1/API/runtime 대조를 기록했다.

## 오늘 예정 이후 미시작 확인과 제한된 보완

19:29 KST까지 Spark 09:53, Editorial 10:11, 주간 CodeMyUI 10:37 예정 이후의 schedule/manual 실행이 없었다. 이미 있던 자정 Spark 00:00:17·Editorial 00:33:45 성공과 오늘 오전 예정 이후 실행을 구분한다. workflow들은 active이고 원격 기본 브랜치는 master였다. 완료된 과거 실행을 오늘 회차의 정시 성공으로 표시하지 않았다.

실행 중/대기/오늘 보완 이력을 다시 확인하고 각 workflow를 **한 번만** master에서 수동 보완했다. checkpoint와 기존 보류를 초기화하지 않았으며 각 workflow의 수집 fixture가 먼저 통과했다. 이는 GitHub 예약 자체의 복구 성공을 뜻하지 않는다. GitHub 공식 문서는 예약 이벤트의 지연·누락 가능성을 설명하지만 이번 저장소의 플랫폼 내부 원인은 확인되지 않았다. [GitHub 예약 문제 해결 문서](https://docs.github.com/en/actions/how-tos/troubleshoot-workflows#scheduled-workflows-running-at-unexpected-times).

| 출처                                                                                      | 수동 시작(KST) | accepted / duplicates / failed | 확인 범위·기처리·신규 대상                                                                          |
| ----------------------------------------------------------------------------------------- | -------------- | ------------------------------ | --------------------------------------------------------------------------------------------------- |
| [Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/49519018927)              | 19:29:19       | **3 / 0 / 0**                  | 10호, 완료 이력9호, 57 호-Pen 항목 중 기처리54·신규3, checkpoint 누계78                             |
| [CodePen Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/49519024855)       | 19:29:21       | **1 / 0 / 0**                  | 본문100글, 63고유 Pen·65링크 중 기처리64·신규1, checkpoint 누계65                                   |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/49519024855)         | 19:29:21       | **0 / 0 / 0**                  | 정상 실행, 신규0건. 피드15글·본문 대상0, NO_DUE_ARTICLES, checkpoint36 유지                         |
| [CodeMyUI 주간 보완](https://github.com/hoseonkwak/animation-Ex/actions/runs/49519030951) | 19:29:23       | **0 / 0 / 0**                  | 정상 실행, 신규0건. candidates0, checkpoint 누계1140 유지. 누계1140을 이번에 읽은 글 수로 세지 않음 |

Spark의 57은 호-Pen 항목 수이며 전역 고유 Pen 수를 별도로 입증한 값이 아니다. API duplicates0과 checkpoint의 기처리54/64를 구분한다. 새 accepted4의 status/count/checkpoint는 운영 D1과 일치했다. WSSS 일요일·The Animated Web 월요일 결과와 지난48시간 예약 회차는 오전 보고에 있다. 두 출처를 일일 수집에 다시 합산하지 않았다. Codrops·FreeFrontend는 계속 비활성이고 요청/우회하지 않았다.

## 새 후보4개의 자동 코드 확보와 원본 비교

[첫 자동 후속 49519296891](https://github.com/hoseonkwak/animation-Ex/actions/runs/49519296891)은 **claim4·코드 확보3·포장1·PC/모바일 독립 4회 원본 비교 통과1·준비/ready1·보류3·실패0**이었다. 이 단계의 published는0이다. 원문 접근이 제한된 1개를 확보 성공으로 세지 않았다.

| 예제                                        | 확보   | 처리 결과                                            |
| ------------------------------------------- | ------ | ---------------------------------------------------- |
| Grackles at Dawn                            | 성공   | 원본 비교4회 통과, CI 배포 뒤 실제 신규 공개1        |
| Larry — Complete SVG Cloth Puppet Rig       | 성공   | EXTERNAL_RESOURCE_NOT_BUNDLED, draft 유지            |
| especially with movement applied (shaders!) | 성공   | BARE_MODULE_SPECIFIER_UNSUPPORTED, draft 유지        |
| Windows Solitaire (CSS-only)                | 미확보 | PUBLIC_RAW_ACCESS_REQUIRED, 유료/제한 안내 보류 유지 |

원문 확보·포장·원본 비교·배포·공개를 별도로 집계했다. 제한 안내나 미지원 의존성을 다른 endpoint·인증·실행 위치로 우회하거나 정적/입력형으로 바꿔 통과시키지 않았다.

중간 후속 [49519351782](https://github.com/hoseonkwak/animation-Ex/actions/runs/49519351782)는 job0개 상태에서 취소됐다. 마지막 [49519415254](https://github.com/hoseonkwak/animation-Ex/actions/runs/49519415254)는 실제 준비 기준1875bfc9로 실행해 추가 claim0·실패0으로 성공했다. 원래 event head aec43d05와 동기화 뒤 실제 base commit을 구분한다. 전역 큐의 네 후보가 첫 실행에서 이미 처리됐으므로 중간 취소를 후보 유실이나 재수집 필요로 판정하지 않았다.

## 실제 신규 공개 성공

**[Grackles at Dawn](https://kwak-motion-lab-production.kwak-motion-lab.workers.dev/examples/pen-01m9wm253ej2q3er8p42y1a6sa)**가 원본 코드 확보부터 실제 서비스 내부 실행 공개까지 완료됐다. CodePen 실행 임베드를 신규 공개 성공의 대체물로 사용하지 않았다.

- 준비 기준 commit: **aec43d05d5b0e658f1ab0cb99be22d116f214768**.
- 생성된 패키지와 실제 배포 commit: **1875bfc9701b282485579c25e77042ef8d4b0c36**.
- runtime 버전: **f02e24f90246735645f8**.
- [원본 비교 증거](automatic-previews/pen-01m9wm253ej2q3er8p42y1a6sa/f02e24f90246735645f8.json): PC 1280×800·모바일390×844 각각 독립2회, 네 실행 모두 통과. 최대 픽셀 차이 **3.450%**, 기준5% 이내. 오류·외부 실행 차단·overflow 없음, opaque allow-scripts 유지.
- [CI 49520010808](https://github.com/hoseonkwak/animation-Ex/actions/runs/49520010808)의 verify·Production 배포·스모크·내부 publish-self-hosted가 모두 성공했다. 실제 프로그램은 **19:42:52~19:42:54 KST에 published1·newlyPublished1·replaced0**을 기록했다. GITHUB_TOKEN의 후속 workflow_run을 기다려 게시한 것이 아니다.
- 동일 패키지의 후속 [CI 49520784833](https://github.com/hoseonkwak/animation-Ex/actions/runs/49520784833)도 성공했고 공개 후처리는 대상0·추가 공개0이었다. 같은 예제를 두 번 늘리지 않았다.
- 운영 D1에서 published/runtime_verified=1/state=published와 버전을 확인했다. 공개 상세 API는 **preview.kind=internal**, 같은 버전·canonical을 반환했다. 그래픽·아트 영역과 Canvas/CSS 기술 태그도 자동 저장됐다.
- 신규 runtime **5파일 모두** 실제 운영 응답의 SHA/bytes/CSP가 패키지와 일치했다. 기존13개까지 포함한 자동 카탈로그 **14개·69파일**도 재대조했다.

원본 비교를 실제 수행한 주체는 자동 러너다. 이번 점검은 결합된 비교 증거와 운영 파일을 읽어 확인했으며 새 브라우저 비교를 다시 수행했다고 주장하지 않는다. 비교 PNG는 Git 무시 stage에만 있었고 공개에는 해시/크기/검증 메타데이터와 제품 썸네일만 남겼다. 원문 작업 폴더·lease·토큰은 올리지 않았다.

## 운영 최종 상태

- 공개 **3,062 → 3,063개** = 기존 기준3009 + 12/9 유입의 공개 자체 실행53 + 이후 유입에서 새로 공개한1.
- 이후 유입 누계 **20개** 중 공개1·draft19다. 미공개19는 외부 의존성12·원문404 5·미지원 bare module1·Raw 제한/유료 안내1이다.
- D-090 검수 복귀48과 빈 템플릿 unpublished1은 별도로 보존한다. 이후 유입 draft19와 기존 검수 복귀48을 합쳐 신규 후보67이라고 쓰지 않는다.
- 오늘 예약의 예정 이후 미시작 원인은 미확정이다. 수동 보완 성공·신규 자동 공개 성공과 정시 예약 복구를 혼동하지 않는다. 앞으로 늦게 도착하는 scheduled 회차도 별도로 확인하며 반복 점검은 유지한다.

## 안전한 artifact

- [수집 결과 · CodePen Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/49519024855/artifacts/16867866856)
- [수집 결과 · CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/49519024855/artifacts/16867143819)
- [자동 변환 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/49519296891/artifacts/16867922406)
- [첫 CI 실제 공개 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/49520010808/artifacts/16870070273)
- [후속 CI 추가 공개0 확인](https://github.com/hoseonkwak/animation-Ex/actions/runs/49520784833/artifacts/16869776038)

Spark·CodeMyUI는 이 실행에 별도 artifact가 없어 workflow 로그와 D1을 근거로 썼다. 없는 Summary 지표·고유 Pen 수·artifact 링크를 만들어 채우지 않았다.
