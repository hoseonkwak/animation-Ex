# WebGL 링/도넛 주제의 독립 새 저작

SELF_HOSTED_VISUAL_DONUTS_AUTHORED_V1_PLAN1개를 동결했다. kind:authored/sourceCodeCopied:false이며 원본 코드 확보/원본 시각 비교 성공으로 세지 않는다. 사용자 승인 D-080의 자료 부족 사례별 새 제작 범위다.

저장된 원본은 제목의 WebGL 링, use-the-platform.com/webgl-donuts/dist/js/final.min.js 외부 앱 주소, Canvas will be created by Javascript 주석과 보라색 CSS gradient뿐이다. 실제 Canvas가 실행되거나 링 형태를 관찰한 자료는 없다. 원본 앱 코드·링 개수·색상·카메라 동작을 안다고 주장하지 않는다. 원본 호스트403/429 재요청은 하지 않았다. 자체 API의 cvaneenige/egNYmb 출처를 유지했다.

원본 WebGL/링·도넛 주제를 유지하며 새3D 토러스 세 개를 직접 제작했다. WebGL2 raymarch shader의 실제 토러스 거리장, 서로 다른 회전축/반경/색/조명, native drag 카메라, 정지/재개·팔레트 전환은 모두 새 저작이다. 다른2D 배경이나 범용 카운터로 대체하지 않았다. 외부 JS·texture·이미지·font는 사용하지 않는다. 새 HTML/CSS/JS와 자체 MIT 고지만 포장한다. 원본 코드의 재현/복구라는 표시가 없으며 예제 화면에도 독립 해석과 미확보 한계를 명시했다.

기존 prepareAuthoredReconstructions에 이 plan.items만 넘기면 된다. 전용 prepare/verify-visual-donuts-authored-v1.mjs, stage `.wrangler/visual-donuts-authored-v1-stage`, 최종 version c1ccb4b79436387630d7. 공유 카탈로그/release와 기존 동결 소스는 변경하지 않았다.

초기 실제 모바일 캡처에서 큰 바깥 링이 Canvas 가장자리에 가까운 것을 발견했다. 단순 Canvas rect만 확인하면3D 내용 잘림을 놓칠 수 있어 camera distance를3.7→4.4로 수선했다. 가장 큰 토러스 반경1.02+두께0.11의 bounding sphere를 포함할 수 있는 시야 여유를 확보한 것이다. 렌더러의 실제 RGBA buffer에서 색을 띤 링 전경의 min/max 경계를 계산해 before/drag/정지/색상/재개 모든 상태에서 물리 Canvas 사방3px보다 넓은 여유가 있는지 검사했다. DOM에 overflow:hidden을 추가해서 통과시키지 않았다. 최종 소스 SHA로 네 번 전부 새로 검사했다.

BEHAVIOR4/4는1280×800/390×844 각 독립 재시작2회다. sandbox allow-scripts, exact stage origin GET/HEAD 외 요청0·console/page errors0, 실제 WebGL compile/link/error0/context lost:false를 확인했다. 실제 phase/viewAngle/palette uniform과 공개 inspector state가 일치한다. native drag로 실제 카메라와 PNG가 바뀌고 pointer capture가 정상 종료된다. 정지 후600ms 실제 Canvas PNG/phase/frameCount가 모두 그대로 유지되며 팔레트 변경은 위상을 보존하고 실제 shader색/PNG만 바꾼다. 재개 후 phase와 실제 렌더가 다시 진행된다. Canvas/버튼과 실제 링 전경 경계도 모두 맞다. 픽셀을 읽기 위해 preserveDrawingBuffer를 명시했으며 빈 이미지를 성공으로 세지 않았다.

FINAL_AUDIT은 source3개·포장5개·8PNG SHA를 sourceSignature/version/artifactSha256와 대조했다. 모바일 최종 모습도 실제로 검토했다. 새 저작1개로만 별도 집계하며 parent 공통 strict gate를 통과하기 전 운영 공개 완료로 표시하지 않는다.
