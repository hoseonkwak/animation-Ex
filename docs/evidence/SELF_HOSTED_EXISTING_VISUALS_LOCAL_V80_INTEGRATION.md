# 시각 예제 LOCAL V80 통합

동결 PLAN1행을 plain prepareLocalExistingVisualsV3로 포장한다. `bulk-01m4xdzm030g2r5ak9hdxmmnnx`, version `ccb55958814db36b5973`.

원래 masonry분할(50px/min3/20px padding)/5배 grid/native drag clamp/.075 압력/.2 좌표 보간/.01 alpha fade/가시영역 지연로딩을 보존한다. 공식 Pixi5.0.2→5.1.6 MIT 및 같은버전 공식정적 uniform adapter로 엄격CSP에서 실행한다. 이름이 unsafe-eval인 패키지는 공식적으로 new Function 없는 환경을 위한 구현이며 CSP를 완화하지 않았다. 원문 두 GLSL의 별도 Shadertoy 출처 표시를 발견해 두 블록 모두 전체 제외하고 자체 격자/방사왜곡·RGB분리 GLSL로 대체했다. 원래 광학수식/시각동일성은 주장하지 않는다. Unsplash 전부 제외 후 자체 CC0 여섯주제SVG를 로컬fetch/Image/cover Canvas texture로 적용한다.

resize마다 renderer/context/ticker를 추가생성하던 경로를 한 context 재사용·texture/filter 해제로 수선했다. 처음 실검사에서 파기한 filter가 shader system에 bind된채로 남아 resize 오류가 난 기록을 보존하고 공식 shader.reset 후 파기하도록 수정했다. 새 버전 전체4회를 다시 통과했다. 느린 headlessGPU에서는 2.1초에 원래 .01fade가 완료되지 않아 실제 alpha>.95를 최대15초 기다리며 기준은 유지한다.

PC1280×800/mobile390×844 각 독립2회4/4에서 native2drag/모바일CDP터치/실제 GL pressure uniform·pressure release·clamped target/visible geometry와 texture dimensions/실제픽셀변화를 검증했다. 매회 native resize2번에서 같은 contextUID·실제 ticker linked-list listener2개·해제된 texture수·전체 canvas 경계를 확인했다. 부분타일은 원래5배 드래그 그리드의 화면 경계 설계이며 source/artifact-bound before/after와 입력증거를 분리했다. 실제 PC/mobile PNG에서 자체 그림의 그리드를 확인했다.

13실행파일 SHA·기본8PNG+drag8PNG·실패기록2개·자체support/GLSL/license4개 감사, 재포장4artifact동일, prep/verify lint 통과. JS/리소스/외부요청/비GPU 경고0; GPU ReadPixels 성능경고는 원문 그대로 별도 기록. 원본 동일성 미검증 재구성이며 공용 발행/운영배포와 구분한다.
