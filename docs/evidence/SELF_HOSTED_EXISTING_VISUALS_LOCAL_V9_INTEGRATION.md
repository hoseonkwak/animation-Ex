# 시각 예제 LOCAL_V9 4개 통합

`SELF_HOSTED_EXISTING_VISUALS_LOCAL_V9_PLAN.json`의4개를 동결했다. 기존 frozen `prepareLocalExistingVisualsV3({root,stage,plans: plan.items})` 계약을 그대로 사용한다. `prepare-visuals-local-v9.mjs`는 동결 JSON만 읽는다. 별도 stage는 `.wrangler/local-visuals-v9-stage`, 캡처는 `.wrangler/local-visuals-v9-evidence`다. 공용 pipeline/catalog/release는 수정하지 않았다.

BEHAVIOR16/16은 PC1280×800와 모바일 viewport390×844, 각각 독립 재시작2회다. 동일 sourceSignature/version/artifactSha256를 확인하고 sandbox allow-scripts를 유지했다. exact stage origin의 GET/HEAD 외 요청0, console/page errors0, invalid-property/missing-plugin 경고0이다. 실제 의미별 입력·동작과 실제 PNG 변화를 확인했다. FINAL_AUDIT은 포장33파일 SHA와32캡처 SHA를 재대조했다. 운영 공개 또는 원본과 시각 동일성 검증으로 집계하지 않는다.

Circle of Lights는 원본1000/2000입자 알고리즘, GSAP16초 proxy, 포인터 시간 제어와 원래 setup/draw/windowResized를 보존했다. p5.js를 복구했다고 표시하지 않는다. 관찰한 원본이 사용하는 수학·랜덤·Canvas2D 원/색/screen 합성·resize/포인터 연산만 직접 작성한 `authored-circle-canvas-bridge-v1/canvas-bridge.js`로 구현했다. 실제1000/2000입자 렌더, screen 합성, 프레임 증가, trusted pointer 양쪽 시간 제어, native resize/복귀를 검사했다. 이 소스별 독립 어댑터는 p5 전체 구현이나 noop stub가 아니다. 원문 자체 MIT 고지, SOURCE.json과 authoredSupport SHA를 유지한다.

Colour Diver는 원래 SVG 아치/반사/폴리곤 입자/세 종류 물결 반경을 보존한다. GSAP legacy cycle.physics2D/cycle.attr는 현재 GSAP3의 실제 함수값 API로 정확히 옮겼다. 실제 Physics2D 좌표/scale와 DrawSVG dash, 세 반경을 검사했다. 짧은0.3~0.9초 입자 창을 기본 poll 간격이 놓쳐25ms 간격으로 실제 관찰했다. source 동작을 느리게 하거나 성공 기준을 빈 화면으로 완화하지 않았다.

중요한 기존 캐시 결함: `__codepen_assets__/6e4a369c7197ecb9c6d4034e.js`는 CSSTransform0.2.2(2015-05-26)이며 header에 Club GreenSock 유효 membership 필요 문구가 있다. 실제로 http://greensock.com/requires-membership/?plugin=CSSTransform&source=codepen 으로 이동했다. 이 제한된 자산 전체와 script 참조를 새 포장에서 제외했다. 원본 캐시는 수정하지 않았고 도메인 검사/라이선스 검사를 우회하지 않았다. 원본 app은 해당 plugin 전역 API를 호출하지 않으며, 사용하는 x/y/scale는 공식 GSAP3 기본 CSSPlugin에서 처리한다. 제거 자산의 SHA/경로/제한 근거는 omittedRestrictedDependency에 기록했다. 원래 라이선스 고지는 그대로다. 실제 미사용 EndArrayPlugin 외부 script도 제거했다. parent 공용 정적 gate에서 CSSTransform header 탐지가 필요할 수 있다.

Help Icon Animation은 실제 jQuery 입력 열기→텍스트 입력→초록 체크→닫기/입력 초기화를 유지한다. FontAwesome 이미지는 직접 작성한 CSS 구명환과 Unicode 체크/닫기 표시로 바꿨다. 원본이 전혀 호출하지 않는 GSAP/SplitText/jQueryUI를 포장에서 제거했으며 local jQuery2.1.3만 필요하다. 미사용 animate.css도 제거했다. 네 번 모두 실제 입력과 모바일 input 경계를 검사했다.

Lemonheads - Swissted는 원래 CSS3D cuboid 포스터/글자 면/GSAP 순서와 클릭 restart를 유지했다. Typekit은 system font로 대체하고 원본 resize의 height-only scale에 width 조건을 함께 적용했다. 원본 도형을 가리지 않고 PC·모바일의 전체 포스터 크기가 들어온다. 실제 matrix3d 변화와 trusted stage click 뒤 원래 master timeline이 재시작되는 것을 검사했다. 포스터 내부 원래 회전하는 글자 면의 디자인상 겹침을 원본과 동일한 시각이라고 주장하지 않는다.

버전: Circle `5fa3b161722d7d219ed0`, Colour `19295fbd8477fcffc9d6`, Help `4ddb79b3c29881c70a8e`, Lemonheads `4a6eac3b2ea23948f396`. 모든 RECONSTRUCTION.json의 top-level D-080/not-verified/sourceCanonicalUrl을 감사했다. 동결 후 소스 수정은 새 버전과 네 번의 새 증거가 필요하다.
