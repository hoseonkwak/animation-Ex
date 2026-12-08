# 시각 예제 LOCAL V37 통합

PLAN1행을 plain prepareLocalExistingVisualsV3에 전달한다. 원래GLSL 두패턴의 원↔육각별모핑/반복·회전·색·줌, 원래tick uniform 수식/미디어reducedmotion/resize앱코드는 그대로 보존했다. 두shader원문은 baseline과 packaged HTML에서 정적으로 완전동일 검사한다. 외부regl원문은 포함하지 않으며 독립작성한 MIT WebGL1 전용backend가 실제shadercompile/link/vec2버퍼·uniform/삼각형/RAF·viewport를 수행한다. 전체regl라이브러리나원래renderer동일성복구라고 주장하지 않는다. 새backend코드/전문MIT/SOURCE SHA를 명시했다.

2뷰×재시작2회4/4 실제 WebGL LINK_STATUS true/getError0, 실제uniform time증가·다색모핑PNG, native reduced-motion미디어에서time900동결·실제PNG2장동일, 해제후재개, 실제viewport resize drawingbuffer/uniform갱신을 확인했다. GLSL을다른그림으로바꾸지 않았고 동작을강제로seek하지 않았다. 오류·외부0,5파일/일반8PNG+실제reducedmotion8PNG SHA감사·scriptlint통과. 자체backend node syntax검사도통과. 원본화면동일성미검증 재구성이며 공용게이트/운영성공과 구분한다.
