# 시각 예제 LOCAL V19 통합

- 동결 PLAN 2행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`에 그대로 전달한다. stage/evidence는 `.wrangler/local-visuals-v19-stage`, `-evidence`다.
- 여성 SVG: 원래 얼굴/눈/눈썹/귀/머리카락과 blink/dizzy 타임라인 보존. 별도 공식 GSAP3.15.0/CustomEase/CustomWiggle. native2좌표에서 실제 눈/귀/얼굴 이동을 측정하고 PC에서 원래500px 급격 이동 조건의 어지럼 시작/6초 복구를 검증했다. 작은화면에서500px조건은 원래대로 유지한다.
- Canvas Dot: 원래2 Canvas의 점 확대/밝아짐/소멸/resize, SVG path를 따르는 배경 점과 순회 보존. 공식 고정 MIT tween.js16.3.5로 미확보 unversioned의존성을 교체하고, 미확보 외부 패턴은 독립 제작 CC0 회로타일로 바꿨다. DOM에 붙이지 않은 path 개수로 잘못 비교하던 종료조건을 실제 paths.length로 고쳐10경로 뒤 배열 초과를 막았다.
- 실패 이력은 REPAIR_HISTORY.json에 보존한다. 초기에 잘못된 배경 Canvas를 읽고 TWEEN을 미사용으로 오분류한 실패를 수정했다. 이후 원래3초 이동+2초 정지와 정확히 같은5초 간격 관찰은 정지구간에만 걸리는 alias였다. source/시계는 바꾸지 않고3.7초 간격14회51.8초 실제 관찰로 전체 경로 순회 후에도 이동/오류0을 확인했다.
- PC1280×800/mobile390×844 재시작2회씩8/8; 오류·외부요청0. native 포인터 후 실제 Canvas 픽셀 밝아짐→소멸, native resize2Canvas 경계 확인. source/artifact/capture SHA 감사 통과.
- 원본 시각 동일성 미검증 재구성이며 로컬 준비 수다. 부모 공용 gate 및 운영 배포 증거는 별도로 필요하다.
