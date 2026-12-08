# Snake Cube Roll WebGL2 원본보존 실행

LOCAL_V15_PLAN1개를 동결했다. 같은 frozen prepareLocalExistingVisualsV3 계약이며 전용 prepare/verify-visuals-local-v15.mjs와 `.wrangler/local-visuals-v15-stage`를 사용한다. 공유 카탈로그/release는 수정하지 않았다. version162f0d5629d36167445e.

원인은 원래 ES module driver가 https://esm.sh/twgl.js@7.0.0 을 실행 중에 import하는 외부 의존성이었다. 원본 vertex/fragment GLSL3.00ES, 큐브·바닥 거리장, 네 단계90도 회전, 그림자·반사, 타일 패턴과 source Mouse class를 변경하지 않았다. 동일7.0.0 공식 npm module을 local vendor로 포장했다. 새 드라이버로 바꾸거나 다른 배경/도형을 제작하지 않았다.

`content/reconstruction-dependencies/twgl-7.0.0-visuals-v15`에는 원문 MIT license/header와 수정하지 않은 twgl-full.module.js가 있다. 실제 ESM에 추가 import가 없는 것을 확인했다. registry metadata의 tgz SHA1/SRI, tarball SHA256와 JS/원문 license의 SHA·bytes를 SOURCE.json에 기록했다. 원래 source의 attribution/comment도 유지한다. sampler 선언 두 개는 shader에서 사용되지 않으며 외부 texture를 요청하지 않는다.

BEHAVIOR4/4는1280×800/390×844 각 독립 재시작2회다. sandbox allow-scripts와 exact stage origin GET/HEAD만 허용해 실제 module import가 작동한다. 외부 요청0·console/page errors0·WebGL error0, context lost:false다. 실제 활성 WebGL program이 link되고 두 shader가 compile되는 것을 확인했다. getShaderSource의 실제 vertex/fragment SHA가 포장 원문의 두 GLSL SHA와 정확히 같음을 매 관찰마다 검사했다. 단순 GLSL script 태그 존재로 통과시킨 것이 아니다.

실제 u_time 증가와 viewport/canvas/u_resolution 일치, native mousedown/move로 원본 u_mouse의 평활 좌표와 drag flag1이 변하는 것을 확인했다. mouseup 후 flag-1로 돌아오면 원래 shader가 drag 카메라를 해제한다. 각 단계의 실제 uniform/program 상태와 실제 다른 PNG를 기록했다. 전체 Canvas/document 폭은 두 viewport와 같다. 모바일 기본 장면과 PC 기본 장면에서 실제 큐브/지면/굴러가는 형태를 직접 검토했다. 크게 drag하면 원래 카메라 구도상 큐브가 화면 가장자리로 움직일 수 있으며 이를 다른 도형으로 바꾸거나 카메라를 제한하지 않았다.

GPU raymarch shader여서 headless software renderer에서는2D 사례보다 검사 시간이 길다. 원래 display resolution/알고리즘은 유지했고 검사를 위해 해상도를 낮추거나 타임라인을 seek하지 않았다. 동시에 한 페이지만 사용했다.

FINAL_AUDIT은 sourceSignature/version/artifactSha256와 포장7파일·8PNG SHA를 재대조했다. source/license/D-080/not-verified/sourceCanonicalUrl을 유지한다. 원본 화면 비교 또는 운영 공개 성공으로 집계하지 않으며 parent 공통 gate가 별도로 필요하다.
