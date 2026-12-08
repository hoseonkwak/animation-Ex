# 시각 예제 LOCAL V30 통합

동결 PLAN 1행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`에 전달한다. stage/evidence는 `.wrangler/local-visuals-v30-stage`, `-evidence`다.

원래 circle grid/포인터거리별 radius/ease/Canvas clip이미지/원본 dat.gui parameter/Stats/resize 코드를 바꾸지 않았다. 같은 고정 Apache2.0 dat.gui0.7.3과 MIT stats.js0.17.0의 기존 공식 원문·라이선스 snapshot을 재사용한다. 원본이미지는 직접 생성한 CC0 풍경 SVG로 대체한다(인물 주장 없음). 외부폰트/reset만 로컬 기본값이다.

PC1280×800/mobile390×844 재시작2회씩4/4. native2포인터 위치의 실제 context.arc 반지름 확대/최대반지름 위치, nativeGUI radius9·size60 입력 후 원래 build의 실측반지름·grid arc수 재구성, Stats checkbox 켜고끄기의 실제canvas추가/제거, nativeviewportresize 후 물리canvas/grid크기를 검증했다. observer는 원래 Canvas context 메서드에 위임해 실제 호출 인자만 관찰하며 수학/시계/소스값을 대체하지 않는다. 실제 PNG도 변경된다.

오류·외부요청0, 패키지/PNG SHA 감사·script ESLint 통과. 원본 화면 동일성 미검증 재구성이며 로컬 준비 수와 부모 공용 gate/운영 성공 수는 별개다.
