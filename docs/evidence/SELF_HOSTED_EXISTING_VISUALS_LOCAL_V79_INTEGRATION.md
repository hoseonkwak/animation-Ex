# 시각 예제 LOCAL V79 통합

동결 PLAN1행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`로 포장한다. slug `bulk-01m7a561wgjhkfey9g02k5tv10`, version `c07778659c20b1f19eb0`.

확보된 200개 GSAP warp별·20초 회전 균열 마스크·4초 turbulence·청/적색 블레이드 밝기·screen/lighten 합성을 유지한다. 기존 GSAP 전체 제외 후 공식3.15 core와 전문 라이선스를 사용한다. 원래 영화 사진·캐릭터·로고·GIF 등14개 에셋은 전체 제외했다. 자체 CC0 SVG14개로 두 개의 새 우주 인물/에너지 블레이드/균열/별/불꽃을 제작했으며 표기는 STARFALL이다. 원래 영화 인물/에셋/움직이는 GIF 동일성은 미검증이다. 미복구 GIF 텍스처 자체 움직임은 정적 자체 마스크로 대체한 차이를 notice에 명시했다. 좁은 화면 전체 포스터 contain과 resize 높이 갱신만 수선했다.

PC1280×800/mobile390×844 각 독립 재시작2회 총4/4. 실제24시점 별 transform·202개 tween·200별 일정수·20초 회전·4초 turbulence·red opacity 변화·전체 포스터/입자 경계·native resize를 검사했다. 회전이 존재한다는 코드 검사 외, 각 실행7개의 실제 PNG에서 헬멧 영역 픽셀을 측정해 실제 적색 균열의 시간변화도 확인했다. 기본8PNG와 추가24ROI PNG SHA를 FINAL_AUDIT에 기록했다. 자체14SVG+SOURCE15파일 SHA도 추가했다.

최종19실행파일·4회 artifact/source/capture SHA 감사, 재포장4artifact 동일, prep/verify ESLint 통과. 실제 PC/mobile PNG에서 자체 두 인물·블레이드·전체 STARFALL 문구가 보인다. JS/리소스/외부요청/경고0. 원본 화면 동일성 미검증 재구성이며 공용·운영 발행과 별도이다.
