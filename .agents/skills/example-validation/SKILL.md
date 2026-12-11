# Example Validation

공개 CodePen 예제의 실행 가능 여부와 DB 검증 증거를 같은 기준으로 확인한다.

## 자체 실행 스냅샷 예외 (D-075·D-077)

- 2026-11-18 소유자의 자체 실행 전환 요청은 `docs/SELF_HOSTED_PILOT.md`를 따른다. 원본 파일 해시, 패키지 버전, 격리 정책, 실제 서비스 파일 경로에서의 실행과 데스크톱·모바일 원본 비교를 기록한다.
- 시각 비교용 로컬 PNG는 Git 무시 폴더에만 보관할 수 있다. 아래 절차 6번의 Phase 1 미디어 증거 금지와 구분하며, 공개 실행을 이미지·영상으로 대체하지 않는다.
- 비교 원본은 공식 `codepen.dev` 실제 실행 화면이다. Raw File 응답의 실행 제한·403·429·빈 화면은 비교 성공으로 기록하지 않는다.
- D-089의 구형 짧은 ID 예외는 실제 공개 `cdpn.io` wrapper의 result srcdoc frame을 비교한다. 요청과 같은 Pen ID·canonical·실제 작성자·전체 저작 바이트·실제 frame srcdoc SHA를 결합하고 PC/모바일 각 2회와 기존 원본 비교·외부 요청 차단·격리 게이트를 유지한다. 저장한 wrapper/코드로 실제 원본 응답을 대신하지 않으며 다른 예제·접근 차단·빈 템플릿은 보류한다.
- 런타임·시각 비교를 모두 통과한 정확한 버전만 공개 미리보기·상세에 연결한다. 움직임 시점 차이가 큰 항목은 `review-required`로 남긴다. 원본 자체의 의도적인 `overflow: hidden|clip`은 단순 scrollWidth 증가와 구분하되 원본 화면 비교도 통과해야 한다.
- 배포 목록 밖 파일, 공개 중지된 예제, 원본 불일치, 임의 경로와 권한 확장은 계약 검사로 차단한다.

## 적용 시점

- 기존 또는 신규 CodePen 예제를 `published`로 이전할 때
- Pen ID, creator, embed 옵션 또는 공개 상태가 바뀔 때
- `validation_runs`의 pass 증거를 새로 만들 때

## 절차

1. 입력 manifest와 원본 목록에서 creator와 Pen ID가 일치하는지 결정적 계약 검사로 확인한다.
2. canonical URL은 `https://codepen.io/{creator}/pen/{penId}`로 만든다.
3. embed URL은 검증된 creator와 Pen ID로 만들고 `theme-id=light`, `default-tab=result`를 사용한다.
4. 1440×900 Chromium에서 embed 문서와 실제 result iframe을 로드한다.
5. HTTP 오류, result iframe 누락 또는 Pen Not Found 문구가 있으면 fail로 기록한다.
6. 이미지, GIF 또는 녹화 영상을 증거로 저장하지 않는다.
7. creator, canonical URL, Pen ID, viewport, 검사 시각, validator 버전과 결과를 JSON 및 `validation_runs`에 기록한다.
8. 모든 필수 예제가 pass하기 전에는 `published` migration을 완료로 표시하지 않는다.

## 현재 명령

```bash
npm run test:legacy-previews --workspace @kwak-motion/lab
```

결과는 `docs/evidence/WP3_PREVIEW_VALIDATION.json`에 기록한다.

## 정적·입력형의 자체 실행 검수 · D-087

- 소유자가 승인한 정적 예제는 `정적 예제`로 표시한다. 실제 렌더링과 사례별 의미 검사·원본 비교를 요구하며 자동 움직임을 통과한 것으로 기록하지 않는다.
- 입력형은 canonical·sourceSignature·동결 프로필 모듈 SHA에 맞는 핵심 기능을 원본과 내부에서 같은 입력 순서로 검증한다. 추가 체크포인트 PNG도 실제 SHA/CRC/viewport를 검사하고 원본 차이 5% 이하를 유지한다.
- 기존 PC/모바일 각 2회·오류/외부 실행 요청 0·opaque sandbox·원본 응답 SHA 조건을 유지한다. 잘못된 0px 도형, 빈 템플릿, 원본 변경과 접근 제한은 보류한다.
- 상세 게이트와 허용한 플랫폼 삽입 형식은 `docs/QUALITY_GATES.md`, 운영 흐름은 `docs/AUTOMATIC_SELF_HOSTING.md`를 따른다. 프로필 확장은 기존 검증 모듈·증거를 보존하는 별도 버전으로 수행한다.
