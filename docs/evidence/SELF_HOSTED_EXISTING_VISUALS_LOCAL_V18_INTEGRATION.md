# 시각 예제 LOCAL V18 통합

- `SELF_HOSTED_EXISTING_VISUALS_LOCAL_V18_PLAN.json`의 동결 2행을 `prepareLocalExistingVisualsV3({root,stage,plans})`에 그대로 전달한다. baseline은 `.wrangler/internal-preview-catalog`다.
- Sold Out: 원래 CSS 2초 회전/hover opacity 보존. 끊어진 외부 표지를 자체 제작 SOLD OUT SVG로 교체하고 상호를 Sample Shop으로 변경했다. 음수 top을12px로 옮겨 로프 전체가 보인다.
- Flip card: 원래 Flip 상태 전환/마우스 추적 커서/클릭 펼침·접힘 코드를 유지한다. 별도 정식 GSAP3.15.0/Flip과 자체 CC0 도형 포스터·Motion Notes 샘플 제목을 사용한다. 미확보 공통 Pen CSS는 제외하고 로컬 box-sizing/margin을 적용했다.
- 실제 PC1280×800/mobile390×844 재시작2회씩 8/8 기능 검증, 실행 오류/외부요청0. card native hover/click→200×150에서320px/300px이미지/내용표시→다시 접기 검증. Sign native mouse 이동으로 hover하며 실제 CSS행렬/PNG 변화를 검증했다(연속 회전하므로 Playwright의 stable-hover 대기는 사용하지 않는다).
- stage `.wrangler/local-visuals-v18-stage`, evidence `.wrangler/local-visuals-v18-evidence`. FINAL_AUDIT 패키지11파일/PNG16개 해시 대조. 별도 자체 그림 원본은 `content/reconstruction-dependencies/authored-commerce-assets-v18`이다.
- 원본 시각 동일성은 미검증이며 재구성 표시한다. 이 수는 로컬 준비/검증 수이며 부모 공용 gate 및 운영 배포 성공 수와 구분한다.
