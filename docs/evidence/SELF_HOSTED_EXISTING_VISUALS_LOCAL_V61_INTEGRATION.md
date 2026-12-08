# 시각 예제 LOCAL V61 통합

동결 PLAN2행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`에 전달한다.

- SVG mask `bulk-01m36km7wtgpdvspse5ft6k96m` / `ce26f04301e026de4020`: 원래 blur circle이 SVG mask로 파란 overlay를 뚫는 구조·GSAP포인터/터치 추종·클릭10%→110%→10%너비 반경·resize를 보존했다. 원래 GSAP3.4 전체는 별도 공식3.15 core/전문 라이선스로 대체했다.
- CSS clip `bulk-01m36km846wdtjcjjgtdncpmvn` / `a36ffe783e30c9a465c3`: 원래 2layer circle clip·lerp 속도/좌표/반경·클릭 cursorSize30%→280%→30%너비 수식과 RAF를 보존했다. 원래 비디오2개 canplaythrough/play 동기화만 전체 제외했다. SVG에 가짜 video API를 붙이지 않는다.

두 예제가 같은 미확보 외부 동영상을 참조하므로 원래 녹화 내용을 복사하지 않고 직접 그린 CC0 항구 SVG 샘플만 공유한다. 새 장면의 구름/배/물결은 실제 CSS 코드로 움직인다. 서로 다른 원래 mask/clip 컨트롤러와 입력은 구분해 유지한다. 원래 동영상 내용/FPS·렌더러 동일성을 주장하지 않으며 새 코드 샘플임을 notice/basis에 명시했다. 포인터 좌표0을 touch로 오인하던 ||는 ??/안전한 touch 읽기로 수선했고 입력 안내만 추가했다. 원문 제작자/라이선스는 유지했다.

1280×800/390×844 각 독립 재시작2회8/8. native4포인터(0포함) 실제 SVG cx/cy 또는 lerp clip, 클릭2회 확대/복귀·반경/size 수식, 창 resize 경계, 새 장면 CSS변화 각각4상태초과, 오류/외부/warning0을 확인했다. 각 모바일 restart2회는 CDP의 실제 trusted touchMove로 원래 window touch listener 좌표가 바뀌고 isTrusted=true임도 확인했다. JS dispatchEvent나 핸들러 직접 호출이 아니다. 최종8파일/16실제PNG SHA와 자체 SVG/SOURCE SHA를 감사했고 lint 통과, 실제 모바일 PNG도 검토했다. 원형 reveal·video-stylecover crop은 핵심효과로 source/artifact-bound clip 검토를 기록했고 안내/전체cover 경계는 실제로 맞는다. 원본 화면 동일성 미검증 재구성이며 공용 gate·운영 공개 성과와 구분한다.
