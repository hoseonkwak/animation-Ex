# 시각 예제 LOCAL V55 통합

동결 PLAN 1행을 `prepareLocalExistingVisualsV3({root,stage,plans})`에 전달한다. `bulk-01m7a74x385hasgy2rwyeqg3b6`의 새 version은 `ce1026d6c403bbfcdb18`이다.

원래 8면 CSS3D 접지 flyer의 각 면 회전·z위치·배경 crop, 포인터 회전과 perspective, ease 및 wheel zoom·클릭 크기복귀를 보존했다. 외부 사진 flyer는 새 CC0 4×2면 포스터로 대체했고 부가 utility JS 전체를 제외해 native DOM/event API와 현대 wheel 입력으로 옮겼다. 새 MIT wrapper가 실제 8면 rect를 측정해 기본 zoom1에서 화면에 맞추며 원래 사용자 zoom은 취소하지 않는다. 원래 viewport 장식 clip은 동일 fixed scene에 한정했고 안내 문구는 밖에 둔다. 원본 화면 동일성은 미검증인 재구성이다.

PC1280×800·mobile390×844 각 독립 재시작2회, 총4/4 통과. 실제 세 포인터 위치에서 원래 rotation/perspective 수식과 ease 정착, 기본 zoom에서 8면 rect 경계, native wheel zoom1.3과 실제 면 너비 확대, native 클릭 zoom1 복귀, 안내 경계를 검사했다. 기본 CSS 자동 회전 첫 화면과 입력 후 화면의 실제 PNG 8장 및 최종 4파일 SHA를 감사했다. 모바일 실제 PNG를 검토해 접지된 4면 앞쪽과 안내가 읽히고 잘리지 않음을 확인했다. 오류·외부 요청0, lint 통과. 초기 native wheel 전달 전에 정착 상태를 읽은 검증 race는 HISTORY-wheel-event-dispatch-race.json에 보존하고 실제 목표값 변화 대기 후 전4회를 다시 검사했다. 공용 gate·운영 공개 성과와 구분한다.
