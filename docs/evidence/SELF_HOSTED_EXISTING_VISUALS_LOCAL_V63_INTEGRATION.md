# 시각 예제 LOCAL V63 통합

V62는 실행 자체는 통과했으나 0~9라는 source id를 숫자 그림으로 잘못 설명한 중간 버전이므로 채택하지 않는다. 원래 그림은 8방향 그라디언트 문양의 morph keyframe 단계다. 최종 V63은 안내/notice를 빛의 마법·문양 shape-stage로 바로잡고 새 version에서 실제4회를 다시 검사했다. V62 source/실행 기록은 보존한다.

동결 PLAN1행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`로 포장한다. `bulk-01m36kma4gcqx03efa6c33sqv4` version은 `bf9fa17a0f73f9a6938b`이다.

원래 8방향 SVG 그라디언트 문양의 0~9단계 path morph·회전 커서·클릭 충격/flash·600ms 입력 잠금 후 복귀, 입자12개와 클릭6개 push를 보존했다. 옛 GSAP3.2.6/제한·미사용 플러그인 전체는 제외하고 별도 공식3.15 core/MorphSVG 및 전문 라이선스를 사용한다. 같은 공식 jQuery3.4.1/particles.js2.0.0 MIT를 로컬 고정했고 registrySHA1/SHA512와 tar/file SHA·전문 license를 유지했다. 무한 입자 증가를 막기 위해 원래 잠금 해제시72개 상한과 oldest제거만 추가했다. 움직이는 큰 커서 clip은 동일 fixed필드에 한정하고 안내를 추가했다.

1280×800/390×844 각 재시작2회4/4: native 내부 포인터 위치·SVG경계, 실제 클릭 8개 path 각5개 초과 geometry/길이 변화·배경 flash·잠금 중 추가 클릭 무효·opacity 복귀를 관찰했다. 600ms는 복귀 시작/입력 unlock이고 .5초 opacity tween 완료는 그 뒤라 구분하여 기다렸다. native성공 클릭12회(+잠금중1회)에서12→18→24→…72 cap/원래 객체 제거/재클릭/Canvas1개 고정, 실제 입자 이동·커서 회전을 검사했다. 초기 관찰의 복귀 시작/완료 혼동과 회전 커서 가장자리 캡처 경로 실패는 V62 HISTORY에 보존했다. 실제 문양을 확인한 후 V63 안내·설명을 고쳤다.

최종10파일/8PNG SHA 감사·오류외부0·lint 통과. 모바일 실제 PNG를 검토해 8방향 그라디언트 문양/분홍 입자/안내가 보임을 확인했다. 원본 화면 동일성 미검증 재구성이며 공용 gate·운영 공개 성과와 구분한다.
