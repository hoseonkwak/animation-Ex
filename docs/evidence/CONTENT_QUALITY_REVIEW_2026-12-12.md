# 2026-12-12 연습 코드 선택·공개 품질 점검

- 운영 읽기 전용 점검: 공개 3,110개. 자체 실행 카탈로그에 없는 CodePen 연결 48개, 그 안에 기본 Embed 제목 12개. 나머지 3,062개를 이번에 모두 새로 실행 검증했다는 뜻은 아니다.
- 기존 공개 102개 bootstrap 예외가 미확보 코드·실행 보류를 가진 채 공개 목록에 남은 것이 기본 제목 잔존 원인이었다. D-090 고정 목록으로 검수 복귀하도록 수정했다. 물리 삭제·원문 변경·기존 확보 실패 초기화는 하지 않는다.
- `Spinning Hello World`는 확보 코드에 실제 Canvas 타일 생성·회전·easing·requestAnimationFrame이 있다. 제목에 Hello World가 있다는 이유만으로 빈 템플릿으로 분류하지 않았다. 실제 기능과 원본 비교 여부는 별개다.
- 코드 선택 문제: internal 경로만 CodeMirror였고 CodePen 경로에는 소스 iframe이 남아 있었다. 소스 iframe을 제거하고 미확보 상태를 명시했다. 자체 실행 참고 화면도 runtimeUrl로 연결했다.
- 실제 브라우저: 자체 코드에서 Ctrl+A를 두 번 눌러도 selection anchor/focus가 코드 textbox 안에 있으며 toolbar 선택과 원본 코드 iframe은 0개였다.
- E2E: HTML 긴 파일·CSS 파일·내 편집기의 전체 선택/복사, 반복 Ctrl+A, 읽기 전용 유지, 원래 줄바꿈, 외부 스크립트 미실행, 미확보/모바일 경로 3건 통과. 참고 실행은 opaque allow-scripts로 검사한다.
- 신규 포장 검사: 빈 문서/기본 Hello World 보류를 추가하고 CSS 도형·실제 애니메이션은 기존 실행 게이트에서 확인한다. 의미 없는 제목의 신규 공개를 서버에서 거절한다.

운영 적용 결과와 CI/배포 증거는 아래에 구분해 기록한다.

로컬 검증: 전체 132개 파일·730개 검사 통과 후 추가한 제목 공개 계약 2건을 포함해 관련 공개/확보 계약 95건을 다시 통과했다. E2E 3건, 기본 콘텐츠 검사 2건, 변경 파일 lint, 최종 typecheck와 production build를 통과했다. 전체 clean checkout 재검사는 CI 결과로 별도 기록한다.

## 운영 화면 확인

