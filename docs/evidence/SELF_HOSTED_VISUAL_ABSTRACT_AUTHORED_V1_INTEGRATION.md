# 앱 코드가 없는 추상 Canvas 주제의 새 저작

SELF_HOSTED_VISUAL_ABSTRACT_AUTHORED_V1_PLAN의1개는 adapted-original이 아닌 `kind: authored`다. sourceCodeCopied:false, 원본 앱 코드 확보:false, 원본 시각 비교 성공:false를 유지한다. 사용자 승인 D-080과 parent의 자료 부족 사례별 독립 재해석 범위다.

`bulk-01m4xdsgqgnqnk19neffqxw0v2`는 원제 Abstract Canvas Visualization, 검은 배경, 중앙400×400 Canvas만 확인할 수 있었다. 저장된 source.json은 원래 ohFbx에서 DJYYZk로 이동한 기록이 있으나 앱 JavaScript는 확보되어 있지 않다. 원본의 형태·색상·움직임·입력 동작은 알 수 없다. 추가 원본403/429 요청은 하지 않았다. 공개 자체 API의 canonicalUrl ohFbx와 제작자 jackrugile은 참고 출처로 유지한다.

그 한계를 notice, basis와 예제 안에 명시하고 추상 Canvas라는 주제에 맞춘 리본 곡선64개를 새 코드로 직접 제작했다. 원본 앱의 재현이라고 표시하지 않는다. Canvas2D screen 합성의 곡선 위상·반경을 시간과 실제 포인터로 변화시키고, 자체 일시정지·색상 변경·재개를 제공한다. 다른 범용 템플릿이나 카운터로 교체하지 않았다. 새 HTML/CSS/JS와 자체 MIT 저작권만 사용하며 외부 의존성은 없다.

prepareAuthoredReconstructions에 이 동결 plan.items만 넘기면 된다. 전용 prepare/verify-visual-abstract-authored-v1.mjs, stage `.wrangler/visual-abstract-authored-v1-stage`, version cce36c139921534cff98. 공유 카탈로그나 기존 frozen 파일은 수정하지 않았다.

BEHAVIOR4/4는1280×800/390×844 각 독립 재시작2회다. source→실제 포장 file SHA→artifactSha256/version/sourceSignature→실제 PNG SHA를 결합했다. exact stage origin GET/HEAD 외 요청0, console/page errors0, sandbox allow-scripts 유지. native pointer를 이동하면 실제 곡선/중심 좌표와 PNG가 변한다. 버튼으로 정지한 뒤 실제 Canvas PNG와 phase/frameCount가650ms 그대로 유지되는지 확인했다. 정지 중 색상 변경은 실제 픽셀만 바꾸고 phase는 보존하며, 재개 후 실제 phase/frameCount가 다시 증가한다. 전체 Canvas와 버튼이 두 viewport에 모두 들어온다. 실제 모바일 캡처도 검토했다.

FINAL_AUDIT은 source3개·포장5개·before/after PNG8개를 재대조했다. 공개 성공으로 집계하기 전 parent의 공통 gate가 필요하다. 새 저작 수로만 별도 집계하며 기존 원본 확보/비교 통과 수에는 더하지 않는다.
