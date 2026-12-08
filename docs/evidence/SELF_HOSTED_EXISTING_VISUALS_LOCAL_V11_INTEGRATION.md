# 하트 원형 레이어와 포인터 추적 2개

LOCAL_V11_PLAN 동결2개, 같은 frozen prepareLocalExistingVisualsV3 계약이다. prepare/verify-visuals-local-v11.mjs와 `.wrangler/local-visuals-v11-stage`만 사용했고 공용 카탈로그/release는 수정하지 않았다.

하트 원형 레이어는 원본11개 circle layer와88개 heart path를 보존한다. 실제 layer transform·heart rotation/fill·circle stroke-width 변화와 픽셀을 검사했다. 원래7.5초 반복에서 특정 circle5는 이미30px 부근에 머무는 단계가 있어 해당 하나만 비교한 초기 검사4회가 실패했다. 원문/실측으로 다른 layer의 선 두께가15→25px,21→28px 등 실제 변하는 것을 확인한 뒤 전체11개 중 실제 변화가 있는지 검사했고, 원본 시간/동작/성공 기준을 빈 그림으로 바꾸지 않았다. 사용하지 않는 legacy trial 전체는 제외하고 정식 GSAP3.15.0 core만 유지한다.

SVG의 원래 preserveAspectRatio slice는 화면 전체를 채우는 반복 배경 구도다. 중심 원과 하트가 바깥으로 확대되며 화면 가장자리에서 잘리는 장식은 원래 소스의 의도된 pattern이며 요소를 감추기 위해 새 clipping을 넣지 않았다. 전체 SVG rect 자체가 viewport와 맞고 document/body 가로 overflow가 없다. 모바일 실제 캡처를 검토했다.

포인터 원은 원본 jQuery mousemove→GSAP0.3초 left/top 보간을 유지한다. 필요 없는 Modernizr만 제외하고 정식 local jQuery2.1.3/GSAP3.15.0을 사용한다. 두 번의 실제 native pointer 이동에 대해 원의 CSS 좌표가 각 target과 일치하고100px 원 전체가 viewport 안에 들어오는지 검사했다. 초기 위치/첫 위치/둘째 위치를 기록했다. 원 제작자 credit helper는 보존했다.

BEHAVIOR8/8: PC1280×800/390×844 각 독립 재시작2회, sandbox allow-scripts, exact stage origin GET/HEAD 외 요청0·console/page errors0·missing/invalid-property 경고0이다. sourceSignature/version/artifactSha256 및 before/after PNG SHA를 기록했고 FINAL_AUDIT에서 실제 포장15파일·16캡처를 재대조했다. top-level D-080/not-verified/sourceCanonicalUrl 검사도 유지한다. 원본 시각 동일성/운영 공개 완료로 집계하지 않는다.

버전: heart a2af741fdfaaaeb54299, pointer4970b1a84301e0f38764. 동결 파일 변경은 새 버전과 네 번의 새 증거가 필요하다.
