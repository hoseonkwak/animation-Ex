# 시각 예제 LOCAL V36 통합

동결 PLAN1행을 plain prepareLocalExistingVisualsV3에 전달한다. 원래 SVG 이전/다음/닫기 3개버튼, DrawSVG 진입/hover/leave/click라벨 타임라인, jQuery3.1.0 입력·buffer 상태기계를 유지했다. 옛GSAP/제한DrawSVG 파일은 통째로 제외하고 별도공식3.15 core/DrawSVG와 전문을 사용한다. jQuery도 공식원문 고정 로컬 MIT·npm배포근거를 재사용했다. 모바일150px SVG가 원래44px여백보다6px넘치는 실제폭396px실패를 HISTORY에 보존하고 content여백을50px로 보완했다. clipping은 추가하지 않았다.

실제 각3버튼 nativehover→검정stroke/mudscale1→nativeleave 흰stroke/mudscale0, 양쪽화살표 nativeclick→click라벨/확대→빠져나온native mouseout buffer자동복귀까지 확인했다. 원래 close click무동작은 유지하고 효과는 hover/leave로 검증했다. 테스트가 GSAP timeline thenable을 반환하여 대기했던 probe오류와 inlineanchor0크기를 실제hit-area로 측정한 수정도 HISTORY에 남겼다. 런타임 상태를 강제변경해 통과시키지 않았다.

최종 새버전 PC1280×800/mobile390×844 ×재시작2회4/4, 모든hit경계/문서폭 정상, 오류·외부0,8실제PNG·8파일 SHA감사·lint통과. 원본화면 동일성 미검증 재구성이며 공용게이트/운영성공과 구분한다.

