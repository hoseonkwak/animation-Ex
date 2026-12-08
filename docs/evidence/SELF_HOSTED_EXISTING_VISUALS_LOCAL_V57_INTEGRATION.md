# 시각 예제 LOCAL V57 통합

동결 PLAN2행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`에 전달한다.

- CurveBall `bulk-01m7a5742h8gzzrp56fw8p11hy` / `3865163e4e29ca4daef6`: 원래7개 blue/orange 곡선 ring, cream dot, 4초 belt 이동과 yoyo·dot궤도 회전을 보존했다. 옛GSAP2/제한 CustomEase 전체를 제외하고 별도 공식3.15 core/CustomEase로 수선했다. 실제 full repeat에서7그룹 각>160도 회전/10상태 초과, belt>400px/dotContainer>800px 이동과 dot>700도 회전·iteration 증가를 측정했다.
- Love Box `bulk-01m7a575tcrx5wa9p90e3nckry` / `7d955f90b351c2db4cf1`: 원래 박스 SVG/두 lid polygon morph/heart 뒤집힘·출현/가짜 pointer click/10star sparkle/DrawSVG speedline 및 마지막 drag·반복을 보존했다. 옛GSAP1/제한 플러그인·보조 전체 JS를 제외하고 별도 공식3.15 core/MorphSVG/DrawSVG와 전문 라이선스를 사용한다. legacy cycle은 동일 index 함수형 autoAlpha와 random scale로 대응했다. 실제 full repeat에서 각 lid polygon points>10형태, heart>100px/pointer·boxgroup>70px, speedline dash와 별10개 opacity/scale 변화를 검사했다. 초기 검증기가 polygon의 d만 읽어 실패한 이력은 HISTORY-probe-svg-polygon-attribute.json에 보존하고 실제 points를 구분해 전8회를 다시 검사했다. 런타임은 이 probe 수정으로 바꾸지 않았다.

두 사례는 원래 입력 없는 timed-only 예제다. 1280×800/390×844 각각 독립 재시작2회8/8, 오류·외부 요청·warning0, 최종13파일/16실제PNG SHA 감사·lint 통과. 실제 모바일 PNG도 검토했다. 원래 연속 곡선/박스 줄이 viewport 밖에서 이어지는 장식 구조와 SVG viewport 전체 경계 및 핵심 전환을 source/artifact-bound clip review로 기록했다. 입력 컨트롤을 숨기거나 unrelated UI를 추가하지 않았다. 원본 화면 동일성 미검증 재구성이며 공용 gate·운영 공개 성과와 구분한다.
