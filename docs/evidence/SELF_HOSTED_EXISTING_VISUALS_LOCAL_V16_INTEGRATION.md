# 원본 페인트 드립의 독립 Canvas2D 실행

LOCAL_V16_PLAN1개를 동결했다. same frozen prepareLocalExistingVisualsV3 계약이며 전용 prepare/verify-visuals-local-v16.mjs, stage `.wrangler/local-visuals-v16-stage`다. version114397ba5e89ca9666f8. origins는0개이고 공용 stage/catalog/release는 수정하지 않았다.

원래 CodePen의 points 배열, 화면 폭마다 점 하나, setup/draw, 매 프레임5개 open path stroke, 모든 점이 화면 아래로 내려가면 다시 시작하는 코드를 보존했다. p5.js 배포본을 확보했다고 표시하지 않는다. 이 원본이 실제 사용하는 Canvas2D open path/gray-alpha stroke/line width/background/native resize 작업과4옥타브 smooth value noise를 별도 직접 작성한 `authored-drip-canvas-bridge-v16/canvas-bridge.js`로 실행한다. p5.js 구현 소스는 읽거나 복사하지 않았다. 원래 p5 Perlin 값과 이 독립 value-noise 필드가 같다는 주장을 하지 않고 차이를 notice와 source evidence에 적었다.

지원 연산은 실제 native Canvas path/색/선을 그린다. noFill은 렌더러의 실제 채우기 flag를 끄고 endShape가 open stroked path만 그리게 한다. noop p5 전체 stub가 아니다. 원본이 사용하지 않는 API는 제공하지 않는다. live width/height/frameCount와 source setup/draw/windowResized callback, pagehide RAF 취소만 포함한다. 단일 export 키워드만 제거하고 원본 classic script 앞에 설치한다. authoredSupport path/SHA/runtimetransform과 SOURCE.json·자체 MIT 고지를 보존했다.

실제 원본 windowResized는 Canvas만 바꾸고 기존 폭의 점 배열은 그대로라서 커진 화면의 새 구역이 비었다. 해당 원본 callback에 reset() 한 줄을 추가해 새로운 화면 폭에 맞는 점 배열을 만든다. 다른 애니메이션이나 source 시간을 바꾸지 않았다.

BEHAVIOR4/4는1280×800/390×844 각 독립 재시작2회다. 각 원래 viewport에서 실제 points Y min/max·wave 차이, frameCount·stepsPerFrame5, Canvas getImageData의 실제 잉크 면적/아래 경계와 다른 PNG를 확인했다. native viewport resize로 점 개수와 실제 Canvas 크기가 새 폭/높이에 맞고 복귀하는지 검사했다.

자율 재시작 검사는 source 함수를 직접 호출하거나 시계를 조작하지 않았다. 보조 native viewport의 높이를96px로 줄여 원래 드립이 화면 아래를 벗어나게 한 뒤 실제 maxY가 증가했다가25px 이상 떨어지는 source reset을 제한시간 안에 관찰했다. 실제 frame/min/max 시계열을 보존한다. 그 뒤 원래 PC/모바일 viewport로 복귀하고 실제 경계·배열 크기를 다시 확인했다. 원래 표준 viewport의 before/after PNG와 이 보조 검사를 구분했다.

sandbox allow-scripts, exact stage origin GET/HEAD 외 요청0·console/page errors0을 유지했다. sourceSignature/version/artifactSha256와 포장3파일·8PNG SHA를 FINAL_AUDIT에서 대조했다. source support SHA와 D-080/not-verified/sourceCanonicalUrl도 검사했다. 모바일 실제 그림도 검토했다. 원본 시각 비교나 원본 p5 noise 복구·운영 공개 성공으로 세지 않으며 parent 공통 gate가 별도로 필요하다.
