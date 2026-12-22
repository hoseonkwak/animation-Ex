# 2026-12-22 수집 범위 확대와 툴팁 자동 공개

한국 시간 기준. 수동으로 수집을 시작했고 후속 전환은 자동 실행됐다. 동작 검사 보완 뒤 한 번의 재검사를 수동으로 시작했다. 정기 예약의 첫 성공은 별도로 확인해야 한다.

## 수집과 첫 검사

- [09:15:04 수집](https://github.com/hoseonkwak/animation-Ex/actions/runs/50933106624)에서 DEV cssanimation 1페이지 8글(빈 본문 1) 신규 6, CodePen Blog 100글·64고유 Pen·66링크·기처리 65 신규 1, CSS-Tricks 최신 본문 1글은 링크가 없어 신규 0이었다.
- [09:18:33 과거 페이지 확인](https://github.com/hoseonkwak/animation-Ex/actions/runs/50933684122)에서 CSS-Tricks 3페이지 본문 8글·고유 Pen 23개를 신규 저장했다. 두 실행의 API 중복·실패는 모두 0이다. 사전검사 표본은 더하지 않았다.
- [첫 20건](https://github.com/hoseonkwak/animation-Ex/actions/runs/50933489180)과 [다음 10건](https://github.com/hoseonkwak/animation-Ex/actions/runs/50934050658)에서 원문 14+9건, 포장 5+5건, 첫 검사 공개 0건이었다. 외부 리소스 13, 참조 페이지 제한 9, 허용되지 않은 리디렉션 6, 원본 신원 불일치 1, 동작 증명 필요 1이다.
- 앞서 보류한 27건은 별도다. 외부 리소스 12건과 모듈 1건을 조사해 CSS Highlight 2건의 재포장까지 확인했다. 원본 경고로 화면이 일치하지 않아 공개하지 않았다. 나머지 외부 리소스 10건은 공통 스타일 등 7, 감시 코드 호출 1, 동영상 1, 별도 워크숍 의존성 1이다. 모듈 1건은 복합 모듈 의존성이다. 중첩 문서 7건, 원문 404 5건, 원문 접근 조건 2건은 기존 제한을 유지했다.

## 실제 자동 게시

- [검사 배포](https://github.com/hoseonkwak/animation-Ex/actions/runs/50935856819) 후 [09:38 재검사](https://github.com/hoseonkwak/animation-Ex/actions/runs/50936898820)에서 첫 호버에만 지연을 주는 CSS 버튼 툴팁 1건을 준비했다. 첫 집계의 동작 증명 필요 1건을 다시 검사했으므로 신규 후보 합계는 30이다.
- 준비 기준은 794902f159eb9ae8a5d179f718ddcec28ca26089, 자동 생성·배포는 c03f6a1b63800ec667ae5241a5047a257f4286f7이다. [원본 비교 증거](automatic-previews/pen-01madhy6rezzbcvegbsrb8t8n0/eeb3ef9ea0f7a35a882b.json)에서 1280×800과 390×844 두 번씩 통과했다. 각 실행의 포인터 동작 4단계 비교 차이는 모두 0이다.
- [CI 내부 게시 작업](https://github.com/hoseonkwak/animation-Ex/actions/runs/50937629916)에서 09:50:44에 published 1, newlyPublished 1, 교체 0을 기록했다. [게시 결과](https://github.com/hoseonkwak/animation-Ex/actions/runs/50937629916/artifacts/17495894649).
- 09:52 운영 D1 읽기와 공개 API에서 3,063 → 3,064를 확인했다. [예제](https://kwak-motion-lab-production.kwak-motion-lab.workers.dev/examples/pen-01madhy6rezzbcvegbsrb8t8n0)는 published, runtime_verified 1, internal, 버전 eeb3ef9ea0f7a35a882b이다. 신규 4파일 포함 자동 전환분 15개·73파일의 SHA-256·크기·sandbox 정책이 모두 일치했다. 이번 신규 30개 중 29개는 비공개 보류다.
