# 2026년 12월 31일 수집과 자체 실행

19시 25분 KST 기준 48시간 예약 실행이다. 이전 보고 후 수동 수집은 없었다. 수락은 분석 대기 초안이다. 기처리는 체크포인트에서 제외한 발견 수이고 중복은 등록 시 판정한 수다.

| 실행 시각 KST | 출처 | 글·호 | 고유 Pen | 발견 | 기처리 | 대상 | 수락 / 중복 / 실패 | 결과 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [12-30 16:27:56](https://github.com/hoseonkwak/animation-Ex/actions/runs/52703168744) | CodePen Spark ingestion | 10 | 미제공 | 56 | 56 | 0 | 0 / 0 / 0 | 로그 |
| [12-30 16:50:34](https://github.com/hoseonkwak/animation-Ex/actions/runs/52706362123) | csstricks | 2 | 8 | 8 | 8 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52706362123/artifacts/18222705446) |
| [12-30 16:50:34](https://github.com/hoseonkwak/animation-Ex/actions/runs/52706362123) | smashing | 40 | 24 | 24 | 24 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52706362123/artifacts/18220874548) |
| [12-30 16:50:34](https://github.com/hoseonkwak/animation-Ex/actions/runs/52706362123) | cssirl | 268 | 205 | 209 | 108 | 101 | 19 / 1 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52706362123/artifacts/18222347832) |
| [12-30 16:50:34](https://github.com/hoseonkwak/animation-Ex/actions/runs/52706362123) | bramus | 10 | 4 | 4 | 4 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52706362123/artifacts/18222531094) |
| [12-30 16:50:34](https://github.com/hoseonkwak/animation-Ex/actions/runs/52706362123) | devto | 1 | 5 | 5 | 5 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52706362123/artifacts/18221773466) |
| [12-30 16:50:34](https://github.com/hoseonkwak/animation-Ex/actions/runs/52706362123) | codepenblog | 100 | 64 | 66 | 66 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52706362123/artifacts/18221393441) |
| [12-31 16:31:53](https://github.com/hoseonkwak/animation-Ex/actions/runs/52924092509) | CodePen Spark ingestion | 10 | 미제공 | 56 | 56 | 0 | 0 / 0 / 0 | 로그 |
| [12-31 16:54:14](https://github.com/hoseonkwak/animation-Ex/actions/runs/52926937208) | devto | 8 | 7 | 7 | 1 | 6 | 6 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52926937208/artifacts/18314231105) |
| [12-31 16:54:14](https://github.com/hoseonkwak/animation-Ex/actions/runs/52926937208) | bramus | 10 | 4 | 4 | 4 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52926937208/artifacts/18314600960) |
| [12-31 16:54:14](https://github.com/hoseonkwak/animation-Ex/actions/runs/52926937208) | csstricks | 8 | 20 | 20 | 20 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52926937208/artifacts/18312839824) |
| [12-31 16:54:14](https://github.com/hoseonkwak/animation-Ex/actions/runs/52926937208) | smashing | 40 | 24 | 24 | 24 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52926937208/artifacts/18314047496) |
| [12-31 16:54:14](https://github.com/hoseonkwak/animation-Ex/actions/runs/52926937208) | codepenblog | 100 | 64 | 66 | 66 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52926937208/artifacts/18314445804) |
| [12-31 16:54:14](https://github.com/hoseonkwak/animation-Ex/actions/runs/52926937208) | cssirl | 268 | 205 | 209 | 128 | 81 | 19 / 1 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52926937208/artifacts/18313348799) |

- Spark는 이틀 모두 10호의 발견 56건이 기처리됐다. CodePen Blog, Bram.us, CSS-Tricks, Smashing Magazine도 모두 기처리됐다. DEV는 30일 5건 기처리, 31일 7건 중 1건 기처리로 6건 수락이다. CSS In Real Life는 오늘 대상 81건 중 20건을 시도했다. 운영 D1 수집 기록과 대조했다.
- WSSS는 일요일, The Animated Web은 월요일, CodeMyUI는 화요일 일정이다. 이번 48시간에 주간 실행은 없다.
- [30일 변환](https://github.com/hoseonkwak/animation-Ex/actions/runs/52706677518)은 인수 19건, 확보 18건, 패키징 4건, 보류 19건, 원본 비교 통과 0건이다. 7a27cb6b 기준 [5f72981c 배포와 서명 공개](https://github.com/hoseonkwak/animation-Ex/actions/runs/52732435587)에서 재구성 18건을 신규 공개했다. D1과 공개 API 총 3,310건, 해당 18건의 상세 버전·파일 90개 해시와 조작을 확인했다. [30일 19시 43분 복구 공개](https://github.com/hoseonkwak/animation-Ex/actions/runs/52733377996)는 0건이다.
- 31일 [16시 56분 16초 변환](https://github.com/hoseonkwak/animation-Ex/actions/runs/52927192793)은 25건 인수, 24건 확보, 6건 패키징, 원본 대조 통과·ready·교체·신규 공개·실패 각 0건이다. 외부 리소스 18건, 구형 참조 조건 6건, 출처 신원 불일치 1건이 보류됐다. [18시 49분 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/52942637210)은 인수 0건이다.
- [07시 57분 런타임 점검](https://github.com/hoseonkwak/animation-Ex/actions/runs/52857528144)은 3,310건 연결 오류 0건, 기본 통과 18건, 외부 제한 14건, 실패 0건이다.
- 5f72981c 기준 운영 보류 68건 중 이전 43건은 후보 버전과 실패 사유가 전일과 같았다. 기존 제외 사유를 유지했다. DEV의 pvPBLgm은 출처 신원 불일치, dPWEZop·VYbOMqa·WbjyNQa·PwmgYEJ·XWvvrxQ는 공개 글에 구체적 동작 설명이 없어 제외했다. CSS In Real Life의 yLLGVMQ는 특정 TV 시리즈 로고가 주제여서 제외했다.
- CSS In Real Life 18건은 공개 글에서 동작을 확인해 새로 작성했다. 원본 동일성은 미검증이다. [PC·모바일 각 2회, 총 72회 검사](REBUILT_PREVIEWS_2026-12-31.json)와 썸네일 확인을 마쳤다. 이 기록이 포함된 커밋의 서명 공개와 운영 대조를 거쳐 실제 공개 수를 집계한다.
