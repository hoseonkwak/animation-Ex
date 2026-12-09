# 자체 실행 기능 검증 증거 계약

D-080 재구성의 새 검증 묶음은 아래 형태를 사용한다. 과거 동결 증거는 다시 작성하지 않는다. 준비·기능 검사·공용 발행·운영 대조 수량은 구분한다.

## 묶음과 항목

- 최상위에 checkedAt, complete=true, items를 기록한다. 항목마다 Desktop 1280×800과 Mobile viewport 390×844에서 독립 재시작 run=1/2의 네 행이 있어야 한다. 실제 모바일 기기/터치 검증과 viewport 검증을 혼동하지 않는다.
- 각 행의 필수 식별자는 slug, version, sourceSignature, artifactSha256, width, height, run이다. artifactSha256은 실제 포장 파일의 hashes 배열을 JSON.stringify한 UTF-8 바이트의 SHA-256이다. 원본 저작·포장 파일도 실제로 읽어 해시를 대조한다.
- passed, errors, blockedRequests, overflow, sandbox를 기록한다. 허용 네트워크는 해당 stage origin의 GET/HEAD이며 다른 네트워크 요청은 차단하고 0건이어야 한다. sandbox는 allow-scripts다.
- check는 확인한 핵심 동작을 설명하는 문자열이다. assertions/observation에 실제 입력과 변경한 CSS/DOM/상태 값을 추가한다. 입력 동작을 실행했다는 사실만으로 성공을 선언하지 않는다.
- firstCaptureSha256와 afterCaptureSha256은 실제 서로 다른 PNG 캡처의 SHA-256이다. 정적 스타일에 관련 연습 입력을 추가했다면 originalStatic/proofBasis와 sourceOnlyActivity를 기록하고, 컨트롤 자체의 변화만 성공 근거로 사용하지 않는다.

## 경계와 메타데이터

geometry에 documentWidth, bodyWidth와 실제 보이는 콘텐츠·입력 컨트롤 경계를 남긴다. overflow는 의도하지 않은 넘침을 뜻한다. 원본 overflow:hidden/clip 선언만으로 정상이라고 판단하지 않는다. 비활성 슬라이드가 의도적으로 viewport 밖에 놓이는 구조는 별도 artifact/source-bound 검토에서 viewport·활성 슬라이드·컨트롤의 전환 전후 경계와 실제 전환 성공을 확인한 뒤 구분한다. 단순 누락·잘림을 숨기지 않는다.

RECONSTRUCTION.json은 최상위 decision=D-080, referenceStatus=not-verified, sourceCanonicalUrl=원본 canonical을 명시한다. 새 생성기는 kind/sourceSignature도 기록한다. 원문 제작자·허용 라이선스·수선 주체의 고지를 보존한다. metadata 정적 검사 → 실제 파일 해시 검사 → 기능 검사 → 부모의 같은 아티팩트 재결합/표면 검사 → 공개/운영 대조 순서로 진행한다.

부모 공용 release/catalog는 한 담당자만 쓴다. 동결 코드/계획/증거를 바꿔야 하면 새 버전으로 분리한다. 같은 아티팩트의 네 행을 재사용하고, 버전이나 파일 해시가 다르면 새 최종 아티팩트에서 검증한다. Git 줄바꿈 변환 후 바이트가 달라지지 않았는지도 커밋 전 확인한다.

입력이 없는 원래 자동재생 예제는 실제 시간 경과에 따른 코드 상태·SVG 경로·캔버스 영역과 픽셀 변화로 검사할 수 있다. check에 timed-only와 원래 입력 없음이라고 명시하고 입력 검증으로 표현하지 않는다. 통과를 위해 무관한 조작 UI를 추가하지 않는다. 공통 캡처 필드 이름과 실제 검사 행위가 다르면 관측 근거에 구분한다.

오프라인으로 검증한 계획에는 runtimeOrigins: []로 상속 외부 도메인을 모두 제거하는 정책을 요청할 수 있다. 공통 준비 단계는 빈 배열만 허용하고 비어 있지 않은 배열·잘못된 값은 LOCAL_ONLY_RUNTIME_ORIGIN_OVERRIDE_REQUIRED로 중단한다. 이는 허용 도메인을 추가하는 경로가 아니다. 코드·버전/아티팩트와 별도로 실제 적용 origin/CSP 및 같은 코드의 재검사 증거를 남긴다.

동결 V65 패키저의 새 요청은 layoutCss 문자열을 사용한다. 알려진 오타 css는 기존 layoutCss가 함께 있어도 생성 전에 거부하며 잘못된 타입을 문자열로 조용히 바꾸지 않는다. 이 검사는 동결 패키저를 수정하지 않고 호출 전에 수행한다. 실행·반복 통과라도 그림 역할/설명 불일치가 발견되면 실행 사실은 보존하고 reconstructionPassed를 보류해 공개 목록에서 제외한다. 새 그림·새 아티팩트·새 독립 증거로만 복구한다.

V94의 인라인 사진 대체는 원래 data URI 전체를 계획·공개 메타데이터에 복사하지 않는다. SHA-256·UTF-8 바이트 길이·정확한 등장 개수를 확인한 후 명시한 자체 샘플로 바꾸고 원문 URI가 실제 출력에 남지 않는지 검사한다. 동결 V65와 별도 생성기이며 같은 layoutCss 타입/오타 검사를 적용한다.

