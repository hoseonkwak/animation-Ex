# 자체 실행 전체 확대

## 기존 공개 3,009개 전환 완료 · 2026-12-09 13:11 KST

**2026-12-09 13:11 KST 기준 공개 3,009개 모두 공개 미리보기·상세에서 자체 실행하며 이 묶음의 미전환은 0개다.** 원본 비교 활성 1,967개와 재구성 1,042개(독립 제작 110개·확보 코드 조정 932개)를 구분한다. master/작업 브랜치 푸시와 Production 배포, 전체 운영 API·진입 HTML 3,009개 대조를 완료했다. [최종 검수 문서](evidence/SELF_HOSTED_FULL_CLOSEOUT_2026-12-09.md)에 검증 범위·증거·커밋과 한계를 정리했다. 연습 화면의 원본 참고 패널은 CodePen embed를 유지한다.

D-084 이후 들어오는 신규 수집분은 이 3,009개 검수 묶음에 포함되지 않는다. 원본 실행 미확인·자체 실행 대기를 구분하며 신규 발견을 자체 실행 성공으로 세지 않는다.

아래는 수량과 결정이 바뀐 진행 이력이다.

기준일: 2026-12-03. D-078에 따라 파일럿의 수량 제한을 해제한다. **전체 확대 착수는 전체 전환 완료를 뜻하지 않는다.**

## 원본 비교 기준선 이력 · 2026-12-08

| 구분                     |  수량 |
| ------------------------ | ----: |
| 공개 예제 전체           | 3,009 |
| 원본 코드 확보           | 2,913 |
| 검증 통과 자체 실행      | 2,002 |
| 미전환                   | 1,007 |
| └ 원본 미확보            |    96 |
| └ 실행 보류              |   675 |
| └ 실행 후 화면 비교 보류 |   236 |

