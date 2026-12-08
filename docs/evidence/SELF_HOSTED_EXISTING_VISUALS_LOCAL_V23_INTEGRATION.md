# 시각 예제 LOCAL V23 통합

동결 PLAN 2행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`에 전달한다. stage/evidence는 `.wrangler/local-visuals-v23-stage`, `-evidence`다.

- Sortable table: 원래3열×6행과 header handle/150ms정렬을 유지한다. unversioned latest를 공식 MIT1.15.6으로 고정했고 없는 중복 sortable.js만 제외했다. native header drag로0열을2열 뒤에 옮기면6개 원래 셀 값이 함께 이동하며, native reverse drag로0/1/2순서가 복구된다. PC/mobile viewport 각각2회 검증했다.
- 1,100 milestone: 원래 글자5개의 시차 춤·두 SVG캐릭터·회전·credit를 유지한다. 공식 MIT Splitting1.0.5, 시스템 monospace/로컬 baseline으로 로컬화했다. 잘못 붙은 CSS animation token linear-0.7s를 linear -0.7s로 분리해 원래 선언된14초 flip이 실행된다. 실제5char/2avatar의 서로 다른 CSS transform과 진행 상태·경계를 실시간 관찰했다. 부가 credit JS만 제외하고 @keyframers 링크/SVG 내용을 유지한다.

PC1280×800/mobile390×844 재시작2회씩8/8. 오류·외부요청0, 패키지/PNG 최종SHA 감사와 script ESLint 통과. normalize 누락으로 인한 초기 CSP 실패는 REPAIR_HISTORY에 보존했다. 원본 화면 동일성 미검증 재구성이다. 로컬 준비/검증 수와 부모 공용 gate/운영 성공 수는 별개다.
