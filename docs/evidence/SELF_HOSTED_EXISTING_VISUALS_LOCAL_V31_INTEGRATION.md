# 시각 예제 LOCAL V31 통합

동결 PLAN 1행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`에 전달한다. stage/evidence는 `.wrangler/local-visuals-v31-stage`, `-evidence`다.

원래 Particle/ParticleSystem의 위치/속도/가속도/4색/프레임당크기감쇠/idle·포인터생성/클릭배경전환/resize 코드를 유지한다. 원래 p5.js/core/dom/sound 파일을 사용하지 않고 별도 독립 작성한 MIT Canvas2D/Vector/RGB·RGBA/4옥타브 value-noise 전용 어댑터로 관찰된 API만 실제 구현했다. full p5 구현이나 원래 Perlin noise 값/원본 화면 동일성을 주장하지 않는다. debug 매프레임 log1곳만 제외하고 hint를 시스템폰트와 읽을 수 있는 색으로 보완했다.

PC1280×800/mobile390×844 각각 재시작2회4/4. idle 실제 입자생성/색픽셀, native포인터 궤적→새입자/서로다른배열·픽셀, 실제 선택입자의 시간경과 크기감쇠/제거, nativeclick bg0→1의 실제 보라색→alpha검정 RGB감쇠·다시bg2 보라색복구, nativeResize의 물리canvas를 검증했다. SVG/영상 대체가 아닌 실제 원형 Canvas ellipse 실행이다.

오류·외부요청0, 패키지/PNG 최종SHA 감사·script ESLint·어댑터 구문검사 통과. 자체 어댑터 원문/전문MIT/SOURCE.json SHA를 보존한다. 원본 앱의 라이선스/제작자와 새 어댑터 저작은 구분한다. 로컬 준비 수와 부모 공용 gate/운영 공개 수는 별개다.