- 누적 수선으로 자체 실행은 1,557개에서 2,002개로 445개 증가했다. 남은 1,452개 전환 요청 중 1,007개는 여전히 미해결이다. 공개 전체 수가 늘었다는 뜻은 아니다.
- 마지막 구현 커밋은 `c323b5d`이며 작업 브랜치와 master에 푸시했다. [CI·운영 자동 배포 47949343711](https://github.com/hoseonkwak/animation-Ex/actions/runs/47949343711)와 [Firefox 연습 화면 검사 47949343751](https://github.com/hoseonkwak/animation-Ex/actions/runs/47949343751)이 성공했다. [최종 운영 대조](evidence/SELF_HOSTED_CATALOG_TIMING_PRODUCTION_2026-12-08.json)에서 2,002개 연결·실행 파일 4,790개·CSP·썸네일을 확인했다.
- 검증 통과 버전은 미리보기·상세에서 자체 실행하고, 보류 버전은 기존 CodePen 실행을 유지한다. 원본 링크와 제작자·라이선스 고지는 보존한다. 판정 기준을 낮춰 미전환 항목을 성공으로 집계하지 않는다.
- 최신 개별 원인은 [미전환 분석](evidence/SELF_HOSTED_CATALOG_REPAIR_TRIAGE.json), 버전·파일 해시는 [배포 검증](evidence/SELF_HOSTED_CATALOG_RELEASE.json)에서 확인한다. 원인 분류 수량은 중복을 포함한다. 404만으로 원본 삭제를 확정하지 않는다.

### 병렬 재구성 최신 상태 · D-080/D-081 · 2026-12-08

| 구분                          |  수량 |
| ----------------------------- | ----: |
| 공개 전체                     | 3,009 |
| 원본 비교 이력                | 2,002 |
| 격리 후 활성 원본 비교 패키지 | 1,967 |
| 확보 코드 조정 재구성         |   879 |
| 독립 제작 재구성              |   106 |
| 로컬 공개 패키지 합계         | 2,952 |
| 미전환                        |    57 |

- 이 표는 **로컬 릴리스 목록**이며 전체 완료나 운영 반영 증거가 아니다. 최신 수량은 [전체 대응 상태](evidence/SELF_HOSTED_CONVERSION_STATUS.json)를 따른다. 원본 확보 이력 2,913개는 새 제작 수와 합산하지 않는다.
- 사용자의 병렬 작업 지시에 따라 인터랙션·폼, 시각 효과, 반응형·GSAP 의존성을 세 작업으로 나눴다. 공통 릴리스·발행·운영 대조는 한 담당자가 순서대로 실행해 동시 쓰기를 방지한다.
- 같은 파일의 독립 실행 검증을 재사용한다. PC/모바일 각각 실제 입력·움직임과 독립 재시작 2회, sourceSignature/version/artifactSHA, 오류·화면 경계를 결합한다. 공용 단계에서 실제 파일 해시와 iframe 정책·빈 화면·썸네일을 다시 확인한다. 원본 비교 실패를 성공으로 바꾸지 않는다.
- [시험판 격리](evidence/SELF_HOSTED_TRIAL_QUARANTINE.json) 12개에서 원본 목록 10개와 재구성 목록 2개를 제외했다. 배포 제한 JS 파일도 제거했다. GSAP는 정식 무료 3.15.0 원본 바이트·별도 라이선스로 교체하고 실제 동작을 재검사한 버전만 다시 발행한다. 원본 비교 2,002개라는 과거 사실과 현재 활성 자격을 구분한다.
- [기능 검수](evidence/SELF_HOSTED_AUTHORED_BEHAVIOR_2026-12-08.json), [릴리스](evidence/SELF_HOSTED_RECONSTRUCTION_RELEASE.json), [반복 검수](evidence/SELF_HOSTED_RECONSTRUCTION_REPEAT_VALIDATION.json)에 원본 미검증과 실제 실패를 남긴다. 버튼을 누른 뒤 발생한 이미지·외부 API 오류와 pointer 접근 불가 사례는 실제 입력 검수 결과에 따라 보류했다. [이전 판정 보존](evidence/SELF_HOSTED_RECONSTRUCTION_SUPERSEDED_2026-12-08.json)은 최신 통과 목록이 아니다.
- 자동차 로더의 모바일 전체 궤도 넘침은 실제 크기와 궤도를 조정해 수선했다. [전 구간 경계 검수](evidence/SELF_HOSTED_DRIFT_FULL_ORBIT_BOUNDARY.json)를 통과했다. overflow 숨김으로 덮지 않았다.
- 이전 배포 b15a8d5는 [자동 배포 48025164711](https://github.com/hoseonkwak/animation-Ex/actions/runs/48025164711) 성공과 [78개 API·488개 파일 및 실제 UI 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_SECOND_2026-12-08.json)를 완료했다. 이후 증가분의 운영 여부는 후속 배포·대조로 기록한다.

### 병렬 첫 묶음 운영 확인

- master와 작업 브랜치에 6f74324를 푸시했고 [CI·Preview·Production 자동 배포 48046182172](https://github.com/hoseonkwak/animation-Ex/actions/runs/48046182172)가 성공했다. [310개 운영 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_THIRD_2026-12-08.json)는 재구성 API 310개·파일 1,470개·CSP·썸네일과 PC/모바일 상세·모달·닫기·실제 입력 12개 시나리오를 확인했다. 운영 전체 공개 수는 3,009개이고 이 배포의 자체 실행은 2,302개다.
- 다음 묶음은 로컬 2,356개를 준비했다. 원본 비교 활성 1,992개 + 재구성 364개(독립 제작 100개)로 구성하며 당시 로컬 수량이다. GSAP 시험판 12개는 정식 배포본과 자체 샘플 리소스의 검증 버전으로 전환했다. cut-paper는 확인 가능한 외부 자료의 메타볼/종이층 움직임을 독립 shader로 재구성했으며 원본 코드 복구로 세지 않는다.
- 새 패키지는 RECONSTRUCTION.json의 최상위 decision/referenceStatus/sourceCanonicalUrl 계약을 브라우저 검사·발행 전에 확인한다. 저장소의 새 저작·정식 vendor는 Git 줄바꿈 변환에서 제외해 검증한 원본 바이트를 보존한다. 출처 메타데이터 결함을 고친 버전은 별도 버전/해시와 실제 반복 검사를 다시 거쳤다.

### 첫 재구성 묶음 이력

원본 복구가 어려운 예제의 재구성을 소유자가 승인했다. 원본 비교 통과 **2,002개**와 별도로, 92개를 독립 실행 검사해 **43개**가 PC·모바일·동작 변화·오류 0 및 동일 아티팩트 2회 검사를 통과했다. 로컬 공개 패키지 합계는 **2,045개**, 미전환은 **964개**다. 이 수치는 운영 배포 성공 증거를 대신하지 않는다.

- 재구성은 카드·모달·상세에 표시하며 원본 화면 일치 미검증 안내와 CodePen 링크를 유지한다.
- 폐지된 source.unsplash.com 이미지가 있는 16개는 원본 코드를 보존하고 직접 생성한 로컬 SVG 풍경 이미지로 수선한다. 실제 통과한 버전만 카탈로그에 포함한다.
- 별도 검증: [재구성 릴리스](evidence/SELF_HOSTED_RECONSTRUCTION_RELEASE.json), [반복 검사](evidence/SELF_HOSTED_RECONSTRUCTION_REPEAT_VALIDATION.json), [전체 대응 상태](evidence/SELF_HOSTED_CONVERSION_STATUS.json). 기존 원본 비교 실패 기록은 보존한다.
- 명령: `reconstruct:stage` → 별도 터미널 `reconstruct:serve` → `reconstruct:verify` → `reconstruct:repeat` → `reconstruct:publish` → `reconstruct:summarize`. 각 명령은 `node apps/lab/scripts/self-hosted-catalog.mjs` 뒤에 붙인다.
- 92개 중 나머지 49개도 통과로 간주하지 않는다. 실제 움직임/입력 검사 추가, 모바일 배치 수선, JS·리소스 수선이 남았다. 다른 미전환 항목과 미확보 96개의 사례별 재제작도 계속 필요하다.

아래의 초기 기준선과 단계별 수량은 당시 이력이다. 현재 수량은 위 표와 최신 증거를 따른다.

## 기준선과 실제 제약

- 운영 공개 API의 모든 cursor를 따라 3,009개를 조사했다. 목록과 Discovery 전체 수가 같고 slug가 중복되지 않아야 조사 완료다.
- 기존 자체 실행은 12개다. 공식 Raw 도메인을 UUID로 확인할 수 있는 예제는 55개이며 이 12개도 포함한다. 나머지 2,954개는 구형 Pen ID다.
- 구형 ID의 공식 코드 URL 확장자는 새 Raw 주소로 리디렉션된다. 그러나 그 시작점은 파일럿에서 403 challenge를 반환한 `codepen.io`다. 기존 차단을 재시도하지 않고 `LEGACY_REDIRECT_HOST_ACCESS_BLOCKED`로 기록한다. 이는 2,954개를 각각 요청해 403을 관측했다는 뜻도, 해당 예제가 삭제됐다는 뜻도 아니다.
- 원본 요청에 실패한 25개와 구형 주소 미해결은 별도 상태다. 확보 실패를 미리보기 실행 오류나 삭제 근거로 사용하지 않는다.

## 실행 순서

Node.js 24.12 이상에서 저장소 루트를 기준으로 실행한다.

```powershell
node apps/lab/scripts/self-hosted-catalog.mjs inventory
node apps/lab/scripts/self-hosted-catalog.mjs acquire
node apps/lab/scripts/self-hosted-catalog.mjs runtime
node apps/lab/scripts/self-hosted-catalog.mjs stage
# 별도 터미널에서 검증 서버를 유지한다.
node apps/lab/scripts/self-hosted-catalog.mjs serve
# 서버가 열린 동안 실행한다.
node apps/lab/scripts/self-hosted-catalog.mjs verify
node apps/lab/scripts/self-hosted-catalog.mjs repeat
node apps/lab/scripts/self-hosted-catalog.mjs publish
```

`inventory`는 운영 공개 API만 읽고 D1을 수정하지 않는다. `acquire`는 기존 확보·실패 기록을 보존하고 아직 처리하지 않은 Raw 주소를 한 번에 기본 25개, 최대 50개 처리한다. `SELF_HOSTED_BATCH_SIZE`로 줄일 수 있다. 남은 항목은 `pending`으로 남으며 다음 실행에서 이어간다. 접근 차단된 항목은 자동 재시도하지 않는다.

원본 코드 캐시는 Git 무시 폴더 `.wrangler/self-hosted-raw-pilot`에서 파일럿과 공유한다. 조사 목록은 `.wrangler/self-hosted-expansion`, 전체 범위 패키지와 캡처는 `.wrangler/internal-preview-catalog`에 저장한다. 전체 검증이 파일럿의 패키지·캡처·판정을 덮어쓰지 않는다.

## 판정과 배포

- `SELF_HOSTED_CATALOG_INVENTORY.json`: 전체 수, Raw 주소 확인 수, 구형 주소 미해결 수와 개별 slug.
- `SELF_HOSTED_CATALOG_ACQUISITION.json`: 전체 예제의 `acquired`, `failed`, `blocked`, `pending` 상태, 파일 해시와 오류 원인.
- `SELF_HOSTED_CATALOG_RUNTIME.json`: 확보된 원본 파일의 실행 검사. 배포 허가 증거로 단독 사용하지 않는다.
- `SELF_HOSTED_CATALOG_RELEASE.json`: 실제 배포 패키지의 desktop/mobile 실행과 원본 화면 비교, 파일·캡처 해시.

전체 범위의 화면 비교는 원본과 내부 화면의 시계를 고정하고 동일한 시간 간격으로 전진시킨다. 모든 중간 프레임을 재생하는 `runFor`가 고부하 WebGL에서 정체돼, 양쪽 모두 `fastForward`로 같은 간격을 적용한다. 항목별 120초 제한을 두고 초과하면 `VALIDATION_TIME_BUDGET_EXCEEDED`를 기록한다. 허용 픽셀 차이 5%와 실행·리소스 오류 0 기준은 유지한다. 캔버스·GPU·비동기 의존성으로 비교가 불가능하거나 차이가 큰 항목은 보류한다.

`publish`는 완료된 배포 검증의 버전·아티팩트 해시와 일치한 항목만 공개 디렉터리에 복사하고 기존 배포 카탈로그에 병합한다. 운영 D1의 공개 상태와 원본 URL이 일치해야 런타임 URL에 접근할 수 있다. 공개 중지는 자체 실행에도 그대로 적용된다.

전체 전환 완료 조건은 조사 대상 전부가 자체 실행에 연결되고 운영에서 확인되는 것이다. 미해결·미확보·보류가 남으면 전체 완료로 보고하지 않는다.

## 첫 확대 결과 이력

- 전체 3,009개 중 원본 확보 30개, 실제 확보 실패 25개, 구형 주소 경로 미해결 2,954개다. 미해결 2,954개에 원본 요청을 시도했다고 집계하지 않는다.
- 원본 실행 검사는 확보 30개 전부에 대응한다. 29개 통과, 1개는 모바일 리소스 전송 오류다.
- 실제 배포 패키지는 실행·desktop/mobile 원본 비교를 함께 통과한 27개다. 기존 12개를 포함하므로 순증은 15개다. 미리보기·상세에 같은 버전을 연결하고 공개 전체 수는 변경하지 않는다.
- 보류는 `YIKES!`의 네트워크 대기 시간 초과, `3D Dancing Bugs (Animated)`의 모바일 화면 차이 5.18%, `Snake Cube Roll`의 화면 차이 25.55%/36.17%다. 오류·차이 기준을 완화하지 않는다.
- `script.js`, `normalize.css`의 Raw 404 두 건은 같은 Pen의 공개 빌드 파일에서도 404를 확인했다. 임의 코드나 다른 라이브러리로 채우지 않는다. 403·429 항목은 재시도하지 않았다.

## 운영 반영 확인

- 구현 커밋 `e00aaf2`를 작업 브랜치와 master에 푸시했다. [CI 및 자동 배포 실행 47048849683](https://github.com/hoseonkwak/animation-Ex/actions/runs/47048849683)이 성공했다.
- [운영 증거](evidence/SELF_HOSTED_CATALOG_PRODUCTION_2026-12-03.json): API의 자체 실행 연결 27개, 배포 파일 176개의 SHA-256·sandbox CSP, 썸네일 27개의 검증 캡처 해시를 대조했다. 공개 총수는 3,009개다.
- 신규 Game Boy 예제에서 desktop 1280×800과 mobile 390×844의 실제 상세·모달 실행 및 닫기 후 iframe 제거를 확인했다. CodePen 도메인을 차단한 상태에서 내부 실행의 CodePen 요청은 0건이었다.
- 전체 3,009개 자체 실행 전환은 **미완료**다. 미연결 2,982개는 구형 주소 경로 미해결 2,954개, 원본 확보 실패 25개, 배포 검사 보류 3개로 구성된다.

## 재확보와 전체 일괄 검증

이 절 이후의 최신 수량은 `SELF_HOSTED_CATALOG_ACQUISITION.json`, `SELF_HOSTED_CATALOG_RELEASE.json`과 `SELF_HOSTED_CATALOG_STATUS.json`을 기준으로 한다. 위 27개 운영 반영 기록은 첫 배포 당시의 이력이다.

D-079에 따라 정상 공개 편집기에서 확인한 `cdpn.io` 컴파일 문서를 수집한다. 전체 응답과 `srcdoc` 코드의 해시를 보존하고 같은 제작자의 구형 ID→UUID 별칭만 응답 근거로 인정한다. 빈 HTML, 로그인 안내와 실제 코드 없는 응답은 확보 성공에서 제외한다. 새 403·429에 대한 중지 규칙은 유지한다.

```powershell
# 기존 목록과 확보 체크포인트에서 이어간다.
node apps/lab/scripts/self-hosted-catalog.mjs acquire-legacy
node apps/lab/scripts/self-hosted-catalog.mjs audit
node apps/lab/scripts/self-hosted-catalog.mjs dependencies
node apps/lab/scripts/self-hosted-catalog.mjs stage
# 별도 터미널의 serve를 유지한 채 실행한다.
node apps/lab/scripts/self-hosted-catalog.mjs verify
node apps/lab/scripts/self-hosted-catalog.mjs repeat
node apps/lab/scripts/self-hosted-catalog.mjs summarize
node apps/lab/scripts/self-hosted-catalog.mjs publish
```

`dependencies`는 원본 파일 해시가 같은 체크포인트를 재사용하며 CodePen 정적 에셋과 다른 Pen의 스크립트·스타일도 내부 파일로 보존한다. 실패한 리소스를 이유 없이 재시도하거나 삭제하지 않는다. 프로토콜 상대 주소와 외부 스타일의 폰트·이미지 출처를 검사하고 해당 스냅샷에만 CSP를 적용한다.

실행 중 조합된 이미지 경로나 CDN 리디렉션이 정적 분석에서 누락되면 `discover-resources`로 실제 원본 결과 프레임의 성공 응답을 관측한다. 소스·응답 해시가 같은 관측만 `dependencies`와 `stage`에 반영하고 다시 `verify`한다. CodePen 이미지의 동적 경로는 확인한 파일만 가진 내부 별칭으로 바꾼다. 쿼리 변형이나 특수 경로에는 추측한 별칭을 만들지 않으며 실행 결과가 다르거나 파일이 빠졌으면 보류한다. 과거 제작자 URL이 이름 변경으로 달라진 경우 현재 canonical과 제작자도 라이선스 파일에 보존한다.

새 편집기에서만 제공하는 파일은 `capture-public-editor.mjs`의 임시 loopback 화면으로 공개 WebMCP 읽기 응답을 저장한 뒤 `import-editor`로 검사한다. 수신기는 `127.0.0.1`에만 바인딩하고 일회성 경로·동일 출처 POST·크기·Pen ID·경로·파일 해시를 검사한다. 자격 증명을 읽거나 다른 제작자의 Pen을 수정하지 않으며 공개된 소스만 로컬에 저장한다. 실제 원본 비교가 확보되지 않으면 `PUBLIC_EDITOR_ONLY`로 보류한다.

원본 실행 화면은 이미지로 대체하지 않는다. 검증 캡처는 비교 증거와 목록 썸네일에만 사용한다. 빈 화면끼리 일치해도 성공하지 않도록 렌더링된 내용·픽셀 변화·오류·모바일 오버플로를 함께 검사한다. 저장소 접근 실패에는 프레임 내부의 제한된 임시 메모리만 제공하며 sandbox 권한은 유지한다.

`summarize`는 확보된 각 slug와 실제 배포 패키지의 버전·아티팩트 해시가 정확히 대응하는지 확인한다. 모든 항목의 실행 검사가 끝나지 않았으면 보고서 생성을 거절한다. 보고서의 `basis`는 `exact-packaged-sandbox-release`이며 별도의 Raw 실행 검사를 했다는 뜻은 아니다. 미확보·실행 실패·화면 차이·실제 배포를 합산하지 않는다.

## 재확보 후 일괄 검증 결과

- 조사 대상 3,009개 중 원본 확보 2,907개, 미확보 102개다. 새 공개 편집기 파일도 23개를 보관했으며 일반 HTML/CSS/JS로 가져온 17개와 빌드가 필요한 6개를 구분한다.
- 실제 자체 패키지의 실행 및 PC·모바일 원본 화면 비교를 모두 통과한 항목은 1,557개다. 확보했지만 검증을 통과하지 못한 1,350개는 보류한다. 전체 3,009개 전환 완료는 아니다.
- 배포 대상 실행 파일은 3,747개, 약 64.8 MiB다. 최대 파일은 약 3.2 MiB이며 무료 정적 에셋 수량·단일 파일 제한 안이다. 썸네일은 선택 용도이고 실제 미리보기·상세는 코드로 실행한다.
- 검증기는 리소스와 이미지 디코딩이 끝난 뒤 2.5초·3초 두 프레임을 비교한다. 두 프레임 중 큰 차이를 판정에 사용하고, 모바일은 PC에서 실제 수신한 동일 공개 문서를 재사용해 소스 변경과 불필요한 재요청을 줄인다.
- 새 편집기에서만 확보한 코드는 실행 성공과 별개로 원본 화면 비교가 없으면 보류한다. 빌드가 필요한 파일은 전체 작업을 중단하지 않고 개별 상태로 남긴다.
- 최신 개별 원인과 소스 해시는 [상태](evidence/SELF_HOSTED_CATALOG_STATUS.json), [출처 증거](evidence/SELF_HOSTED_CATALOG_PROVENANCE.json), [배포 검증](evidence/SELF_HOSTED_CATALOG_RELEASE.json)에 기록한다. 운영 배포 성공은 별도 운영 증거로 확인한다.

## 재확보 버전 운영 반영 증거

- 구현 커밋은 `1062a94`이며 작업 브랜치와 master에 반영했다. [CI 및 자동 배포 47261705480](https://github.com/hoseonkwak/animation-Ex/actions/runs/47261705480)이 성공했다.
- [운영 재확보 증거](evidence/SELF_HOSTED_CATALOG_REACQUISITION_PRODUCTION.json): 1,557개 전부의 API 연결·canonical·버전, 실행 파일 3,747개의 SHA-256 및 sandbox CSP, 썸네일 1,557개의 캡처 해시가 일치한다. 공개 총수 3,009개는 유지된다.
- 새로 전환한 Fold와 Goo Toggle의 PC 1280×800·모바일 390×844에서 실제 상세·모달 실행과 닫기 후 iframe 제거를 확인했다. CodePen 실행 도메인을 차단한 상태에서 해당 내부 실행의 CodePen 요청은 0건이다. 이 표본 검증을 운영의 모든 예제에 대한 육안 검사로 표현하지 않는다.
- 로컬 검증: format, typecheck, lint, build, 172개 테스트 및 자체 실행 Playwright 1개 통과. 전체 파일 해시 검사의 수량 증가에 맞춰 해당 검사만 최대 120초를 허용했으며 판정 조건은 유지한다.
- 전체 전환 미완료 항목은 1,452개다: 원본 404 응답 96개, 빌드 필요 6개, 실행 검사 보류 1,211개, 실행은 통과했으나 화면 비교가 보류된 139개. 404 응답만으로 삭제됐다고 단정하거나 예제를 일괄 삭제하지 않는다.

## 전송 경로 및 공개 편집기 빌드 수정

- 프로토콜 상대 CDN 주소가 HTTP 검증 서버에서 HTTP로 해석돼 HTTPS 전용 CSP에 막히던 문제를 수정했다. 알려진 CDN은 경로·라이브러리 버전을 유지한 채 HTTPS로 정규화한다. 다른 호스트는 이미 해당 스냅샷의 HTTPS 출처로 선언된 프로토콜 상대 주소만 정규화하며, 새 출처 권한을 일괄 추가하지 않는다.
- 공개 편집기에서 확보한 classic HTML 조각과 실제 설정 파일을 결합하고 Sass를 컴파일한다. 원본 설정의 명령·플러그인을 실행하지 않으며 Sass의 파일 시스템 import를 거절한다. 원본·파생 코드 해시를 구분해 보존한다. 추가 3개를 확보해 총 확보 수는 2,910개다. 원본 화면 비교가 없는 새 편집기 항목은 실행 성공만으로 배포하지 않는다.
- 재검증 결과 실행·PC/모바일 원본 비교를 모두 통과한 항목은 1,750개로 193개 증가했다. 배포 파일은 4,154개, 약 66.6 MiB다. 공개 전체 수 3,009개는 변경하지 않는다.
- 미전환 1,259개는 원본 미확보 99개, 확보 후 실행 보류 1,010개, 실행 통과 후 화면 비교 보류 150개다. 릴리스 보고서에는 과거 소스 버전의 실패 이력 3개가 추가로 남아 있으므로 단순 보고서 행 수 대신 최신 확보 목록과 slug·버전·아티팩트 해시를 대조한다.
- 단위·계약·수집 검사 177개 통과. 운영 반영 성공 여부는 후속 배포 실행과 운영 파일·API 대조로 별도 기록한다. 위 수량을 전체 전환 완료로 해석하지 않는다.

### 첫 수정 묶음 운영 확인과 의존 파일 추가 복구

- `bac6fa4`를 작업 브랜치·master에 반영했고 [CI·자동 배포 47285798096](https://github.com/hoseonkwak/animation-Ex/actions/runs/47285798096)이 성공했다. [운영 대조](evidence/SELF_HOSTED_CATALOG_TRANSPORT_PRODUCTION.json)에서 1,750개의 API 연결, 4,154개 파일 해시·sandbox CSP와 썸네일 해시가 일치했다. 새 전환분 Spiral·Chill the Lion의 PC/모바일 상세·모달도 CodePen 실행 도메인 차단 상태에서 확인했다.
- 내장 data 폰트의 원래 바이트를 정적 폰트 파일로 추출했다. 실제 파일 형식·크기·해시를 검사하며 `font-src data:`나 추가 출처 권한을 열지 않는다. 폰트 저작권을 원본 Pen의 MIT로 추정하지 않는다.
- 원본 결과 프레임에서 실제 성공한 JS/CSS/JSON 응답 94개를 관측·보관했다. 별도 컴파일 경로에서 404였던 의존 파일도 원본이 정상 수신한 정확한 바이트·응답 URL·부모 문서 해시로 복구한다. 403·429를 재시도하거나 인증 정보를 복사하지 않는다.
- 주석의 `from "retime"` 문구를 bare import로 오인하던 정규식 판정을 JavaScript 구문 분석으로 교체해 추가 1개를 확보했다.
- 최신 확보는 2,911개, 전체 검증 통과는 1,792개다. 기준 1,557개 대비 235개 증가했으며, 첫 수정 묶음 이후 42개가 추가됐다. 배포 파일 4,315개, 약 74.1 MiB다.
- 아직 1,217개가 미전환이다: 미확보 98개, 실행 보류 968개, 실행 통과 후 비교 보류 151개. 이 묶음의 179개 테스트를 통과했다. 이후 운영 배포 확인은 별도 증거로 남긴다.

### 원본 전송 관측과 공개 컴파일 파일 추가 처리

- 두 번째 묶음 `6af784e`의 [CI·자동 배포 47288265598](https://github.com/hoseonkwak/animation-Ex/actions/runs/47288265598)이 성공했다. [운영 대조](evidence/SELF_HOSTED_CATALOG_DEPENDENCIES_PRODUCTION.json)에서 1,792개 API 연결, 4,315개 파일·sandbox CSP·썸네일 해시를 확인했다.
- 일반 HTTP 에셋은 원본 iframe에서 실제 성공한 정확한 HTTPS URL만 정규화한다. 같은 호스트의 다른 경로까지 일괄 바꾸지 않는다. 관측한 전송 경로 84개와 원본·내부 파일 해시를 기록했다. 외부 CSS가 data 폰트를 포함한 경우 CSS도 보관한 뒤 같은 폰트 바이트를 추출한다.
- 공개 편집기 `Build Output`에서 실제 파일을 열고 WebMCP가 반환한 `PenVersionDistFile` 식별자로 컴파일 HTML/CSS/JS를 확보한다. 원본 편집 파일과 컴파일 파일은 별도 JSON으로 보관하고 혼합 입력을 거절한다. HTML importmap이 이미 bare import를 해석하는 경우에는 빌드 누락으로 판정하지 않는다. 설정 스크립트나 유료 Live Preview를 사용하지 않는다.
- 컴파일이 필요했던 6개는 classic 조합·Sass·구문 분석 수정·공개 빌드 파일 확보로 모두 코드 확보 상태가 됐다. 전체 원본 확보는 2,913개, 원본 404 응답은 96개다. 예를 들어 Menja는 공개 Pen 화면에서도 404 안내를 확인했다. 모든 404 항목의 삭제를 확정했다는 뜻은 아니다.
- 추가 20개를 검증해 자체 실행 연결 대상은 1,812개다. 최초 1,557개 대비 255개 증가했고, 배포 파일은 4,368개·약 74.7 MiB다. 공개 전체 수 3,009개는 유지한다.
- 미전환 1,197개는 미확보 96개, 실행 보류 948개, 실행 통과 후 비교 보류 153개다. 새 편집기 23개는 코드 확보와 실제 PC/모바일 원본 비교를 구분해 계속 보류한다. 자체 생성한 참조 화면을 원본의 실제 실행 화면으로 대체하지 않는다.
- [개별 미전환 분석](evidence/SELF_HOSTED_CATALOG_REPAIR_TRIAGE.json)은 최신 slug·버전·아티팩트 해시, 내부 오류, 원본 오류와 실패 조건을 연결한다. 한 예제가 여러 원인을 가질 수 있어 원인별 수량을 합산하지 않는다. 단순 재요청으로 해결되지 않는 원본 오류, 고정 폭 레이아웃, eval·센서·외부 iframe 의존성은 개별 수선과 재검증이 필요하다. 검증기 오류나 비교 불가를 성공으로 바꾸지 않는다.
- format·타입·lint·build와 181개 테스트를 통과했다. 이 절의 최신 운영 반영 여부는 배포 완료 뒤 별도 증거로 기록한다. 전체 자체 실행 전환은 아직 완료되지 않았다.

### 모바일 폭 수선

- 세 번째 묶음 `9b230c0`의 [CI·자동 배포 47291044378](https://github.com/hoseonkwak/animation-Ex/actions/runs/47291044378)이 성공했다. [운영 대조](evidence/SELF_HOSTED_CATALOG_REPAIRS_PRODUCTION.json)에서 1,812개 API 연결과 4,368개 파일·CSP·썸네일 해시를 확인했다. 새 Fidget Spinner Loading과 Drone Delivery 예제의 실제 PC/모바일 상세·모달에서도 CodePen 실행 요청은 0건이다.
- [수선 입력](evidence/SELF_HOSTED_RESPONSIVE_REPAIRS.json)은 기준 커밋의 PC 정상·모바일 overflow·양쪽 원본 비교 통과 항목만 선택한다. 원본 파일 서명이 달라지면 수선을 적용하지 않는다. 모바일 CSS는 폭·최소 폭·미디어 크기를 조정하며 콘텐츠 삭제나 `overflow:hidden/clip`으로 잘림을 감추지 않는다. 스타일은 head에 넣어 body 자식 순서를 보존한다.
- 24개 표본에서 7개를 통과시킨 뒤 같은 조건의 265개에 적용했다. head 삽입 버전으로 전체를 다시 검증해 52개가 통과했다. 화면 차이가 커지거나 여전히 넘치는 항목은 보류한다. 최대 픽셀 차이 5%·오류 0 기준을 유지한다.
- 연결 대상은 1,864개로 기준 1,557개보다 307개 증가했다. 미전환 1,145개는 원본 404 응답 96개, 실행 보류 860개, 실행 후 비교 보류 189개다. 공개 전체 수 3,009개는 그대로다. 182개 테스트와 format·lint 검사를 통과한 묶음이며 운영 배포는 별도 확인한다.

### 가로로 긴 예제의 내부 스크롤 복구

- 네 번째 묶음 `8556262`의 [CI·자동 배포 47293452527](https://github.com/hoseonkwak/animation-Ex/actions/runs/47293452527)이 성공했다. [운영 대조](evidence/SELF_HOSTED_CATALOG_RESPONSIVE_PRODUCTION.json)는 1,864개 API 연결·실행 파일·CSP·썸네일 해시와 신규 두 예제의 PC/모바일 상세·모달 실행을 확인한다.
- 모바일 폭 수선으로 화면 차이가 커지는 고정 폭 예제에는 내용을 삭제하거나 숨기는 대신 iframe 내부 body의 네이티브 가로 스크롤을 제공한다. PC도 넘치는 항목에는 같은 수선을 두 viewport에 적용한다. 원본 파일 서명과 일치하는 개별 수선 입력만 적용한다.
- 모바일 가로 스크롤 157개와 PC도 넘치는 27개를 검사해 각각 103개와 12개가 추가 통과했다. 원본과 자체 실행의 시작 화면 두 시점뿐 아니라 스크롤 끝 화면도 비교한다. 실제 스크롤 이동, 리소스 안정화 후 캡처, 최대 픽셀 차이 5%, 오류 0 조건을 모두 만족해야 한다. 실패 항목을 CSS 잘림이나 비교 면제로 통과시키지 않는다.
- 검증 통과 연결 대상은 1,979개로 최초 1,557개 대비 422개 증가했다. 남은 1,030개는 원본 미확보 96개, 실행 보류 718개, 실행 통과 후 화면 비교 보류 216개다. 공개 예제 전체 수는 3,009개이며 자체 실행 전환 수와 구분한다. 최신 원인은 개별 triage에 남긴다.
- Firefox 연습 화면 회귀검사의 기존 썸네일 경로 기대값을 현재 검증된 자체 실행 버전의 정확한 경로로 수정한다. 이미지 실제 로드·미리보기·편집 진입 검사는 유지한다. 이 묶음의 운영 반영은 후속 CI 및 운영 대조로 별도 확인한다.

### 플랫폼 CSS와 장시간 리소스 로딩 재검증

- 다섯 번째 묶음 `9ac2438`의 [CI·운영 배포 47296301482](https://github.com/hoseonkwak/animation-Ex/actions/runs/47296301482)와 [Firefox 47296301350](https://github.com/hoseonkwak/animation-Ex/actions/runs/47296301350)이 성공했다. 1,979개 연결을 배포했으며 운영 전수 대조는 별도 증거 파일로 기록한다.
- 원본이 사용하는 `public.codepenassets.com`의 정적 CSS·JS를 동일 바이트와 해시로 보관해 prefixfree의 CSS XHR CORS 오류를 해결한다. `font/x-font-woff` 형식도 실제 WOFF/WOFF2 magic을 확인해 추출한다. 불투명 iframe과 CSP는 유지한다. 이 의존성 수선 묶음은 원본 오류·화면 차이 때문에 추가 공개가 없었다. 오류 감소를 배포 성공으로 집계하지 않는다.
- 로컬·원본 오류 없이 네트워크 대기 시간 초과로 보류됐던 22개를 다시 검사했다. 네트워크 유휴 대기를 15초에서 30초로 늘렸으며 전체 항목 제한 120초와 이미지 decode·폰트 로딩·두 시점 비교·픽셀 차이 5%·오류 0 조건은 유지한다. 두 예제가 통과했고 나머지 실패는 그대로 기록한다.
- 최신 통과 대상은 1,981개로 최초 1,557개 대비 424개 증가했다. 미전환 1,028개는 원본 미확보 96개, 실행 보류 668개, 실행 후 화면 비교 보류 264개다. 원인별 triage 수량은 중복을 포함하므로 합산하지 않는다. 원본 오류·화면 차이·404·실제 원본 참조 부재·sandbox 충돌을 단순 대기 해제로 통과시키지 않는다. 전체 자체 실행 전환은 아직 미완료다.

### 마지막 묶음 운영 확인

- `1840bb5`의 CI·Preview·Production 자동 배포와 Firefox 검사가 모두 성공했다. 작업 브랜치와 master는 같은 구현을 가리킨다. 문서 증거 커밋은 배포 코드 변경을 포함하지 않는다.
- [가로 스크롤 묶음 운영 증거](evidence/SELF_HOSTED_CATALOG_PAN_PRODUCTION.json)는 `9ac2438`의 1,979개 API·버전·canonical, 실행 파일 4,726개 해시·CSP, 썸네일 해시를 확인한다. CSS anchor navigation과 Flat CSS Buttons의 PC/모바일 상세·모달도 통과했다.
- [최종 운영 증거](evidence/SELF_HOSTED_CATALOG_FINAL_REPAIRS_PRODUCTION.json)는 `1840bb5`의 1,981개 전부와 실행 파일 4,735개·CSP·썸네일을 대조한다. Orion's Galaxy와 스크롤 음악 예제의 PC 1280×800·모바일 390×844 상세·모달 실행 및 닫기 후 iframe 제거를 확인했다. CodePen 실행 도메인을 차단한 상태에서 내부 실행의 CodePen 요청은 0건이다. 이 표본 검사를 모든 인터랙션의 육안 검수로 표현하지 않는다.
- 최종 로컬 검증은 182개 단위·계약·수집 검사, format·lint와 앞선 타입·build 검사다. Firefox 연습 화면은 로컬 44개와 최종 CI에서 통과했다. 임시 수집 수신기와 패키지 검증 서버는 종료했고 원본 캐시·개별 실패 증거·기존 사용자 `.tmp/`는 보존했다.
- 전체 전환은 미완료다. 남은 1,028개를 삭제하거나 검증 완료로 표시하지 않는다. 96개 원본 미확보, 원본의 오류·리소스 소실, 실제 원본 비교가 없는 새 편집기, sandbox와 충돌하는 기능, 픽셀 차이 및 실행 실패는 개별 증거와 다음 수선 대상으로 남긴다.

## 시점 비교와 외부 폰트 수선 · 2026-12-08

- 기준 커밋 `baff553`의 자체 실행 1,981개·미전환 1,028개에서 이어갔다. 원본 코드·새 공개 예제 수를 추가 확보한 작업으로 집계하지 않는다.
- 자동 반복·음소거 배경 영상은 브라우저의 가상 시계만 고정해도 영상 프레임이 달라졌다. 원본과 내부 모두 2.5초·3초의 seek 완료, 디코딩 준비, 길이·실제 재생 시점을 대조한다. YIKES!는 두 viewport에서 영상 시점을 맞추자 픽셀 차이가 0이 됐다. 실제 서비스의 영상 재생이나 실행 코드를 정지시키는 변경은 아니다.
- 프레임 생략에 따른 JavaScript·WebGL 위치 차이를 확인해 3D 표본과 추가 24개·159개를 프레임 단위로 평가했다. 원본과 내부에 같은 시계를 사용하며 CSS 두 시점·픽셀 차이 5%·오류 0·항목별 120초 제한은 유지한다. 고부하 시간 초과는 원본 코드가 삭제됐거나 실제 오류가 있다는 증거로 쓰지 않는다.
- `application/font-ttf` MIME도 실제 폰트 magic을 확인해 추출한다. 외부 라이브러리가 주입하는 데이터 폰트는 선언된 CDN 패키지의 고정 버전 JS·CSS와 package.json·MIT LICENSE를 확인해 파일로 보관한다. 보안 정책에 data: 폰트를 추가하지 않는다. 원본 파일 서명과 패키지 메타데이터·파일 해시·라이선스를 보존하고 라이선스 경로를 실행 패키지에 포함한다.
- 짧은 패키지 URL이 긴 버전별 CSS 주소의 앞부분까지 덮어쓰던 문제와, 내부에 추출한 폰트 경로를 외부 CSS의 CDN 경로로 다시 해석하던 문제를 수정했다. 새 폰트 수선 패키지에만 정확한 URL 치환·내부 폰트 경로 보존을 적용하고 버전 입력에 변환 방식을 기록한다. 기존 검증 패키지의 변환 방식을 일괄 변경하지 않는다.
- 새 통과분은 같은 버전·아티팩트·시계 방식으로 재실행했다. [재검증 증거](evidence/SELF_HOSTED_CATALOG_REPEAT_VALIDATION.json)의 첫 묶음은 24개 중 20개가 두 번 통과했고 4개는 다시 보류됐다. 폰트 주소 수선 후 추가 1개도 두 번 통과했다. 배포기는 `repeatValidation`의 버전·해시·시계 방식이 맞아야 허용한다. 0/0 기록은 검사 대상이 없는 실행이다.
- 최종 통과 대상은 **2,002개**, 이번 순증은 **21개**다. 미전환 **1,007개**는 미확보 96개·실행 보류 675개·실행 후 화면 비교 보류 236개다. 공개 전체 3,009개, 확보 2,913개는 그대로다. 기존 1,557개에서의 누적 전환 증가는 445개이며 전체 전환 완료는 아니다.
- 배포 실행 파일은 4,790개다. 운영 반영 여부는 후속 CI·배포·실제 API/파일 대조를 별도로 기록한다. [외부 폰트 수선 입력](evidence/SELF_HOSTED_FONT_VENDOR_REPAIRS.json)은 라이브러리 확보와 실제 예제 검증 통과를 구분한다. 원본 비교가 없는 Viscous Liquid와 원본 이미지 404가 남은 대시보드는 라이브러리를 확보해도 보류한다.

외부 폰트 원인을 확인할 때는 수집 fixture를 통과한 뒤 다음 읽기 전용 확보 명령을 사용한다. 선언한 패키지·버전·MIT를 확인할 수 없는 라이브러리는 보관 대상으로 확대하지 않는다.

```powershell
node apps/lab/scripts/capture-font-vendors.mjs capture
```

### 2026-12-08 운영 반영 증거

- 구현 `c323b5d`를 작업 브랜치와 master에 푸시했다. [CI·Preview·Production 배포 47949343711](https://github.com/hoseonkwak/animation-Ex/actions/runs/47949343711)와 [Firefox 연습 화면 검사 47949343751](https://github.com/hoseonkwak/animation-Ex/actions/runs/47949343751)이 모두 성공했다. 로컬 format·lint·typecheck·build와 193개 단위·계약·수집 검사를 통과했다.
- [운영 증거](evidence/SELF_HOSTED_CATALOG_TIMING_PRODUCTION_2026-12-08.json)는 전체 2,002개 API의 내부 실행 URL·버전·canonical, 실행 파일 4,790개 SHA-256·sandbox CSP와 썸네일 해시를 대조한다. 첫 대조는 공개 엔드포인트 읽기 시간 초과로 중단됐고 완료로 기록하지 않았다. 요청 URL을 남기는 제한된 재시도·항목별 체크포인트를 갖춘 검사로 전체를 다시 확인했다.
- YIKES!, 3D Dancing Bugs, 뮤직 버튼 예제의 Chromium PC 1280×800·모바일 390×844에서 상세·모달 실행과 닫기 후 iframe 제거를 확인했다. CodePen 실행 도메인을 차단한 상태에서 내부 실행의 CodePen 요청은 0건이다. 3D 회전 버튼·음악 예제의 테마 체크박스와 버튼 활성 상태 전환도 두 viewport에서 실제 클릭으로 확인했다. iframe의 실제 문서 로드와 바깥 프레임 스크롤을 기다린 뒤 검사했으며, 이를 모든 브라우저·모든 예제의 모든 상호작용 검수로 표현하지 않는다.
- 운영 공개 전체는 3,009개로 유지된다. 추가 21개 전환 후 자체 실행은 2,002개이고 미전환 1,007개는 개별 실패 기록과 기존 CodePen 연결을 유지한다. 전체 전환은 여전히 미완료다. 임시 패키지 검증 서버는 종료했고 원본 캐시와 기존 사용자 `.tmp/`는 보존했다.

### 병렬 추가 묶음 및 운영 기준점

- `56dcecc`의 [자동 배포 48059708297](https://github.com/hoseonkwak/animation-Ex/actions/runs/48059708297)가 성공했다. [운영 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_FOURTH_2026-12-08.json)는 재구성 364개 API·실제 파일 1,873개·CSP·썸네일·PC/모바일 12개 UI 시나리오를 확인했다. 해당 시점 운영 자체 실행은 2,356개다.
- 이후 로컬 증가는 위 표를 따른다. 원본 문서의 누락된 CSS reset, 라이브러리 버전, SVG fragment 참조, 끊어진 이미지, 폼 입력 및 반응형 경계를 사례별로 수선하고 네 번의 실제 기능 증거와 부모의 동일 아티팩트 표면 검사를 결합했다. 초기 화면이 실제로 비어 있던 Perspective는 별도 수선 전까지 보류한다.

### 추가 운영 검증과 남은 작업 재분배

- `8a5eb1f`의 [자동 배포 48072168000](https://github.com/hoseonkwak/animation-Ex/actions/runs/48072168000)가 성공했다. [운영 증거](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_FIFTH_2026-12-08.json)는 재구성 API 517개·파일 2,624개·CSP·썸네일 및 실제 UI 12개를 확인했다. 원본 활성 1,992개와 합친 해당 운영 수량은 2,509개다.
- 다음 로컬 묶음은 위 표의 2,522개다. 의도된 비활성 슬라이드/회전 셔터 2개는 동일 아티팩트의 전환 전후 활성 콘텐츠·컨트롤 경계와 공용 표면 검사를 확인한 별도 검토로 연결했다. raw scrollWidth는 그대로 기록하며 overflow:hidden을 일반 통과 예외로 삼지 않는다. 실제로 글자가 잘리던 메시지는 이 예외에 포함하지 않는다.
- 시각 효과 담당에게 몰린 미착수 150개를 반응형 담당 100개·컨트롤 담당 50개로 나눴다. 원래 item을 그대로 전달하며 기존 진행·동결·보류 항목은 제외했다. 공유 release/catalog는 계속 부모 한 명이 작성한다.

### 2,522개 운영 확인과 fragment 경로 수선

- `50936123`의 [자동 배포 48074013343](https://github.com/hoseonkwak/animation-Ex/actions/runs/48074013343)가 성공했다. [운영 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_SIXTH_2026-12-08.json)는 재구성 530개 API·실제 파일 2,701개·CSP·썸네일 및 12개 UI 시나리오를 확인했다. 원본 활성 1,992개를 합친 운영 자체 실행은 2,522개, 미전환은 487개다.
- D-082는 콘텐츠 파일을 바꾸지 않는 주소 수선이다. [2,522개 index 실제 SHA·첫 base 분류](evidence/SELF_HOSTED_RUNTIME_ENTRY_DOCUMENT_AUDIT.json) 및 [PC/모바일 기존 404 재현·수정 후 무재로드 모달 열기/닫기](evidence/SELF_HOSTED_RUNTIME_FRAGMENT_BROWSER.json)를 별도로 기록했다. routingPassed는 신규 콘텐츠 원본 비교 통과가 아니다.

### 2,570개 로컬 묶음

- 기존 `d9aa6a8d`의 [자동 배포 48075871026](https://github.com/hoseonkwak/animation-Ex/actions/runs/48075871026)와 [530개 API·2,701개 파일 및 UI 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_SEVENTH_2026-12-08.json)는 folder/index 진입 URL 호환 수정의 운영 반영도 확인했다. 이 시점 운영 자체 실행은 2,522개다.
- 다음 로컬 묶음은 재구성 578개 + 원본 활성 1,992개 = 2,570개이며 운영 배포 증거와 구분한다. 원본 CSS hover가 일반 검사 타깃에서 빠졌던 6개는 실제 hover·스타일·픽셀·마우스 이탈·무스크롤 조건으로 네 번 확인했다. 위치만 변하는 글자는 관측 속성에 top/right 등이 빠졌던 하니스 문제를 교정했으며 예제 코드를 바꾸어 성공을 꾸미지 않았다.
- 자동차의 원래 장식 actor와 케찹의 전환막은 source/artifact와 실제 scene/복귀 경계를 따로 검토했다. raw scrollWidth를 정상 폭으로 바꾸지 않고 정확한 원본/버전의 경우만 연결한다. 초기 빈 SVG burst에는 관련 사용 안내를 추가한 별도 버전을 확인했다.
- 반응형 공식 두 번째 묶음 4개는 exact-origin GET/HEAD 요청 기록을 남긴 새 strict 기능 검사로 재결합하고 공용 표면도 다시 검사했다. 이전 hostname 기반 라우팅 검사를 exact-origin 검사로 소급해 주장하지 않으며 원래 snapshot CSP 제한과 실제 오류 없음의 사실은 보존한다. 다른 기존 묶음의 강화 재검사는 새 파일로 별도 누적한다.

### 병렬 후속 묶음 · 2026-12-09

로컬 검증 통과는 2,631개이며 새 61개는 다음 배포 대상이다. 직전 운영 배포 `16fdc1b`의 [578개 재구성 운영 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_EIGHTH_2026-12-08.json)는 API 578개·실행 파일 2,950개·PC/모바일 UI 12개 시나리오를 확인했다. 기존 재구성 97개는 코드와 버전을 바꾸지 않고 동일 출처·동일 snapshot·GET/HEAD 제한을 적용한 388회 실행으로 추가 대조했다. 원래 개별 기능 검수 근거는 덮어쓰지 않는다.

### 후속 검증 · 2026-12-09

`fe07b207`의 [CI·운영 배포](https://github.com/hoseonkwak/animation-Ex/actions/runs/48099301465)와 [브라우저 검사](https://github.com/hoseonkwak/animation-Ex/actions/runs/48099300341)는 성공했다. 운영 파일 전수 대조 중 Swiper 1개의 미사용 수집 origin 167개가 CSP를 27,072bytes로 만들어 Node 기본 헤더 파서를 초과했다(HTTP는 200). 이 대조를 전체 성공으로 기록하지 않았다. 실행 파일·버전을 바꾸지 않고 해당 예제의 외부 허용 목록을 비웠으며 [PC/모바일 실제 Swiper 4회 재검사](evidence/SELF_HOSTED_RESPONSIVE_ROOT_CSP_RECHECK.json)를 통과했다. [진단](evidence/SELF_HOSTED_CSP_HEADER_REPAIR_2026-12-09.json)과 원래 기능 증거를 보존한다. 새 배포의 운영 대조가 끝나기 전 로컬 2,648개를 운영 완료로 주장하지 않는다.

### 오래된 배포 제한 고지 추가 격리 · 2026-12-09

실제 활성 파일을 읽는 [추가 감사](evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_ASSET_AUDIT_2026-12-09.json)에서 31개 예제의 36개 파일에 명시적인 membership benefit 또는 CodePen trial-only 고지를 발견했다. 기존 DO NOT DEPLOY 탐지만으로 이 문구를 놓친 원인을 보강했다. [격리](evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_QUARANTINE_2026-12-09.json)로 원본 패키지 25개·재구성 6개를 제공 목록에서 제외하고 제한 JS 36개를 공개 디렉터리에서 제거했다. 이전 원본 비교·재구성 판정은 보존하며 격리 버전을 현재 통과로 세지 않는다. 일반 무료 core의 or for Club GreenSock members 문구는 제한 플러그인으로 오인하지 않는다.

신규 정상 통과 6개를 함께 반영한 로컬 현재 수는 원본 활성 1,967 + 재구성 656 = 2,623개다. 소유자 요청에 따라 이 31개도 11·10·10개로 나눠 별도 정식 GSAP3.15 원본 또는 제한 파일 전체 제외 후 새 버전·실제 기능 검증으로 복구한다. 기존 코드의 제한 고지를 제거하거나 무료 라이선스로 바꿔 적지 않는다. 운영 격리 여부는 후속 배포와 API 대조로 별도 기록한다.

### 운영 격리와 후속 복구 확인 · 2026-12-09

`ebb4d999` [CI·운영 배포](https://github.com/hoseonkwak/animation-Ex/actions/runs/48105956260) 후 [재구성 656개 운영 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_NINTH_2026-12-09.json)에서 API656·실행 파일3,380·CSP/썸네일·PC/모바일 상세/모달12개 시나리오를 통과했다. [격리 운영 대조](evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_PRODUCTION_2026-12-09.json)는31개 API의 CodePen 연결, 기존 index31개와 제한JS36개404를 확인했다. [로컬 재감사](evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_POST_QUARANTINE_2026-12-09.json)에서 추가 제한 문구0건이다.

후속 로컬669개 재구성에는 정상 신규6개와 격리 복구7개를 포함한다. 복구는 기존 버전의 승인 기록을 되돌리지 않고 정식 새 라이브러리/불필요한 제한파일 전체 제외 후 새 버전으로 실제 기능을 검사했다. 현재 로컬2,636개이며 미전환373개다. 이 새 묶음의 운영 연결은 별도 후속 배포·대조 대상이다.

### 후속 41개 공통 검증 · 2026-12-09

`bc7d3015` [운영 배포](https://github.com/hoseonkwak/animation-Ex/actions/runs/48108994630)는 성공했다. [변경 선별](evidence/SELF_HOSTED_RECONSTRUCTION_DELTA_SELECTION_BC7_2026-12-09.json)은 API/런타임/UI 코드가 기준선과 같고 기존656개 snapshot/아티팩트가 같음을 비교했다. [신규13개 운영 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_DELTA_BC7_2026-12-09.json)에서 실제API13·파일77·신규2예제의PC/모바일상세/모달4시나리오를 확인했다. 기존656개 파일을 이 실행에서 새로 조회한 것처럼 집계하지 않는다. 가상 DOM으로 아직 화면에 없는 카드에 대한 검증기는 실제스크롤·렌더안정화 뒤 example ID로 클릭하도록 고쳤고 [진단](evidence/SELF_HOSTED_PRODUCTION_UI_SAMPLE_SELECTION_DIAGNOSTIC_2026-12-09.json)을 보존했다. 제품 가상화 코드는 바꾸지 않았다.

다음41개 공통검사 통과로 로컬 재구성710개/활성원본1,967개/합계2,677개, 미전환332개다. 격리31개 중27개는 새 버전의원문제한파일부재·기능4회·공통실행검사를 통과했다. 남은4개는 별도소유작업중이며 공개로 세지 않는다. [반복배경clip검토](evidence/SELF_HOSTED_SCOPED_PATTERN_CLIP_REVIEW_2026-12-09.json)는 실제소스SHA·같은아티팩트·두viewport전환전후범위·컨트롤분리·상호작용자식0을 결합했으며 일반overflow Gate를 완화하지 않았다.

### 교체 31개 재검증과 후속 확장 · 2026-12-09

[교체판31개 로컬 전수 대조](evidence/SELF_HOSTED_LEGACY_MEMBERSHIP_RESTORATION_2026-12-09.json)는 기존 버전과 다른 버전·원래canonical유지·실제파일SHA·제한의존성없음·독립반복통과를 확인했다. 원본복구/원본화면비교성공으로 재분류하지 않았다. API/런타임코드가 변하지 않은 [934 변경선별](evidence/SELF_HOSTED_RECONSTRUCTION_DELTA_SELECTION_934_2026-12-09.json)과 [실제41개API·파일345·신규PC/모바일모달4시나리오](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_DELTA_934_2026-12-09.json)를 기록했다. 배포직후첫응답불일치는 [재확인](evidence/SELF_HOSTED_PRODUCTION_ROLLOUT_RECHECK_934_2026-12-09.json)에 원인미확정/후속전체통과로 보존했다.

후속 로컬재구성760개+활성원본1,967개=2,727개이며 미전환282개다. [샘플그림역할수선](evidence/SELF_HOSTED_OFFICIAL8_IMAGE_ROLE_CORRECTION_2026-12-09.json)은 실행통과사실과 별도로 수선판정·이전버전·새아티팩트를 결합한다. 최종새3개만 채택했고 중간실험본은 제공하지 않는다. 달은 [원래진입뒤8초phase](evidence/SELF_HOSTED_RESPONSIVE_CONTEXT_MOON_PHASE_AUDIT.json)에서 문구·viewport를 확인했고 원래페이드/블렌드는 바꾸지 않았다. 새760개묶음의 운영은 후속배포·대조로 기록한다.

### 인물 역할 보류와 입력 계약 보강 · 2026-12-09

[인물역할6개 보류](evidence/SELF_HOSTED_VISUAL_ROLE_HOLD_C20_2026-12-09.json)는 실제풍경출력과인물설명의불일치다. 원래24회실행통과사실/동결문서는보존하고 현재공개판정에서제외했다. 이버전은운영에새로배포하지않으며 새인물그림·새버전검증으로복구한다. source snapshot과private복사해시를확인한뒤 생성공개복사만제거했다. 추가정상11개와보류6개를반영한 로컬은1,967+765=2,732개,미전환277개다. V68/V69잘못된css필드 초안은미채택이고 layoutCss로정정한V71/V72만채택했다. 사전입력검사는동결V65를수정하지않고 오타css와잘못된layoutCss타입을실패로남긴다.

### 인물 역할 수선 통합 · 2026-12-09

인물 설명과 풍경 출력이 맞지 않았던 9개는 V26·V27·V29의 직접 제작한 인물 SVG와 새 버전으로 교체했다. 기존 V20 6개는 배포 전 보류했고, 기존 갤러리 1개의 운영 버전 교체도 포함한다. [명시적인 자산 바인딩 검사](evidence/SELF_HOSTED_VISUAL_HUMAN_PORTRAIT_BINDING_V26_STATIC.json)와 [역할 감사](evidence/SELF_HOSTED_VISUAL_SAMPLE_ROLE_AUDIT_V26.json)를 보존했다. 다른 인물 예제에 이 전용 자산 계약을 소급 적용하지 않고 이 9개 계획에만 적용한다. 원본 인물·시각 동일성 복구를 주장하지 않는다. V25·V28 중간본은 채택하지 않았다.

같이 통합한 조작·Canvas 5개를 포함한 로컬 결과는 활성 원본 1,967개와 재구성 778개, 합계 2,745개다. 미전환은 264개이며 운영 배포 결과와 구분한다. 최종 카탈로그 쓰기는 임시 JSON을 완성한 뒤 교체하는 기존 atomicJson 방식으로 통일해 Windows의 일시적인 파일 잠금에 대응한다.

### 운영 연결 대조와 긴 검색어 수선 · 2026-12-09

[a0ab 운영 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_DELTA_A0AB_2026-12-09.json)는 직전 검증 커밋 934a004 대비 변경된 72개 API·523개 파일과 PC/모바일 미리보기·상세 표본 4회를 통과했다. 나머지 706개는 명세·파일 동일성을 확인해 이전 전체/증분 증거를 잇고 이번에 새 요청했다고 주장하지 않는다. 운영의 자체 실행 재구성은 778개, 활성 원본 포함 2,745개다. [31개 제한 의존성 대체와 이미지 역할 12개](evidence/SELF_HOSTED_LEGACY_RESTORATION_AND_IMAGE_ROLES_PRODUCTION_A0AB_2026-12-09.json)는 새 연결을 확인하고 예전 제한 JS 36개와 옛 런타임의 404를 확인했다.

별도로 긴 한국어 제목 검색에서 D1의 LIKE 패턴 50바이트 제한을 넘는 오류를 재현했다. [오류 증거](evidence/SELF_HOSTED_LONG_SEARCH_FAILURE_2026-12-09.json)는 진단 요청의 오류만 보존하며 IP·헤더·위치는 제외한다. 부분 문자열 검색을 instr로 바꾸고 긴 한국어·대소문자·특수문자 계약 검사를 추가했다. 이전 운영 미리보기 검사는 짧은 정상 검색어로 같은 예제 ID를 찾아 수행했으며, 검색 오류 해결 여부는 새 배포 후 별도로 검증한다.

[듀오톤 메타데이터 교정](evidence/SELF_HOSTED_DUOTONE_METADATA_CORRECTION_2026-12-09.json)은 확보 HTML과 다른 사이드바 제목 1개를 운영 D1의 정확한 이전 행·시각·출처 조건으로 한정해 정정했다. 제목·요약·검색어·이미지 분류와 감사 이력을 재조회하고 공개 API 제목을 확인했다. 원래 사이드바 복구로 주장하지 않는다. 스키마 변경은 없다.

추가 로컬 통과분을 포함한 다음 배포 후보는 재구성 798개와 활성 원본 1,967개, 총 2,765개다. 미전환 244개는 세 담당자가 병렬 처리하며 전체 전환 완료는 아니다.

### 검색 수선 운영 확인과 재구성 전체 대조 · 2026-12-09

[58a97997 자동 배포](https://github.com/hoseonkwak/animation-Ex/actions/runs/48138970706)가 성공했다. [운영 재구성 전체 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_TENTH_2026-12-09.json)는 798개 API·4,342개 실제 파일의 해시/CSP/썸네일을 검사하고 실제 PC·모바일 미리보기·상세 표본 12회를 통과했다. 원본 시각 동일성은 미검증이다. UI 하네스의 변수 누락을 수정하고 동일 커밋·fingerprint의 API 체크포인트를 재사용해 UI 전체를 다시 실행했다. 활성 원본 1,967개는 이번 신규 파일 대조 수에 넣지 않았다.

[긴 검색어 운영 검수](evidence/SELF_HOSTED_LONG_SEARCH_PRODUCTION_2026-12-09.json)는 한국어 긴 제목, 영문 대소문자, 특수문자, 80자 허용과 81자 거절을 확인했다. 실제 검색 버튼→같은 예제의 미리보기→닫기까지 PC·모바일에서 통과했다. 앞선 500 오류는 해결 상태이며 이전 실패 근거는 남긴다.

로컬에는 추가 7개가 통과해 재구성 805개·활성 원본 포함 2,772개, 미전환 237개다. 이 추가분의 운영 여부는 후속 배포·대조로 기록한다.

### 후속 병렬 묶음과 포인터 경계 수선 · 2026-12-09

[2500a2df 운영 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_DELTA_2500_2026-12-09.json)는 변경 7개 API·30개 파일·PC/모바일 UI 표본4회를 통과했다. 변경 없는 798개는 직전 전수 증거를 이어 쓴다. 운영 재구성805개·활성 원본 포함2,772개다.

다음 로컬 묶음은 재구성815개·활성 원본 포함2,782개, 미전환227개다. [포인터 경계 수선](evidence/SELF_HOSTED_POINTER_EDGE_CORRECTION_2026-12-09.json)은 기존 Mitosys의 좌표0에서 touches를 잘못 읽는 예외와 pageY 대체값 오타를 새 버전으로 교체한다. 시계·난수·10개 공의 물리는 그대로이며 새 예제수로 집계하지 않는다. 기존 V77 실행 증거는 보존한다.

정적 Vue 컴파일·출처 메타데이터·시험판 구분 관련 검사 가운데 로컬에만 있던 파일도 관련 구현과 함께 추적해 clean checkout에서 같은 검사를 실행하도록 포함했다. 기존 실행 증거를 다시 쓴 것은 아니다.

### 후속 운영 증거와 인라인 사진 교체 · 2026-12-09

[e43a1202 운영 증분](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_DELTA_E43A_2026-12-09.json)은 신규10개와 교체1개, 총11개 API·58개 파일·PC/모바일 UI 표본4회를 통과했다. 변경없는804개를 이번에 재요청했다고 주장하지 않는다. [포인터 경계 수선 운영 검수](evidence/SELF_HOSTED_POINTER_EDGE_CORRECTION_2026-12-09.json)도 실제10개포인터/2뷰·예외0·옛런타임404로 완료했다. 운영은 재구성815개·활성 원본 포함2,782개다.

다음 로컬은 재구성824개·활성 원본 포함2,791개,미전환218개다. V94는 기존V65를변경하지않은별도패키저로인라인사진data URI를SHA/바이트/정확한개수에결합해새샘플로교체한다. 긴원본URI를계획/RECONSTRUCTION.json에다시복제하지않도록5개unit과실제산출물검사를추가했다. sourcefragment는현재문서에서그대로해석되도록base태그한곳만제거하며DOM본문은별도형제로보존한다. V65/V94 모두layoutCss입력계약을생성전에검사한다.

소프트웨어렌더러에서원래정지fallback인Alone은명시적샘플품질·장면시간입력을추가한재구성이다. 원래연속모션복구로집계하지않고입력으로원래shader영역이변하는별도증거를남긴다. 나머지와마찬가지로원본시각동일성은미검증이다.

### 네 갈래 병렬 작업과 표면 시점 검증 · 2026-12-09

[417a4f7f 운영 증분](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_DELTA_417A_2026-12-09.json)은 새9개 API·48개 파일·실제UI4회를 통과했다. 운영 재구성824개·활성 원본 포함2,791개이며, 변경없는815개는 이전 전수/증분증거와 이어진다.

root도 별도10개를 이관받아 통합 사이에 제작하며 세 하위 담당은 조작형/반응형/시각효과의 독립 큐를 계속 처리한다. 공용 릴리스 쓰기/배포는 root 한 명이 담당한다. [root 첫2개](evidence/SELF_HOSTED_EXISTING_VISUALS_LOCAL_V1001_BEHAVIOR.json)는 원래 sticky 타임라인·이미지 hover를 실제8회 검사하고 모바일PNG도 확인했다. 현재 로컬 재구성838개·활성 원본 포함2,805개, 미전환204개다.

[작은 로더의 표면 재검사](evidence/SELF_HOSTED_LOADER_SURFACE_PHASE_RECHECK_2026-12-09.json)는 원래32px/2.9초 fill·blank 주기를 보존한다. 초기2.5초에16픽셀만보인실패를남기고, 새공용v5는 같은32픽셀기준을 유지한채 실제시간350ms씩최대4회 추가캡처한다. 샌드박스/네트워크/오류/경계조건과원래4회기능근거는그대로필수다. 각캡처SHA/실제경과/픽셀수를남기며항상빈출력은5회뒤에도실패한다. 같은버전/아티팩트로통과했으며런타임수정이나원본비교성공으로바꾸지않았다.

### 신규21개와 fragment 문서 동일성 · 2026-12-09

다음 로컬 묶음은 재구성859개(독립제작105/확보코드수선754)·활성원본포함2,826개,미전환183개다. 새독립 FACE/DAY/SANTA는 확인된제목/일부controller/CSS역할을근거로새코드로만든작품이며미복구원본geometry/JSON/동일성으로집계하지않는다.

[SVG fragment 수선](evidence/SELF_HOSTED_FRAGMENT_DOCUMENT_PROBE_2026-12-09.json)은 하네스의정확한hash없는URL대기실패와 실제index.html링크의문서변경문제를구분해보존했다. 새V52는base한개만제거하고원래#링크를사용,두진입형태8entry에서2→1→2 선택/동일timeOrigin/nonce/문서GET1회/실제pattern픽셀을확인했다. 공용v6는fragment차이만허용하고origin/path/query/정확한버전을계속검사하며최종캡처시에도문서동일성을재검사한다. 다른문서를허용하는예외가아니다.

[b0a85dcc 운영 증분](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_DELTA_B0A8_2026-12-09.json)은14개API·73개파일·실제UI4회를통과했다. 운영재구성838개·활성원본포함2,805개이며나머지824개는이전증거와연결한다. 신규로컬859개묶음의운영대조는후속으로기록한다.

### 병렬 후속 운영 대조 · 48c7b9f · 2026-12-09

master와 작업 브랜치에 푸시한 48c7b9f의 CI·운영 자동 배포가 성공했다. 새 재구성 21개 API 연결과 123개 실행 파일 SHA, 데스크톱·모바일 상세/미리보기 4회를 실제 운영에서 확인했다. 기존 838개는 변하지 않은 동일 패키지와 앞선 운영 증거를 재사용하며, 전체를 이번에 다시 검사했다고 주장하지 않는다. [운영 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_DELTA_48C7_2026-12-09.json), [선정 근거](evidence/SELF_HOSTED_RECONSTRUCTION_DELTA_SELECTION_48C7_2026-12-09.json). 이후 로컬 통과분은 이 배포의 운영 수량에 포함하지 않는다.

### 병렬 후속 운영 대조 · c3844c18 · 2026-12-09

master와 작업 브랜치에 푸시한 c3844c18의 [CI·운영 배포](https://github.com/hoseonkwak/animation-Ex/actions/runs/48169310090)가 성공했다. 변경 35개 API 연결과 실행 파일 251개의 SHA·정책·썸네일, 데스크톱·모바일의 상세/미리보기 4회를 실제 운영에서 대조했다. [운영 증거](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_DELTA_C384_2026-12-09.json)와 [선정 근거](evidence/SELF_HOSTED_RECONSTRUCTION_DELTA_SELECTION_C384_2026-12-09.json)를 따른다. 변하지 않은 859개는 정확히 같은 패키지의 앞선 운영 증거를 재사용한다. 이후 로컬 통과분의 운영 성공을 이 기록으로 주장하지 않는다.

### 병렬 후속 운영 대조 · e4ac4459 · 2026-12-09

master와 작업 브랜치에 푸시한 e4ac4459의 [CI·운영 배포](https://github.com/hoseonkwak/animation-Ex/actions/runs/48173096179)가 성공했다. 신규18개 API 연결·실행 파일134개 SHA와 데스크톱/모바일 상세·미리보기4회를 실제 운영에서 확인했다. [운영 증거](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_DELTA_E4AC_2026-12-09.json), [선정 근거](evidence/SELF_HOSTED_RECONSTRUCTION_DELTA_SELECTION_E4AC_2026-12-09.json). 같은 아티팩트894개는 앞선 운영 검증을 재사용하며 이번에 모두 다시 검사했다고 주장하지 않는다. 이후 로컬 통과분의 배포 성공을 이 기록으로 주장하지 않는다.

### 추가 20개 통합 · 2026-12-09

- 재구성 950개(독립 제작 105개, 확보 코드 조정 845개)와 활성 원본 비교 1,967개를 합해 로컬 자체 실행은 2,917개이며 92개가 남았다. 공개 예제 전체 3,009개는 증가하지 않았다. batch85~87의 실제 입력 반복 증거와 공통 검사를 통과한 20개만 추가했다. 이 수량은 아직 이번 배포의 운영 확인을 뜻하지 않는다.
- 직전 b565fbb의 [CI 48181816996](https://github.com/hoseonkwak/animation-Ex/actions/runs/48181816996)와 [운영 18개 API·127개 파일·4개 UI 시나리오 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_DELTA_B565_2026-12-09.json)를 완료했다. [자체 샘플 오디오](evidence/SELF_HOSTED_AUTHORED_AUDIO_PRODUCTION_B565_2026-12-09.json)도 두 화면 크기에서 실제 재생 시간 증가·일시정지·파일 해시를 확인했으며 청취 검증으로 주장하지 않는다.

### 추가 12개 및 첫 20개 운영 대조 · 2026-12-09

- [418a13f 배포](https://github.com/hoseonkwak/animation-Ex/actions/runs/48188143577)와 [20개 API·141개 파일·4개 PC/모바일 상세·모달 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_DELTA_418A_2026-12-09.json)를 완료했다. 이 운영 버전의 자체 실행은 2,917개다.
- 그 뒤 12개가 개별 실제 입력·PC/모바일 반복 및 공통 검사를 통과했다. 로컬 재구성 962개(독립 105, 확보 코드 조정 857)와 원본 비교 활성 1,967개를 합하면 2,929개, 미전환 80개다. 다음 배포 전 로컬 수량이며 전체 완료가 아니다.
- 비디오 예제의 원본 영상이 미확보인 경우 자체 CC0 코드로 새 장면을 생성하고 실제 video 요소에서 선택·재생·정지를 검증한다. Preview를 녹화로 대체하지 않으며 원본 영상 복구로 집계하지 않는다. 신문 예제는 원래 정적 레이아웃으로 보존하고 미구현 메뉴/구독/오디오를 실행 기능으로 주장하지 않는다.

### 추가 8개 통합 · 2026-12-09

- [c4e1c67 운영 배포](https://github.com/hoseonkwak/animation-Ex/actions/runs/48191084978) 및 [12개 API·72개 파일·4개 실제 UI 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_DELTA_C4E1_2026-12-09.json)를 완료했다. 이 운영 버전의 자체 실행은 2,929개다.
- 그 뒤 SVG 점/선 타임라인, 3D 글자, 3D 회전 링, Velocity 슬라이더, 112칸 페이지 전환, 독립 손 메시, Lottie 까마귀, 360도 비디오 8개가 개별 4회·공통 실행 검사에 통과했다. 로컬 자체 실행 2,937개·미전환 72개이며 아직 이 증가분의 운영 성공 증거를 뜻하지 않는다.
- 배포 제한 폰트는 외부 로딩과 패키지에서 제외했다. 원래 variable font 대신 시스템 글꼴의 새 scale·윤곽 렌더링을 쓴 경우 명시한다. 미확인 임베드 폰트 제외는 별도 V134 포장기에 정확한 baseline 경로·SHA·자체 대체 근거를 묶고 정상·stale SHA·경로 탈출·중복/근거 누락 경계 4개를 검사했다. 기존 V65 허용표는 바꾸지 않았다.

### 추가 8개 및 제한 원문 격리 · 2026-12-09

- [fe1915e 운영 배포](https://github.com/hoseonkwak/animation-Ex/actions/runs/48196428477) 및 [8개 API·53개 파일·4개 실제 UI 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_DELTA_FE19_2026-12-09.json)를 완료했다. 이 운영 버전의 자체 실행은 2,937개다.
- 다음 8개가 실제 반복·공통 검사를 통과해 로컬 자체 실행은 2,945개, 미전환 64개가 됐다. 공개 전체 3,009개와 원본 비교 활성 1,967개는 그대로이며 신규 운영 배포 완료를 뜻하지 않는다.
- [명시적 비상업 원문 발견](evidence/SELF_HOSTED_VISUALS_NONCOMMERCIAL_SOURCE_DISCOVERY_V1.json)은 일반 MIT 추정과 충돌한다. [읽기 전용 운영 확인](evidence/SELF_HOSTED_RESTRICTED_SOURCE_PRODUCTION_EXPOSURE_2026-12-09.json)에서 원본은 CodePen 외부 실행만 연결되고 옛 자체 실행 경로는 404였다. 원문 HTML/JS·모델·텍스처 포트를 차단하고 [격리 상태](evidence/SELF_HOSTED_SOURCE_RESTRICTION_HOLDS.json)를 남긴다.
- 해당 출처는 기존 독립 저작 3파일 경로만 허용한다. 출처 코드 복사 없음은 작성·검토 기록으로 판단하며, 결정적 검사는 경로/manifest·명시 제한 header·알려진 원문/에셋 SHA 재유입을 검사한다. 이 검사가 저작물의 모든 의미적 독립성이나 법적 권리를 증명한다고 주장하지 않는다.

### 추가 7개 통합 · 2026-12-09

- [44e65b7 운영 배포](https://github.com/hoseonkwak/animation-Ex/actions/runs/48198745886) 및 [8개 API·76개 파일·4개 실제 UI 대조](evidence/SELF_HOSTED_RECONSTRUCTION_PRODUCTION_DELTA_44E6_2026-12-09.json)를 완료했다. 이 운영 버전의 자체 실행은 2,945개다.
- 다음 7개가 개별 입력 반복·공통 검사에 통과해 로컬 자체 실행은 2,952개, 미전환 57개다. 재구성 985개는 독립 제작 106개와 확보 코드 조정 879개이며, 원본 비교 활성 1,967개와 구분한다. 아직 이 증가분의 운영 성공을 주장하지 않는다.
- A Shuffle Story는 미복구 plot·JSON·캐릭터·음원 대신 별도 3파일의 새로운 SVG 여행과 자체 WebAudio로 제작했다. 원본 복구 성공으로 세지 않는다. 작가 포인터 예제는 새 CC0 몸통/머리/눈/팔/손/브러시·작업실 레이어 9개를 제작하고 원래 다섯 행렬 수식·0좌표·터치·입자 수명을 실제로 검사했다.

### 전체 자체 실행 전환 후보 완성 · 2026-12-09

최종 로컬 발행은 **3,009개 / 미전환 0개**다. 원본 비교 활성 1,967개와 재구성 1,042개(독립 제작 110개, 확보 코드 조정 932개)를 구분한다. 재구성은 원본 동일성 검증 성공으로 집계하지 않는다. [전환 상태](evidence/SELF_HOSTED_CONVERSION_STATUS.json), [재구성 release](evidence/SELF_HOSTED_RECONSTRUCTION_RELEASE.json), [실제 입력 증거](evidence/SELF_HOSTED_AUTHORED_BEHAVIOR_2026-12-08.json)가 버전·파일 해시로 연결된다.

마지막 묶음에는 WebGL·GSAP·Swiper·Vue/Embla·React 갤러리와 독립 캐릭터/포스터를 포함한다. PC/모바일 크기 Chromium의 독립 반복 입력, 오류·정책·경계 검사와 공통 재결합을 통과했다. 원래 키·API·미확보 사진·브랜드 에셋을 제거하거나 새 코드/에셋으로 대체한 범위는 개별 계획에 명시한다. 확보했지만 사용하지 않은 원문은 새 v2 계약의 `available-not-used`로 정확히 표시한다.

운영 배포와 전체 API 연결 대조는 [최종 검수 문서](evidence/SELF_HOSTED_FULL_CLOSEOUT_2026-12-09.md)의 별도 증거에서 완료를 확인했다. 이번 완료 범위는 공개 목록의 실행 미리보기와 상세 실행이다. 연습의 **원본 코드/원본 실행 참고 패널은 CodePen embed를 유지**하며, 연습자가 작성한 코드는 자체 sandbox에서 실행한다. 외부 허용 origin이나 원본 동일성, 모든 실기기·브라우저에서의 성공을 추가로 주장하지 않는다.
