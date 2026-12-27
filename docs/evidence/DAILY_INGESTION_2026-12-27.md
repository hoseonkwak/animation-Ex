# 2026년 12월 27일 수집 및 재구성 검증

19시 26분 KST 기준 48시간의 예약 실행이다. 추가 수동 실행은 없었다. 시각은 실행 로그, 요약은 출처별 결과 파일로 연결된다. 수락은 분석 대기 초안이다. 중복 수와 체크포인트 기처리는 서로 다르다.

| 실행 시각 KST | 출처 | 글·호 | 고유 Pen | 발견 | 기처리 | 대상 | 수락 / 중복 / 실패 | 결과 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [12-26 15:51:27](https://github.com/hoseonkwak/animation-Ex/actions/runs/51911698920) | Spark | 10 | 미제공 | 56 | 56 | 0 | 0 / 0 / 0 | 로그 |
| [12-26 16:12:40](https://github.com/hoseonkwak/animation-Ex/actions/runs/51913897095) | smashing | 40 | 24 | 24 | 24 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/51913897095/artifacts/17898946043) |
| [12-26 16:12:40](https://github.com/hoseonkwak/animation-Ex/actions/runs/51913897095) | csstricks | 1 | 1 | 1 | 1 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/51913897095/artifacts/17898577038) |
| [12-26 16:12:40](https://github.com/hoseonkwak/animation-Ex/actions/runs/51913897095) | bramus | 10 | 4 | 4 | 4 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/51913897095/artifacts/17898767345) |
| [12-26 16:12:40](https://github.com/hoseonkwak/animation-Ex/actions/runs/51913897095) | cssirl | 268 | 205 | 209 | 40 | 169 | 7 / 1 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/51913897095/artifacts/17899120323) |
| [12-26 16:12:40](https://github.com/hoseonkwak/animation-Ex/actions/runs/51913897095) | codepenblog | 100 | 64 | 66 | 66 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/51913897095/artifacts/17898028408) |
| [12-26 16:12:40](https://github.com/hoseonkwak/animation-Ex/actions/runs/51913897095) | devto | 8 | 0 | 0 | 0 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/51913897095/artifacts/17897634716) |
| [12-27 15:42:57](https://github.com/hoseonkwak/animation-Ex/actions/runs/52070456457) | Spark | 10 | 미제공 | 56 | 56 | 0 | 0 / 0 / 0 | 로그 |
| [12-27 16:06:02](https://github.com/hoseonkwak/animation-Ex/actions/runs/52072808593) | devto | 8 | 6 | 6 | 6 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52072808593/artifacts/17960569693) |
| [12-27 16:06:02](https://github.com/hoseonkwak/animation-Ex/actions/runs/52072808593) | codepenblog | 100 | 64 | 66 | 66 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52072808593/artifacts/17961168009) |
| [12-27 16:06:02](https://github.com/hoseonkwak/animation-Ex/actions/runs/52072808593) | bramus | 10 | 4 | 4 | 4 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52072808593/artifacts/17960628318) |
| [12-27 16:06:02](https://github.com/hoseonkwak/animation-Ex/actions/runs/52072808593) | smashing | 40 | 24 | 24 | 24 | 0 | 0 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52072808593/artifacts/17960609553) |
| [12-27 16:06:02](https://github.com/hoseonkwak/animation-Ex/actions/runs/52072808593) | cssirl | 268 | 205 | 209 | 48 | 161 | 20 / 0 / 0 | [요약](https://github.com/hoseonkwak/animation-Ex/actions/runs/52072808593/artifacts/17961071963) |
| [12-27 16:06:02](https://github.com/hoseonkwak/animation-Ex/actions/runs/52072808593) | csstricks | — | — | — | — | — | 미집계 | 실행 실패 |
| [12-27 16:42:41](https://github.com/hoseonkwak/animation-Ex/actions/runs/52076626326) | WSSS | — | — | — | — | — | 미집계 | 실행 실패 |

- 오늘 Spark·CodePen Blog·Bram.us·Smashing Magazine·DEV는 모두 기처리로 정상 실행, 신규 0건이다. CSS In Real Life는 대상 161건 중 20건을 수락했다. 어제 DEV는 링크가 없었다. Spark는 고유 수를 별도로 제공하지 않는다. The Animated Web은 월요일, CodeMyUI는 화요일 주간 점검이다. Codrops와 FreeFrontend는 비활성 상태를 유지했다.
- CSS-Tricks는 HTTP 415로 수집을 중단했다. 기존 로그는 실패한 요청 단계를 구분할 수 없다. 요청 목적에 따라 Accept 헤더를 설정하고 오류에 요청 단계를 포함했다. 415 재시도 금지와 진단 정보 제한을 테스트했다. 일요일 WSSS는 robots.txt 연결이 3회 시간 초과돼 본문에 접근하지 않았다. 두 실패는 운영 이력에 기록됐다. 복구 여부는 다음 예약 실행에서 확인한다.
- [전일 재구성 7건](https://github.com/hoseonkwak/animation-Ex/actions/runs/51936067853)은 1c41df90에서 준비하고 715add2c로 공개했다. [bea822ff 배포](https://github.com/hoseonkwak/animation-Ex/actions/runs/52052551146) 후 운영 3,240건을 확인했다. 기준 3,009건 대비 순증과 당일 신규 수락은 별개다.
- [Spark 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/52070551538)과 [예약 변환](https://github.com/hoseonkwak/animation-Ex/actions/runs/52087531220)은 할당 0건이다. [RSS 후속](https://github.com/hoseonkwak/animation-Ex/actions/runs/52072949745)은 20건 할당 및 코드 확보, 12건 패키징, 외부 의존성 8건과 기존 참조 헤더 요구 12건 보류다. 원본 비교 4회 통과·준비·처리 실패·[예약 복구 공개](https://github.com/hoseonkwak/animation-Ex/actions/runs/52093464839)·교체는 모두 0건이다.
- 운영 보류 47건 중 19건을 bea822ff 기준으로 [재구성 76회 검사](REBUILT_PREVIEWS_2026-12-27.json)했다. 출처의 시각 효과와 레이아웃을 독립적으로 재구성했고 원본 동일성은 확인하지 않았다. 햇살 예제의 모바일 가로 넘침은 회전 반경을 줄인 뒤 4회 재검증했다. BabgjVO는 월간 추천 글에 구체적인 움직임 설명이 부족하다. 기존 27건은 신원 불일치, 접근 제한, 추적기, 동작 근거 부족 등 기존 제외 사유를 유지했다. 실제 공개는 이 기록을 포함한 CI의 서명 공개와 운영 대조 후 집계한다.
- [06시 04분 점검](https://github.com/hoseonkwak/animation-Ex/actions/runs/52008490418)은 연결 오류 0건, 기본 15건, 외부 제한 16건, 실패 1건이다. bulk-01m48w79wqe7qd502mshyyd11n의 9773d2e0d842e1b76378에서 사용자 조작 전 오디오 재생이 NotAllowedError를 발생시켰다. c98f85ddeeebab44c878은 처음에 무음으로 정지하며 버튼으로 소리를 켜면 현재 재생 위치에 맞춘다. PC·모바일 각 2회로 초기 정지, 소리 켜기, 다시 음소거, 격리와 오류를 검사했다. 물리적인 스피커 청취는 검사하지 않았다.
