# 전체 자체 실행 전환 완료 검수 · 2026-12-09

## 범위와 구분

공개 목록에서 여는 미리보기 모달과 예제 상세 실행을 대상으로 한다. 전체 3,009개는 원본 비교 활성 1,967개와 재구성 1,042개를 합한 수다. 재구성 중 독립 제작은 110개, 확보 코드 조정은 932개다. 원본 비교와 동등하다고 주장하지 않으며 모든 재구성의 `referenceStatus`는 `not-verified`다.

연습 화면의 원본 코드·원본 실행 참고 패널은 기존 CodePen embed를 유지한다. 연습자가 작성한 코드는 자체 sandbox에서 실행한다. 이번 전환 완료를 서비스의 모든 CodePen 의존 제거로 표현하지 않는다. 이후 새로 수집되는 예제는 별도 수집/검증 파이프라인 대상이며 이 시점의 3,009개 완료 범위와 구분한다.

## 로컬 검증

- [전환 상태](SELF_HOSTED_CONVERSION_STATUS.json): 전체 3,009개, 미전환 0개.
- [재구성 발행 증거](SELF_HOSTED_RECONSTRUCTION_RELEASE.json): 1,042개 반복·기능·정책 검사 통과.
- [실제 기능 입력 증거](SELF_HOSTED_AUTHORED_BEHAVIOR_2026-12-08.json): 버전·sourceSignature·파일 아티팩트와 PC/모바일 크기의 독립 4회 검사를 결합한다.
- 111개 테스트 파일 / 433개 테스트 통과. 앱·Node·Worker 타입 검사와 변경 코드 포맷·린트 통과.
- 양쪽 공개 카탈로그의 실행 파일 10,719개 Git 추적 누락 0개. 독립 저작 원본 330개 파일의 SHA와 Git index 바이트 일치.
- 중간 stage의 `release.complete=false` 시점에 실행한 회귀 검사 1건 실패는 최종 publish 후 전체 433개 재검사로 해소했다. 완료 조건을 완화하지 않았다.

마지막 묶음의 WebGL·GSAP·Vue/Embla·React 갤러리·연기·독립 가창 캐릭터/포스터는 실제 입력, 모달 닫기, 모바일 크기와 터치, 오류·네트워크·경계 검사를 개별 수행했다. 입력이 없는 예제와 GPU 관측, 합성 오디오 신호 검사를 실제 사용자 입력/청취로 혼동하지 않는다.

## 배포와 운영 대조

실행 파일 배포 커밋은 `64c5f9f99482809a4ad652b5a921777d68b13fcf`이다. [CI 및 Production 배포](https://github.com/hoseonkwak/animation-Ex/actions/runs/48224919395)와 [Phase 2 브라우저 검사](https://github.com/hoseonkwak/animation-Ex/actions/runs/48224919207)가 모두 성공했다.

운영 대조를 완료했다. 2026-12-09 **13:04:45~13:11:46 KST**에 [전체 공개 연결 검사](SELF_HOSTED_PUBLIC_COVERAGE_64C5_2026-12-09.json)를 수행해 3,009/3,009개가 통과했고 실패는 0개다. 시작·종료 시 공개 목록 모두 3,009개로 카탈로그와 정확히 일치했다. 모든 상세의 canonical·internal runtimeUrl·version·재구성 고지를 대조했고 진입 HTML의 실제 바이트 SHA·CSP를 확인했다.

[마지막 21개 운영 변경 대조](SELF_HOSTED_RECONSTRUCTION_PRODUCTION_DELTA_64C5_2026-12-09.json)는 API 21개·실행 자산 167개·PC/모바일의 상세/미리보기 4회가 통과했다. [선택 근거](SELF_HOSTED_RECONSTRUCTION_PRODUCTION_SELECTION_64C5_2026-12-09.json)는 직전 운영 검증 커밋과 변경 21개를 고정한다. [기존 운영 증거 계승 집계](SELF_HOSTED_RECONSTRUCTION_PRODUCTION_CHAIN_64C5_2026-12-09.json)는 현재 재구성 1,042개 모두에 대해 커밋 계보·전체 카탈로그 레코드·아티팩트와 파일 배열/검증 수의 정확한 일치를 확인했으며 누락은 0개다. 이 집계 자체는 새 네트워크/실행 검사가 아니다. 재구성 동작의 운영 연결은 동결한 로컬 실제 입력 증거와 운영 파일 SHA가 동일한지 대조하는 방식이며 운영에서 3,009개의 모든 기능을 다시 수동 조작했다는 뜻은 아니다.

첫 최종 커밋은 필수 notice 누락으로 CI 타입 검사에서 중단돼 배포되지 않았다. [실패 원인과 계약 보존](SELF_HOSTED_FINAL_NOTICE_CONTRACT_FAILURE_2026-12-09.json)을 기록했고, 새 포스터 아티팩트 `1a31898680269ae7879a`에서 독립 4회 기능 검사와 재포장을 다시 통과했다. 최종 publish 후 앱·Node·Worker 타입 검사를 캐시 없이 실행하고 전체 433개 테스트를 재검사했다.
