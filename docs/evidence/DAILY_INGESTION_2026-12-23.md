# 2026년 12월 23일 수집 및 재구성

한국 시간 12월 21일 19시 34분부터 48시간을 확인했다. [전날 출처별 수집 내역](DAILY_INGESTION_2026-12-22.md)의 22일 16시 08분 Spark, 16시 29분 RSS, 16시 52분 주간 CodeMyUI가 포함된다. 직전 점검 이후 수동 수집은 없었다. WSSS는 일요일, The Animated Web은 주간 일정이다.

## 23일 예약 실행

[15시 43분 15초 Spark](https://github.com/hoseonkwak/animation-Ex/actions/runs/51268586398)는 10호 모두 완료된 호였고 발견 57건 전부 기처리였다. 고유 수는 별도 미제공이다. 신규 대상과 수락, 중복, 실패 모두 0건이다.

[16시 10분 22초 Editorial RSS](https://github.com/hoseonkwak/animation-Ex/actions/runs/51273148216)는 6곳 모두 성공했다. 링크별 기처리와 대상 수에는 같은 Pen의 복수 링크가 포함될 수 있다. 수락은 초안으로 저장된 후보 수다.

| 결과 파일 | 확인 글 | 고유 Pen | 기처리 | 신규 대상 | 수락 / 중복 / 실패 |
|---|---:|---:|---:|---:|---:|
| [CodePen Blog](https://github.com/hoseonkwak/animation-Ex/actions/runs/51273148216/artifacts/17636513821) | 100 | 64 | 66 | 0 | 0 / 0 / 0 |
| [CSS-Tricks](https://github.com/hoseonkwak/animation-Ex/actions/runs/51273148216/artifacts/17635839871) | 2 | 8 | 7 | 1 | 1 / 0 / 0 |
| [DEV](https://github.com/hoseonkwak/animation-Ex/actions/runs/51273148216/artifacts/17636523485) | 8 | 0 | 0 | 0 | 0 / 0 / 0 |
| [CSS In Real Life](https://github.com/hoseonkwak/animation-Ex/actions/runs/51273148216/artifacts/17636922785) | 268 | 205 | 16 | 193 | 8 / 0 / 0 |
| [Smashing Magazine](https://github.com/hoseonkwak/animation-Ex/actions/runs/51273148216/artifacts/17636677763) | 40 | 24 | 12 | 12 | 6 / 0 / 0 |
| [Bram.us](https://github.com/hoseonkwak/animation-Ex/actions/runs/51273148216/artifacts/17637351877) | 10 | 6 | 6 | 0 | 0 / 0 / 0 |

Blog와 Bram.us는 기처리, DEV는 Pen 링크 없음으로 정상 실행, 신규 0건이다. 전날 실패했던 CSS-Tricks가 이번에 정상 응답했다.

## 변환 및 실제 공개 근거

- [전일 재구성 공개](https://github.com/hoseonkwak/animation-Ex/actions/runs/51035422500)는 fef897ec 기준으로 준비하고 197f16af에서 배포했다. 서명 공개 16건, 공개 합계 3,198건과 파일 80개를 확인했다. [오늘 오전 CI](https://github.com/hoseonkwak/animation-Ex/actions/runs/51204099553)는 신규 공개 0건이다.
- [07시 27분 런타임 점검](https://github.com/hoseonkwak/animation-Ex/actions/runs/51186390455)은 연결 오류 0건, 표본 32건 중 기본 통과 14건, 외부 의존 제한 18건, 실패 0건이다.
- [16시 12분 변환](https://github.com/hoseonkwak/animation-Ex/actions/runs/51273486734)은 처리 15건, 코드 확보 9건, 포장 2건, 원본 4회 비교 통과 0건, 보류 15건, 실패 0건이다. 외부 리소스 7건, 미승인 리디렉션 3건, 원문 접근 제한 3건, 참조 헤더 필요 1건, 원본 증거 부족 1건이다. 준비, 교체, 신규 공개 모두 0건이다. [18시 재검사](https://github.com/hoseonkwak/animation-Ex/actions/runs/51292966473)와 [18시 57분 복구 공개](https://github.com/hoseonkwak/animation-Ex/actions/runs/51303581572)는 처리 0건이다.
- 17d60c00에서 검토한 26건 중 CSS In Real Life 7건과 Smashing Magazine 6건을 [독립 재구성 검증](REBUILT_PREVIEWS_2026-12-23.json)했다. PC·모바일 각 2회씩 총 52회다. 원본 동등성 통과로 집계하지 않는다. 새 발광 그래픽과 뉴스레터는 구체적 동작 근거가 부족했다. 기존 11건은 신원 불일치, 추적기, 정적·비모션 또는 동작 근거 부족으로 보류를 유지한다.
