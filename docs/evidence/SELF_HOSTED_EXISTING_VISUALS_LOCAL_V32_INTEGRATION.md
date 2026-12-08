# 시각 예제 LOCAL V32 통합

동결 PLAN 2행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`에 전달한다. stage/evidence는 `.wrangler/local-visuals-v32-stage`, `-evidence`다.

- Jelly panda: 원래 SVG/계층/젤리scale/좌우 얼굴/귀/루프와 원형pause를 유지한다. 누락 jQuery의3이벤트만 동등native로 옮기고 공식GSAP3.15로 실행한다. 실제 좌→우변화, nativebutton hover scale/stroke, nativepause로time/matrix/PNG완전동결2장, native재시작, 실제onComplete다음루프·다음loop기하를 확인했다.
- Ice pop: 원래 SVG/빠른진입·휘어지는d/3색 DrawSVG잔상/ellipse splash/그림자/퇴장/5배속loop를 유지한다. 옛JS/제한DrawSVG를 통째로 제외하고 별도공식core/DrawSVG3.15를 쓴다. 원래Anticipate 보조의 inOut은 수식상1.70158×1.525 overshoot이므로 공식Back.inOut(2.5949095)로 옮겼다.101개 입력의 최대오차<1e-12를 검사했다(단순1.70158로는 자동검사가거절하므로 채택하지않았다).

실제 PC1280×800/mobile390×844 재시작2회씩8/8. Ice는 real-clock 비정수비율 표본으로 한루프이상 관찰하여x범위>150/서로다른path·line3종/iteration 증가를 확인했다. 원래SVG600뷰포트에 들어오고나가는 비상호작용 장식으로만 한정한 source/artifact-bound clipReview, 가운데보이는phase를 보존했다. 원래타이밍/clip을 바꿔검사를피하지 않았다.

오류·외부요청0, 패키지/PNG최종SHA감사·script ESLint 통과. 일반before/after16PNG+실제paused추가8PNG도 FINAL_AUDIT에SHA대조. 원본 시각 동일성 미검증 재구성이며 로컬준비수와부모공용gate/운영성공수는별개다.
