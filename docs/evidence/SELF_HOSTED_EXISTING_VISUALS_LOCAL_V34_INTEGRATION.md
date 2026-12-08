# 시각 예제 LOCAL V34 통합

PLAN 1행을 plain prepareLocalExistingVisualsV3에 전달한다. stage/evidence는 local-visuals-v34-stage/-evidence다. 자동차의 원래 SVG 자동차/물결/270개 하트·버블 풀/분사 Physics2D/팝 DrawSVG/6초 루프를 유지하고 옛 JS whole 제외 후 공식3.15 core/MotionPath/Physics2D/DrawSVG로 전환했다. 옛 MorphSVG.pathDataToBezier의 같은 cubic 경로·차체오프셋을 공개 getRawPath/transformRawPath/rawPathToString으로 옮겼다. 처음 rawPath 중첩 배열을 직접 넘겨 MotionPath가 점 객체 배열로 해석하여 CSS indexed property 오류가 난 실제 실패는 REPAIR_HISTORY에 보존했다. 문자열 경로로 전달하는 최종 새버전에서 전체4회 다시 검증했다. 원래 source pooling/타이밍/그림/오프셋은 유지한다.

PC1280×800/mobile390×844 각각 독립 재시작2회 4/4. 실제7초 이상 관찰로 y굴곡/접선회전/차체bounce/길−1200이동/loopwrap, heart와bubble 두종의 실제 분사/270개 고정풀/팝circle확장을 확인했다. 실제 모든 phase에서 차체 경계를 확인했으며 원래 SVG의 물결·나가는 장식입자 clipping만 source/artifact/indexHTML-bound intentionalClipReview로 설명했다. 오류·외부요청0, 실제8PNG/8파일 SHA감사 통과. 원본 화면 동일성 미검증 재구성이며 공용 게이트·운영 성공과 구분한다.
