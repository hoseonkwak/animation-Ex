# 시각 예제 LOCAL V67 통합

동결 PLAN1행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`로 포장한다. `bulk-01m4wq44r8y9jfnjx59q67x51t` version은 `e636183613f0096496bc`다.

원래 페이지 intro title 등장·흑백 양패널 scaleX/scaleY 전환·상단 퇴장·header fade/stagger와 hero skew/y/autoAlpha 타임라인을 보존했다. 옛 core/DevTools 파일은 전체 제외하고 공식 GSAP3.15 core·전문 라이선스를 고정 로컬 사용한다. 외부 custom font는 전체 제외/시스템 serif·sans로 대체하고 stock hero사진은 자체 CC0 인물 SVG로 바꿨다. 좁은 창의 제목크기·header줄바꿈·hero열비율을 조절하며 원래 등장 로직·내용·링크는 유지했다. 원래 네 링크는 demo anchor이며 실제 페이지 기능이라고 주장하지 않는다.

최초 모바일 bodyWidth460을 실제 경계 검사에서 발견했다. 반응형 CSS가 원문 뒤쪽 CSS에 덮인 원인을 확인해 최종 head의 scoped style로 옮긴 새 버전을 만들었으며 실패 JSON을 보존하고 최종 네 번 모두 재검사했다. 내용 잘림을 overflow:hidden으로 가리지 않았다.

PC1280×800/390×844 각 독립 재시작2회4/4에서 실제 시계 관찰로 title fade→패널 scaleX→scaleY→위로 퇴장→header/hero 완전 등장 단계가 나타남을 검증했다. title/모든4링크/hero title·사진의 가로 경계와 body/document 폭을 검사하고, 원래 긴 데스크톱 hero는 native vertical scroll로 사진 하단 전체가 도달 가능한지 확인했다. 모바일 실제 PNG에서 Bon제목·네 링크·사람 샘플 전체가 보이고 가로 넘침이 없다. 최종6파일/8PNG SHA 감사·오류/외부/warning0·lint 통과. 원본 사진/인물/서체/화면 동일성 미검증 재구성이며 공용 검사·운영 발행과 구분한다.