- 구현 commit: `944472140380082242002ec0dbcab742715993fc`. [CI와 Production 배포](https://github.com/hoseonkwak/animation-Ex/actions/runs/48942625243)의 verify/deploy-production 성공.
- Production의 `bulk-01m7a55mkq9hc6hmt3da3gnkt2`를 새 연습으로 열고 Ctrl+A를 두 번 누른 결과 코드 선택 anchor/focus 모두 textbox 안에 있었다. 원본 코드 iframe 0개, CodePen iframe 0개, 참고 실행은 해당 immutable runtimeUrl·`sandbox=allow-scripts`였다. 개인 초안 ID나 코드는 증거에 싣지 않는다.
- 같은 예제의 운영 Canvas 실행에서 흑백 텍스트 타일 회전을 직접 확인했다. 기본 정적 Hello World 템플릿으로 오판하지 않았다. 원본 비교 미확인인 기존 재구성 표시는 유지한다.
- Firefox 첫 전체 실행은 테스트 locator가 두 편집기의 scroller를 동시에 고른 문제와 Firefox 미지원 clipboard-read 권한 때문에 2건 실패했다. native copy 이벤트의 실제 텍스트를 검사하고 내 편집기로 scroller를 한정한 `f3615821`에서 로컬 Chrome 4건을 통과했다. 제품 코드 변경과 검사 도구 실패를 구분한다.
- [48개 검수 복귀 실행](https://github.com/hoseonkwak/animation-Ex/actions/runs/48943279133)은 Production 배포 성공 확인 뒤 master에서 시작했다. 실행 시작을 실제 DB 반영 성공으로 집계하지 않는다.
- [수정 후 Firefox 전체 검사](https://github.com/hoseonkwak/animation-Ex/actions/runs/48943060973)는 성공했다. 별도 native copy 이벤트로 HTML/CSS의 실제 전체 텍스트·줄바꿈과 반복 선택·읽기 전용·내 편집기 분리를 확인한다.
- 기존 내부 카탈로그/현재 source canonical/자동 공개 version 결합을 대조했을 때 검수 복귀 대상 외 3,062개의 불일치는 0건이었다. 이는 전체 예제의 화면을 이번에 다시 확인한 수가 아니라 코드 경로 결합 검사다.
- 자체 실행이 있는데 URL 자체가 제목으로 남은 2개도 확인했다. 코드 검수 메타데이터에는 이미 `사진 대신 새 SVG로 만든 레이서 선택`, `선택 메뉴로 만든 사격장`이 있었으나 기존 제목 판정이 URL을 기본 제목으로 보지 않아 적용하지 못했다. v2 제목 보강이 이 두 항목도 처리한다.

## 운영 D1 검수 복귀 대조

2026-12-12 15:50 KST의 읽기 전용 대조에서 공개 **3,062개**, D-090 `draft` 복귀 **48/48개**, 해당 목록의 공개 잔존 **0개**, 감사 기록 **48건**을 확인했다. `CodePen Embed` 공개 제목은 0개였고 URL 제목 2개는 정상 보강 API로 우선 처리하도록 지정했다. 검수 복귀 실행 자체도 성공했다.

v2 전체 재작성으로 불필요한 지연을 만들지 않도록 같은 코드 버전의 v1 구조 분류·정상 제목을 그대로 인정한다. 제목이 기본값이거나 코드 버전이 바뀐 경우에만 다시 보강한다. 대기열/직접 보강 API의 동일 판정을 계약 3건으로 확인했다.

## 최종 결과

- 최종 제품 코드 `2146f6becd0ede57056b67bcf38a765a5741fca3`의 [CI](https://github.com/hoseonkwak/animation-Ex/actions/runs/48944090198)는 verify·Production 배포·공개 후처리 모두 성공했다. [Firefox 전체 검사](https://github.com/hoseonkwak/animation-Ex/actions/runs/48944090065)도 성공했다. 초기 커밋의 전체 메타데이터 재작성 후처리는 취소됐으며 최종 호환 정책과 후처리 성공으로 대체한다.
- [제목 우선 보강 실행](https://github.com/hoseonkwak/animation-Ex/actions/runs/48944148066) 성공 후 운영 공개 제목 3,062개에 서비스의 `isGenericExampleTitle`을 적용한 기본 제목 잔존은 **0개**다. 두 제목은 위의 검수된 한국어 제목으로 바뀌었고 공개 API에서도 `preview.kind=internal`을 확인했다.
- 공개 3,062개·검수 복귀 48개·대상 공개 잔존 0개·감사 기록 48건을 확인했다. 숫자는 신규 수집 수가 아닌 현재 공개/검수 상태다. [구조화한 운영 대조 증거](CONTENT_QUALITY_POSTCHECK_2026-12-12.json)에 기록했다.
- 남은 3,062개 HTML에서 Hello World 문구가 있는 12개를 선별했다. 단순 기본 문구만 보이는 것으로 의심한 VFX 항목은 실제 Canvas 초기화와 포인터 입력의 RGB 분리·스크럽 효과를 운영 브라우저에서 확인했다. 정적 문자열 검색을 실행 성공/실패 판정으로 대체하지 않았다. 전체 3,062개를 새로 화면 검수한 것으로 집계하지 않는다.
