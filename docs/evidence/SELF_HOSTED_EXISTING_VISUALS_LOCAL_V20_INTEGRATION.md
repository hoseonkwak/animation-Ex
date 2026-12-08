# 시각 예제 LOCAL V20 통합

동결 PLAN 6행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`에 전달한다. stage/evidence는 `.wrangler/local-visuals-v20-stage`, `-evidence`다.

각각 원래 서로 다른 CSS와 pseudo요소를 보존한다. 공통 신규 hover 템플릿으로 바꾸지 않았다.

| 원래 클래스 | 실제 검증 동작 |
| --- | --- |
| snip1368 | 위 제목과 아래 아이콘 caption의 ±200% 슬라이드→0 |
| snip1425 | 3D 회전 흰 판→opacity0.9, caption0→1 |
| snip1446 | 시간차 4개 세로 strip top100%→0/opacity0.8, 제목/설명 표시 |
| snip1504 | 이미지1→0.1, 위/아래 제목 슬라이드와 표시 |
| snip1563 | 서로 다른 skew 빨간4겹 이동, 제목/설명0→0.9 |
| snip1477 | 제목 테두리 선 translate→0, 이미지0.9→0.35, 설명 표시 |

외부 사진은 직접 생성한 CC0 샘플 인물 SVG, 폰트/아이콘은 시스템/Unicode 샘플로 교체했다. 불러올 수 없는 공통 결과 CSS 대신 로컬3카드 레이아웃을 제공한다. source의 jQuery mouseleave `.hover` 클래스 제거는 동등 native DOM 이벤트로 옮겼다. 샘플 설명은 짧은 샘플 텍스트로 바꿔 폰트 대체 후에도 active 본문을 자르지 않는다.

PC1280×800/mobile390×844 재시작2회씩24/24, 각 실행에서3카드 모두 native hover→leave72쌍과 실제 속성/복구/PNG 검증. 오류·외부요청0. 캡처48개와 패키지 파일 최종 SHA 감사. script ESLint 통과.

`intentionalClipReview`는 sourceSignature/version/artifactSha/indexHtmlSha에 바인딩했다. 원래 figure의 overflow:hidden 내부에서 inactive caption/장식만 들어오고 나가는 구조다. native active3상태의 caption/클릭 대상 실측 경계와 restored 상태를 보존했다. 새로운 page-level clipping은 없다. 원본 시각 동일성 미검증 재구성이며 로컬 검증 수와 부모 공용 gate/운영 성공 수를 구분한다.