공용 real-clock v5의 표면 검사는 초기 2.5초 뒤에도 기존 전경32픽셀 기준을 충족하지 않으면 실제 시간350ms씩 최대4번 더 관측한다. 기준을 낮추거나 시계를 바꾸지 않는다. 각 프레임의 SHA/경과시간/전경 수를 기록하고 최종 캡처가 기준을 만족해야 한다. 항상 빈 프레임은 그대로 실패하며 원래 소스별 독립 기능 검증·CSP/외부/오류/경계 검사를 대체하지 않는다.

D-083 공용 집계는 SHA-bound 원문 행에서 그대로 복구 가능한 중복 상세만 sourceDetailReference로 보관할 수 있다. 검증 필드/observation/출처 없는 값은 보존하며, 출처 해시 변경은 실패한다. 개별 원문 증거를 수정하지 않고 동일 source/version/artifact/viewport/run의 기존 검증 함수 반환값이 바뀌지 않음을 먼저 대조한다.

공용v6는 초기소스스크립트가hash를정하더라도 origin/path/query가같은정확한런타임문서만대기한다. 실제/예상URL을기록하고최종캡처시에도재검사한다. 다른slug/version/path/query/origin은거절하며샌드박스·파일·전경기준은그대로다.

## 특수 후처리와 부분 증거 재사용

기본 포장기 범위를 넘는 파일 부착·인라인 원본 제거 후처리는 별도 동결 helper와 명시적인 dispatch로 등록한다. V59 authoredRetroAudio와 V60 authoredTvPixels는 원문 PLAN의 모듈 SHA를 실행 전에 대조하고 plain V3 경로에서는 제외한다. 새 파일의 경로·바이트 SHA·라이선스·원본 미복구 상태를 검사한 뒤 최종 metadata/hashes를 다시 기록한다. 동결 helper 허용표나 CSP를 조용히 넓히지 않는다. 단독 계약 검사와 공용 실제 포장이 같은 아티팩트를 만들어야 한다.

실패한 큰 실행에서 다른 항목의 정확히 같은 source/version/artifact에 대한 독립4행만 재사용할 수 있다. 전체 실패 세션·해시·제외 원인·담당자를 보존하고 선택한 항목의 모든 행을 실제 파일과 다시 대조한다. 새 네이티브 실행을 했다고 표현하거나 제외된 실패를 통과로 합산하지 않는다. 새 캡처로 원문 기능 증거를 갱신했다면 공용 검증 캐시도 FEATURE_REFRESH_PROOF=1로 재검사해 view.featureRuns와 최신 근거가 일치하게 한다.

ScrollSmoother는 additionalGsapPluginsV1의 별도 동결 후처리로만 부착한다. 공식 GSAP 3.15.0과 GSAP-standard 라이선스, 허용 파일명 하나, 모듈·원본 바이트 SHA를 검사한다. 기존 포장기의 허용표나 실행 정책은 바꾸지 않는다. 추가 경계 검사 5개와 실제 PC·모바일 반복 동작 검사를 통과해야 발행한다.

V134는 동결 V65 SHA를 대조한 별도 포장기이며 임베드 폰트 제외만 정확한 경로·원본 SHA·명시한 자체 심볼 대체 근거에 묶어 허용한다. 임의 JS나 경로 탈출, stale SHA, 중복 및 대체 근거 누락을 거절한다. 네이티브 슬라이더 반복 검사와 최종 manifest·파일에서 제외를 함께 확인한다.

## 명시적 출처 제한과 일반 라이선스 추정 충돌

알려진 제한 출처는 원문 포장을 제외하고 상태를 SELF_HOSTED_SOURCE_RESTRICTION_HOLDS.json에 기록한다. plan은 sourceCodeCopied:false인 기존 독립 저작 3파일 계약만 통과하며 copier 전략을 섞을 수 없다. 실행 HTML의 명시적 비상업 header와 알려진 원문·에셋 SHA 재유입을 추가로 거절한다. 작성자의 독립 제작 판단과 결정적 경로·바이트 검사는 별개다. 기존 원문과 발견 증거는 보존하며 독립 제작을 원본 복구 성공으로 집계하지 않는다.

## 확보한 원본을 사용하지 않은 독립 제작

원본 코드를 확보했지만 사용하지 않고 새로 만든 예제는 `prepare-independent-authored-v2.mjs`의 별도 계약을 적용한다. `sourceCodeAvailability: available-not-used`, `sourceCodeCopied: false`, 작성자·참고 출처·독립 제작 근거와 `referenceStatus: not-verified`를 기록한다. 기존 v1의 ‘원본 미확보’ 고지와 섞지 않는다.

v2는 정확한 모듈 SHA, 확보 목록의 slug·canonical, 독립 저작 3파일의 바이트·SHA와 sourceSignature를 검증한다. 두 경로에 동시에 넣지 않으며 잘못된 marker나 availability는 실패한다. 이후의 실제 입력 4회, 공통 실행 검사와 운영 파일 대조는 동일하게 수행한다. 기존 v1 생성기와 과거 증거는 변경하지 않는다.

공개 카탈로그의 재구성 정보는 `kind`, `referenceStatus`, `label`과 비어 있지 않은 `notice`를 모두 갖춰야 한다. 최종 publish가 끝난 카탈로그를 대상으로 Worker 타입 검사를 다시 수행한다. 준비 단계 이전의 타입 통과를 최종 생성 데이터의 검증으로 대체하지 않는다. 운영 전체 연결 검사도 notice를 로컬 카탈로그와 정확히 대조한다.
