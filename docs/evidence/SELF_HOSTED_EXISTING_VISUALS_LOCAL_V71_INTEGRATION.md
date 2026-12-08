# 시각 예제 LOCAL V71 통합

동결 PLAN1행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`로 포장한다. `bulk-01m7a56qaz8t3bhgqj5apxpt9s` version은 `9c06dda09af0bddf76e0`다.

원래 Fire/Ember 클래스의 네 색 불꽃·원형 blob·cutout·매50ms 불꽃/매300ms 불씨·수명/기존 경로 좌표·click40~60개 stoke/처음3불꽃 늘림 및 resize를 보존했다. Pixi4/필터/구GSAP·플러그인은 통째로 제외하고 독립 제작 MIT 제한 Canvas displaytree/원형texture/불꽃별 cutout·blurredscreen 합성과 공식GSAP3.15/MotionPath·전문 라이선스를 연결했다. Pixi renderer/filter/API 복구라고 주장하지 않는다. Canvas blur/screen·destination-out와 MotionPath curviness1는 원래 bloom/Bezier의 독립 근사이므로 정확한 광학효과/곡률 동일성은 미검증이다. 원래 false인 pixelate/background 기능을 지원했다고 집계하지 않으며 미사용 stock배경 분기는 전체 제외한다.

타임라인의 옛 stop은 pause(0)로 옮겼다. PIXI/pixi prop 이름·Bezier는 제한된 자체 backend와 current MotionPath로 명시적으로 변환하며 별도 독립 backend에 원래 라이브러리 코드를 복사하지 않았다. 원래 네 색/좌표/생성 간격/주요 수명과 stoke물리를 다른 주제로 바꾸지 않았다. 자체 backend의 전문 MIT와 SHA를 인라인·계획에 보존했다.

PC1280×800/390×844 각 독립 재시작2회4/4에서 실제20개 시간샘플의 네 색/위로 움직이는 불꽃·cutout/40개미만 안정된 live pool·렌더프레임을 확인했다. 각 실행 native click두번, 실제40~60개 불씨 증가·처음3불꽃 scaleY>1.1·bounce1복귀·수명 이후 불씨 제거를 측정했다. native resize의 center와75%높이·한 canvas 경계를 확인했고 모바일 실제 PNG의 네색 불꽃과 상승 불씨가 보임을 점검했다. 원래 무작위 불씨가 viewport 밖으로 나가는 장식만 source/artifact-bound 검토로 구분한다.

최종6파일/8PNG SHA 감사·재포장4artifact동일·JS/리소스/외부/warning0. prep/verifier lint를 통과했고 standalone backend는 HTML의 원래 source가 NativeFire 전역을 실제 소비하므로 별도 브라우저 globals를 지정한 syntax/lint 검사에서 해당 전역의 unused 경고만 분리한다. 원본 화면 동일성 미검증 재구성이며 공용·운영 발행과 구분한다.
