# 원본 입력을 보존한 오프라인 시각 예제 5개

`SELF_HOSTED_EXISTING_VISUALS_LOCAL_V5_PLAN.json`의 5개를 동결했다. 원본 코드·제작자·라이선스는 보존하고 필요한 jQuery는 원본과 동일 버전의 MIT 배포본으로 내부 저장했다. 기존 frozen `prepareLocalExistingVisualsV3({root,stage,plans})`에 새 items를 넘기면 된다. 독립 stage는 `.wrangler/local-visuals-v5-stage`, 재현 helper는 `prepare-visuals-local-v5.mjs`다. frozen v1/v2/v3/v4는 변경하지 않았다.

`...LOCAL_V5_BEHAVIOR.json`: PC1280×800와 mobile viewport390×844 각 독립 재시작 2회, 20/20 통과. exact stage origin GET/HEAD 외 요청 0·errors 0. 실제 입력→기능 상태→픽셀 변화→복귀 동작을 확인했다. 행마다 sourceSignature/version/artifactSha256, 두 PNG SHA, 전후 콘텐츠/컨트롤 경계가 있고, `...FINAL_AUDIT.json`에서 실제 모든 포장 파일 및 캡처 SHA를 다시 읽어 대조했다.

- Shopping bag: 신뢰된 + 클릭으로 실제 Canvas 가방이 열리고 count0→1, − 클릭으로 count와 가방이 원상 복귀한다.
- Bouncy list: 실제 Enter 입력으로 지정한 텍스트 항목을 삽입하고 hover 후 삭제 아이콘 클릭으로 원본 bounce 애니메이션을 거쳐 제거한다. 모바일 삭제 아이콘은 hover 없이 보이도록 했다. 목록과 무관한 원격 Twitter bootstrap은 제거하고 원 제작자 링크는 유지했다.
- Windmill: 스위치 클릭으로 구름의 원본 fast layer가 멈추고 slow blade layer가 움직이며, 재클릭으로 돌아온다. 원본 400px 원형 장면 전체를 440px 이하에서 비례 축소했다. 원본 마스크로 내용을 숨기는 방식이 아니다. 사용하지 않는 Bootstrap 링크는 제거하고 원본 커스텀 CSS를 보존했다.
- Flip cards: 실제 앞면 클릭으로 카드가 뒤집혀 뒷면이 나오고 뒷면 클릭으로 닫힌다. 끊어진 사진의 실제 원본 URL 3개를 확인해 직접 그린 CC0 샘플 고양이 SVG로 교체했다. 기존 수집 당시 기록된 리다이렉트 URL과 혼동하지 않았다. 깨진 원격 font-face는 시스템 폰트로 대체했다.
- Double Vision typography: 실제 hover로 다중 글자 그림자가 사라지고 색이 바뀌며, 포인터가 나가면 돌아온다. 구형 display:box 정렬은 flex로 옮겼고, 원격 폰트/사용하지 않는 아이콘 import는 정확한 원본 문자열을 확인해 제거했다.

`...REPAIR_HISTORY.json`은 실패 원인과 수선을 기록한다. 기존 frozen helper에서 처리하지 못한 인용부호 없는 CSS import는 새 계획의 정확한 source-bound textReplacements로 처리했다. 허용 도메인을 넓히거나 CSP를 낮추지 않았다. 이전 통과 행은 sourceSignature/version/artifact가 모두 같은 경우만 재사용했다.

별도 `...LOCAL_V5_HELD.json`의 Abstract Canvas Visualization은 원본 cache에 400×400 canvas 및 jQuery/reset만 있고 앱 JS가 없어 보류했다. 제목만 보고 관계없는 배경을 만들지 않았다. 위 5개 기능 검증 성공은 공용 발행·운영 대조나 원본 시각 동일성 성공과 구분한다.
