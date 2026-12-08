# 시각 예제 LOCAL V22 통합

동결 PLAN 2행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`에 전달한다. stage/evidence는 `.wrangler/local-visuals-v22-stage`, `-evidence`다.

- SVG 이미지 reveal: 원래 두 이미지/움직이는 SVG clipPath/4개 morph path/500ms 연속 callback/포인터 lag/hover 숨김을 보존했다. 같은 Snap0.5.1의 해당 path animation은 기존 sandbox에서 unsafe-eval을 시도해 실패했다. 실패는 REPAIR_HISTORY에 남기고 원래 d4개·linear500ms·콜백 순서를 공식 GSAP3.15/MorphSVG로 옮겼다. Snap 파일 전체를 제외하고 CSP를 넓히지 않았다. 원래3번째 d 끝의 잘못된 따옴표1자를 고쳤고 외부2이미지는 서로 다른 자체CC0 풍경 샘플이다.
- 포인터 좌표 원리: 원래 viewport -50..50% mapping/ticker/수치 로그를 보존하고 공식 GSAP3.15와 자체CC0 일반 화살표로 로컬화했다. native2좌표에서 실제 x/yPercent와60×40px 이동, 표시된 transform 수치·화면내 로그를 검증했다. mobile clientY는 native 정수 좌표590이므로 실제 원래 mapping값19.9052를 기준으로 검증하고, 로그는 원래 round로20%를 표시한다.

PC1280×800/mobile390×844 재시작2회씩8/8, 오류·외부요청0. 실제 clip translate/morph/path length/보이는다른이미지/leave opacity0 및 실제 포인터 이동을 검증했다. 패키지/PNG 최종 SHA 감사와 script ESLint 통과. 원본 시각 동일성 미검증 재구성이며 로컬 준비 수와 부모 공용 gate/운영 성공 수는 별개다.
