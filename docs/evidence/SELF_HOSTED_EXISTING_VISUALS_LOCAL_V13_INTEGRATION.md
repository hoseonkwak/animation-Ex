# 책 표지 히어로와 분할 스크롤 갤러리 2개

LOCAL_V13_PLAN을 동결했다. 같은 frozen prepareLocalExistingVisualsV3 계약이며 전용 prepare/verify-visuals-local-v13.mjs와 `.wrangler/local-visuals-v13-stage`를 사용한다. 공용 카탈로그/release/동결 helper는 변경하지 않았다.

책은 원래 CSS3D book-cover 회전과 preface302px 상승/복귀를 유지한다. 원본 도서의 표지나 로고는 복사하지 않았다. `authored-book-demo-v13`의 자체 CC0 표지/페이지 단면 SVG 두 개와 Motion Notes 샘플 제목·저자·문단으로 바꿨다. 원래 도서 본문을 복구했다고 주장하지 않는다. 공식 외부 icon kit는 기존 source-icon-fallback의 문자 아이콘으로 대체했고 시스템 글꼴을 사용한다. SOURCE.json은 실제 SVG SHA/직접 저작 근거를 보존한다. 최초 exact replacement는 'by Anne Frank'가 본문에도 있어2건임을 실패로 발견했다. author div와 실제 전체 body div를 각각 하나씩 정확히 선택해 sample 문구를 넣었으며 다른 source를 일괄 변경하지 않았다.

책의 trusted hover로 실제 matrix3d가 바뀌고 preface가250px 이상 상승한다. 실제 active content와 notification/actions가 viewport 안에 들어오며 두 이미지 complete/naturalWidth를 검사했다. pointer leave 후 원래 preface y로 돌아온다. 모바일 캡처를 검토했다. 원래 책 표지의 의도된 650px 회전판은325px mobile-layout 안에서 접히는 구조이며 이를 가리기 위한 새 clipping을 추가하지 않았다.

분할 갤러리는 원래8개 slide의 fixed/locked/scrolling 상태와 실제 스크롤 이벤트를 유지한다. 원래 사람 사진은 CC0 샘플 인물 SVG로 대체했으며 특정 사람 사진을 복사하지 않았다. 모바일 half-width 영역에서 긴 글자가 잘리지 않게14~32px clamp와 anywhere 줄바꿈만 추가했다. 두 native wheel 입력으로 실제 iframe scrollY가 각각 반 화면 이상 증가하고 원래 scrolling slide id가 두 번 바뀌며 실제 해당 slide가 absolute가 되는 것을 확인했다. 이미지4개 complete/naturalWidth, 보이는 문단 경계와 실제 PNG 변화도 검사했다. 실제 iOS 장치 지원은 확인하지 않았다고 notice에 명시했다.

BEHAVIOR8/8은1280×800/390×844 각 독립 재시작2회다. sandbox allow-scripts를 유지하고 exact stage origin GET/HEAD 외 요청0·console/page errors0이다. sourceSignature/version/artifactSha256와 두 PNG SHA를 결합했다. FINAL_AUDIT에서 실제 포장14파일·16PNG를 재대조했고 top-level D-080/not-verified/sourceCanonicalUrl을 검사했다. 원본 시각 비교/운영 공개 완료로 세지 않는다.

버전: book800787a42678a40ddd5b, split31d6d236083f25aeb85f. 기존 원본 캐시와 라이선스/제작자 고지는 유지한다.
