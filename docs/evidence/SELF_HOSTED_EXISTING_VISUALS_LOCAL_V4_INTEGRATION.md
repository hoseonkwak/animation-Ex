# 독립 CSS·Canvas 8개 로컬 실행 수선

`SELF_HOSTED_EXISTING_VISUALS_LOCAL_V4_PLAN.json` 8개는 동결했다. 기존 v3 계획과 helper는 수정하지 않았다. 같은 `prepareLocalExistingVisualsV3({root,stage,plans})`에 새 items를 넘기면 된다. 재현 helper는 `prepare-visuals-local-v4.mjs`, stage는 `.wrangler/local-visuals-v4-stage`다.

`SELF_HOSTED_EXISTING_VISUALS_LOCAL_V4_BEHAVIOR.json`은 Desktop 1280×800과 mobile viewport 390×844에서 독립 재시작 각 2회, 32/32 통과다. 포장 metadata→실제 파일 SHA→원래 의미의 기능→실제 다른 PNG 픽셀 순서로 검사했다. 각 행에 sourceSignature/version/artifactSha256와 PNG SHA가 있고, exact stage origin의 GET/HEAD만 허용했으며 errors/blockedRequests는 모두 0이다. 최종 모든 포장 파일 및 캡처 SHA를 다시 읽은 `...FINAL_AUDIT.json`을 기록했다. 이는 운영 공개 성공이나 원본 화면 비교 성공을 뜻하지 않는다.

- Primary Colors Waves: 원본 세 색상·입자 좌표와 Canvas 곡선이 시간에 따라 실제 변경된다.
- Pure CSS Text Glitch and Twerk: 원본 제목과 두 노이즈 clip-path가 실제 텍스트 픽셀을 바꾼다. 모바일 35px 글자에서 원본 고정 px 마스크가 전부 가려져 두 초기 검사가 실패했다. 같은 원본 noise 키프레임의 값·순서·속도를 유지하고 600px 이하에서만 % 단위로 변환해 새 버전을 검사했다.
- Pure CSS Ken Burns Effect: 직접 만든 샘플 이미지 4개가 모두 로드되고 원본 opacity/회전/scale로 변환된다. 큰 이미지를 CrossFade cover 안에서 잘라 보여주는 원래 배경 구조를 유지한다.
- Falling Snowflake Background: 원본 코드에 눈송이 이미지층이 주석 처리되어 보이지 않았다. 자체 CSS 원형 눈송이 3개 타일층을 추가하고 원본 3속도 background-position 애니메이션을 유지했다. 화면을 동영상으로 대체하지 않았다.
- Fly in/out text: 원본 문자의 독립 transform과 실제 텍스트 픽셀 변화를 확인했다. 배경 아스팔트 이미지는 직접 만든 noise SVG다.
- Grid animation: 원본 grid track 입장과 각 이미지의 opacity가 네 샘플 기호의 표시로 완료된다. 로고를 복사하지 않고 자체 일반 기호로 바꿨다.
- Blurred Canvas background: 원래 70개 빛의 좌표/blur와 실제 픽셀이 변한다. 처음 검사에서 첫 항목만 관찰했을 때 우연히 방향 0인 고정 입자가 선택되어 1개 재시작이 실패했다. 움직이는 원본 항목 최대 5개의 좌표를 측정하는 probe로 바꾸고 같은 artifact에서 네 번 다시 검사했다.
- Crystal Canvas background: 신뢰된 overlay 클릭으로 원본 hue 및 90개 이상의 빛 막대가 재생성되고 실제 캔버스·배경 glow가 바뀐다.

초기 실패 관찰은 `.wrangler/local-visuals-v4-evidence/initial-observations.json`에 보관했다. 개선 없는 실패를 조용히 통과로 바꾸지 않았으며, 이전 통과 행 재사용은 정확히 같은 version/sourceSignature/artifact 조건에 한정한다. 이미지 및 폰트는 notice에 재구성 차이를 명시했다. 무료 원본 라이선스 고지와 D-080/referenceStatus/not-verified/sourceCanonicalUrl은 포장 metadata 최상위에 보존한다.
