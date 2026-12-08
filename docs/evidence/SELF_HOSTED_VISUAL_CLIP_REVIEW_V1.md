# 모바일 메시지 수선 및 의도된 슬라이드 경계 검토

동결한 `SELF_HOSTED_EXISTING_VISUALS_LOCAL_V3_PLAN.json` 18개와 기존 증거는 수정하지 않았다.

- `SELF_HOSTED_VISUAL_CLIP_REVIEW_V1.json`: 3개 × PC 1280×800 / 모바일 viewport 390×844 × 독립 재시작 2회, 12/12 통과. 포장된 모든 파일의 실제 SHA를 검증하고, 행마다 sourceSignature·version·artifactSha256, 실제 변경 전/후 PNG SHA, 콘텐츠·컨트롤 경계, 입력/전환 상태를 기록했다. sandbox `allow-scripts`, 해당 stage origin GET/HEAD만 허용, errors 및 blockedRequests 0.
- 드래그 슬라이더 `bulk-01m36egfmyh4hh9pwnr54b60bn`: 원본 DOM의 비활성 이미지들은 120%씩 바깥에 배치되고 display:none이다. 이 DOM은 Three.js 평면의 위치·크기를 공급한다. 실제 전체 viewport canvas, 중앙 활성 평면, 제목 마스크, 헤더 링크가 입력 전후 모두 경계 안에 있으며 신뢰된 포인터 드래그 후 중심 평면 index가 바뀌었다. 원본 구조와 버전 `5ea7ab4e8ffb3f6abf7c`를 유지한다.
- CSS 자동 슬라이더 `bulk-01m36en8825yp2f3xyafp3pq2g`: 원본의 150vmax 회전 셔터와 회전 배경은 덮개 전환용으로 viewport 밖까지 의도적으로 확장된다. 5초 간격의 실제 활성 슬라이드가 0→1로 바뀌었고, 제목·프로필 링크와 활성 슬라이드 전체는 전후 경계 안에 있다. 원본 구조와 버전 `3d81d35a3492c696fd67`를 유지한다. 관련 CSS 본문과 원본 포장 index SHA를 각 행에 결합했다.
- 러브레터 `bulk-01m48w6z2kqpveq98hfbg773s6`: 원본 고정 600px 상자가 모바일 x=-105px으로 배치되어 텍스트 및 Transmit 링크가 실제로 잘렸다. 별도 `SELF_HOSTED_LOVELETTER_RESPONSIVE_V1_PLAN.json`에서 632px 이하 가변 너비·높이 수선을 추가했다. 또한 실제 링크 클릭에서 base URL 아래 디렉터리로 이동해 발생하는 404를 확인하여, 정확히 일치하는 원본 클릭 등록문을 preventDefault 후 기존 animate 호출로 바꿨다. 5문장 완성→클릭→스크램블→재완성 및 전체 글자 Range/링크 경계를 네 번 검사했다. final 화면은 완료 후 다시 동일해지므로 afterCapture는 실제 입력 중 캡처이고, finalCaptureSha256도 별도로 남겼다.

러브레터 새 버전: `fa4f5bc185dfa2ab81e2`. 포장 artifact SHA: `d057070aaf9eb4e272fd8661b08f4f45fee1b2764e10ba2aa4a8a8c2c1f627dd` (실제 catalog hashes를 우선 대조).

통합은 기존 동결 `prepareLocalExistingVisualsV3`에 새 러브레터 계획의 items를 넘긴다. 별도 stage는 `.wrangler/loveletter-responsive-v1-stage`다. 실행 재현은 `prepare-loveletter-responsive-v1.mjs` 후 `verify-visual-clip-review-v1.mjs`다. 공유 카탈로그·release는 변경하지 않았다. 이는 원본 화면 동일성 확인이나 운영 공개 성공 증거가 아니다.
