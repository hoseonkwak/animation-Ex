# 자체 실행 전체 확대

기준일: 2026-12-03. D-078에 따라 파일럿의 수량 제한을 해제한다. **전체 확대 착수는 전체 전환 완료를 뜻하지 않는다.**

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

## 이번 검증 결과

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
