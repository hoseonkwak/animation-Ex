# Explicit human portrait split-gallery repair V29

운영 기존31d6d236083f25aeb85f는 원래 V13에서 미지원 portrait role이 풍경으로 fallback되어 있었다. 새 ffef67e255c01ea64f5e를 채택한다. 중간 V28은 통합하지 않는다. 기존 계획/소스/증거는 그대로 보존했다.

- 동결 PLAN 1행을 plain prepareLocalExistingVisualsV3에 전달하기 전 assertHumanPortraitBindings 실행. 실제 자체 인물SVG4개와 SHA/CC0/license/path/role을 검증한다. 인물의 원본사진이나 동일성 복구는 주장하지 않는다.
- 자연폭600px SVG가 모바일 절반폭195px 창의 왼쪽만 보이지 않도록 기존 .slide img에 width/height100%, object-fit:cover/center만 적용한다. 원래8slide의 fixed/scrolling/두 nativewheel 상태기계는 유지한다.
- PC1280×800/mobile390×844 각각 재시작2회4/4. 초기 실제 point-hit에서 local IMG/cover가 보이는 상태와 실제 mobile PNG의 인물 얼굴을 눈으로 확인했다. 두 nativewheel/8slide/캡션fits/오류·외부요청0/패키지·PNG SHA 감사도 새 버전에서 완료했다.
- stage/evidence .wrangler/local-visuals-v29-stage 및 -evidence. 기존V28의8PNG/실행증거는 별도로 보존한다.
- 역할 감사 SELF_HOSTED_VISUAL_SAMPLE_ROLE_AUDIT_V26.json과 negative5/명시적 포장바인딩검사 STATIC 근거를 함께 보존한다. 부모공용 gate/운영공개는 별도다.
