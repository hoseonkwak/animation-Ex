# 원본 CSS 도형·인체·3D 모델 4개

LOCAL_V6_PLAN 4개를 동결했다. `prepareLocalExistingVisualsV3`에 items를 넘겨 동일 아티팩트를 생성한다. 새 helper는 `prepare-visuals-local-v6.mjs`, 독립 stage는 `.wrangler/local-visuals-v6-stage`다. 기존 동결 helper 및 배포 파일은 변경하지 않았다.

LOCAL_V6_BEHAVIOR 16/16 통과: PC1280×800 / mobile viewport390×844 각각 독립 재시작 2회. 원본 metadata→실제 포장 파일 SHA→기능/입력→원본 의미의 픽셀 변화 순서다. 각 행의 sourceSignature/version/artifactSha256 및 두 PNG 실제 SHA를 FINAL_AUDIT에서 다시 읽었다. exact stage origin GET/HEAD 외 요청 0, errors0. 이는 운영 공개나 원본 화면 비교 통과 수가 아니다.

- 자동차: 원래 CSS의 접근하는 헤드라이트·지나가는 후미등·가로등과 camera bump를 그대로 보존했다. 움직이는 실제 headlight transform과 픽셀을 확인했다. 이 장면은 원래 전체 viewport 안에서 빛이 들어오고 밖으로 나가며 body overflow:hidden으로 마스킹한다. documentWidth는 PC1665/mobile1220으로 큰 원본 offscreen actor를 포함한다. 이 값을 정상 폭이라고 숨기지 않았다. 별도 `intentionalClipReview`에 정확한 source/version/artifact, 원본 scene CSS, viewport 전체 레이아웃, 전후 actor 경계/교차 여부·실제 픽셀 SHA를 기록했다. 잘린 텍스트·컨트롤·슬라이드를 인정하는 포괄 예외가 아니다. 부모의 의도된 장면 경계 검토 전에는 공개 통과로 세지 않는다.
- 강아지: 원래 CSS 3D face35개 이상의 강아지다. 실제 포인터로 3D 모델을 기울이고, 색상 버튼으로 모든 원본 cube-face 변수를 흰색으로 변경한 뒤 갈색으로 복귀했다. 머리·꼬리 CSS 모션을 유지했다. 인라인에 이미 완전한 CSS/JS가 있는데 없는 main.css/main.js를 중복 로드하던 링크만 제거했다.
- 그림 그리는 아저씨: 원래 인물 머리·몸통·다리·붓끝 CSS 관절을 보존했다. 정적인 10deg 붓 wrapper를 움직인다고 오판하지 않도록 실제 brush keyframe의 ::after와 다리 transform 및 world 경계를 측정했다. mobile에서 그림/이젤도 보이도록 rem 크기만 min(3vh,4vw)로 바꿨다.
- 무한 로더: 원본 SVG stroke tracer, theme 및 outline 체크박스를 보존했다. 실제 label 클릭으로 모양의 outline opacity와 scene theme을 바꾼 뒤 복귀했다. 원본의 잘못된 preserveAspectRatio 값 xMidyMid를 xMidYMid로 고쳐 콘솔 오류를 없앴다.

REPAIR_HISTORY에 실패 행과 수정 원인을 남겼다. Google CSS2 링크의 &amp;는 포장 helper의 decoded URL 비교와 맞췄다. 임의의 범용 배경으로 구체적인 자동차·강아지·그림 그리는 인체를 대체하지 않았다. 원 제작자/원래 MIT 고지 및 D-080의 재구성/not-verified 표시를 유지했다.
