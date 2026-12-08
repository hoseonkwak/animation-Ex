# Explicit human portrait repair V27

동결 PLAN은 기존V20 여섯 hover 사례를 대체한다. 옛 계획/원본/실행 증거는 변경하지 않았다. 기존 움직임/입력 코드와 sourceSignature를 유지하고 실제 자체 제작 인물 SVG 파일을 명시 SHA binding했다. 원본 인물 사진이나 특정인 동일성 복구로 주장하지 않는다.

- 기존 plain prepareLocalExistingVisualsV3({root,stage,plans}) 전에 assertHumanPortraitBindings({root,items:plan.items})를 실행한다. validator의 LF SHA는 PLAN top-level에 고정한다. 기존 공용 동결 생성기는 수정하지 않았다.
- explicit role 지원은 portrait 하나이며, 알 수 없는 role/누락binding/부적절경로·license/다른SHA는 실행 전 거절한다. 파일에는 직접 그린 얼굴/머리카락/눈2개/코/입/목/의복이 있으며 native PNG도 실제 인물임을 눈으로 검토했다.
- SELF_HOSTED_VISUAL_HUMAN_PORTRAIT_BINDING_V26_STATIC.json: negative5/5 및 최종V26/V27/V29 세 묶음24개 이미지 사용처의 실제 포장 SVG SHA 대조. SELF_HOSTED_VISUAL_SAMPLE_ROLE_AUDIT_V26.json: 미지원 fallback9개 전체·대체계획·운영조회 증거.
- 로컬 새 버전 PC1280×800/mobile390×844 재시작2회씩 24회 기능 검증/오류·외부요청0, 패키지/PNG SHA 감사 완료. 원래 hover/leave, 두 포인터 렌즈/DrawSVG, 또는 split gallery native wheel을 그대로 재검증했다.
- stage/evidence: apps/lab/.wrangler/local-visuals-v27-stage 및 -evidence. 원본 시각 동일성 미검증 재구성이며 로컬 검증 수와 운영 공개 성공 수는 별개다.

분할갤러리 최종 교체는 V29이며 V28은 채택하지 않는다. 새 검증 스크립트 verify-human-portrait-bindings-v26.mjs로 strict 역할/실제 포장 SVG 바인딩을 재현한다.
