# 시각 예제 LOCAL V84 통합 · V79 시작 수선

V79는 동결 보존하고 이 새 PLAN1행을 plain prepareLocalExistingVisualsV3로 포장한다. `bulk-01m7a561wgjhkfey9g02k5tv10`, version `994404123bba9006dd5d`.

Root batch94에서 V79의 동기200별 GSAP/layout 생성이 LOOP_TIME_LIMIT_EXCEEDED로 실패했다. 원래 makeStar/200개/각별의 폭·높이·회전·scale·duration5–20·무한tween·random progress와 마스크/필터는 유지하고 실제 RAF 작업으로 생성만 나눈다. 한 chunk당 최대8개,6ms 작업예산(단일 항목 작업시간만큼 초과할 수 있음)으로 yield한다. 원래 CP250ms 시간·반복 guard를 끄지 않았으며 각 항목 전후 검사하고 각 실제 비동기 chunk를 마친 뒤 exitedLoop한다. 예외를 잡아 숨기거나 기준을 늘리지 않았다. 별 동시생성 타이밍이 원문과 같다고 주장하지 않는다.

PC1280×800/mobile390×844 각 독립2회4/4 새검사. 실제 startup28–49chunks, 각최대8별, 실제최대chunk14.3ms, 최종200별/202tween을 확인했다. 이후24실시간 표본의3D별·20초회전마스크·4초turbulence·밝기/실제7프레임 헬멧영역 균열픽셀·전체포스터/resize 검사를 동일하게 통과했다. guard는 유지한채 JS/리소스/외부요청/경고0. 기본8PNG+추가ROI24PNG와19실행파일 SHA·재포장4artifact 동일·prep/verify lint를 확인했다.

그 외 자체CC0 STARFALL/두 새 우주인물/블레이드/균열/별/불꽃14SVG와 공식GSAP3.15 core는 V79와 같다. 원래 영화 인물·로고·사진·GIF 전체 제외, 정적 자체마스크 대체, 원본 동일성 미검증 notice도 유지한다. 공용 부하 재검사·발행은 root 단계다.
