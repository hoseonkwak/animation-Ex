# 구형 CodePen 자동 확보 연결 · 2026-12-11

## 구현과 판정 범위

기존 자동 확보기는 짧은 Pen ID를 네트워크 요청 전에 `LEGACY_SOURCE_REQUIRES_APPROVED_IMPORT`로 보류했다. D-089에서는 기존 공개 컴파일 문서의 srcdoc 확보를 포장·원본 비교·CI 공개 경로에 연결했다. 원본 코드 확보, 완전한 패키지, 원본 비교 통과, ready, 실제 공개를 구분한다.

- 유일한 result-iframe, 동일 Pen ID와 canonical을 검사한다. `anon`인 발견 링크는 응답에 실린 실제 작성자 `rpsthecoder`로 귀속을 확인하고 저작 코드·wrapper·SHA를 private 작업 폴더에 보존했다. 원본 코드나 HTML 응답을 증거 문서에 복사하지 않는다.
- 내부 실행에서는 정확한 속성·플랫폼 경로에 맞는 runtime/favicon 노드만 제거하고 UTF-16 변경 구간과 전후 SHA를 감사한다. 원래 CSS·JS·외부 의존성 제한·불투명 sandbox를 유지한다.
- 원본 비교는 실제 공개 wrapper와 실제 srcdoc frame을 새 context에서 읽는다. 저장한 사본을 원본 실행으로 바꾸지 않는다. 저작 바이트·canonical·frame srcdoc SHA를 다시 대조하고 PC/모바일 각 독립 2회의 원본 비교와 기존 공개 게이트를 유지한다.
- 기존 미지원 보류 7개만 slug/canonical과 실패 코드에 결합해 정책당 한 번 재검사한다. 이미 재구성한 예제·접근 차단·UUID 404를 일괄 초기화하지 않는다.

## 읽기 전용 실제 확보

[상세 결과](LEGACY_AUTOMATIC_ACQUISITION_2026-12-11.json)의 공개 응답 검사에서 구형 7개는 **저작 srcdoc 확보 7·완전한 포장 0·원본 비교 통과 0·새 공개 0**이었다. 모두 `cdpn.io/anon/fullpage/{Pen ID}?anon=true&view=`의 HTTP 200 응답에서 동일 ID와 실제 작성자를 확인했다. 확보 성공을 포장·실행 성공으로 집계하지 않았다.

7개는 공통 외부 스타일시트 및 일부 외부 이미지·base를 사용한다. 현재 허용한 독립 실행 패키지에 해당 의존성을 보존하는 처리가 없어 `EXTERNAL_RESOURCE_NOT_BUNDLED`로 보류됐다. 요청한 원문이 없는 상태와 구분되며 임의 샘플 자산이나 외부 허용 확대로 통과시키지 않았다. 해당 리소스를 새로 내려받거나 라이선스를 임의로 추정하지 않았다.

기존 UUID 5개는 12/10의 Raw 404 기록을 유지했다. 그중 첫 예제의 공개 편집기 사전 확인은 이번 작업에서 HTTP 403을 반환했다. 해당 origin의 추가 요청을 중단했으며 다른 endpoint·인증·실행 위치로 대체하지 않았다. 다섯 Pen이 삭제됐다고 결론내리지 않는다. 이 사전 확인 실패를 5개 모두에서 새로 확인한 403으로 보고하지 않는다.

## 자동 검사

- 전체 Vitest 703개 중 최초 실행은 신규 fixture의 필수 failureDetail 누락 1개가 실패했다. 실제 계약에 맞는 설명을 추가한 뒤 해당 35개 계약 검사가 통과했고, 영향받는 확보·계약 95개도 통과했다. 나머지 702개는 전체 실행에서 통과했다.
- 실제 Chromium 기반 검증 83개 통과. 신규 구형 fixture의 실제 HTTP wrapper/frame을 PC·모바일 각각 두 번 실행하고 공개 proof 결합도 통과했다. 원문 변경·403 후 중단·위조한 frame SHA 거절을 포함한다. 이것은 실제 7개 원본의 실행 성공이 아니다.
- TypeScript/production build 통과. 수정 파일 ESLint 통과. 로컬 전체 ESLint에는 작업 전부터 있던 미추적 ingestion/*.js 생성본의 전역 오류가 남아 있어 해당 파일을 변경·삭제하지 않았다. 깨끗한 GitHub checkout의 전체 검사 결과는 아래 운영 증거에 별도 기록한다.

## 운영 반영

구현 검증 후 master 자동 배포와 구형 7개의 정책 재검사 결과를 이 절에 추가한다. 이 문서의 준비 상태는 운영 공개 완료 증거가 아니다.
