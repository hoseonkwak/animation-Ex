# Legacy membership visuals V4

2개 원본 SVG/동작을 보존하되 제한된 옛 파일 전체와 옛 코어를 제외하고 별도 공식 GSAP 3.15.0을 사용한다. 원본 동일성 미검증 재구성이다.

- frozen PLAN 2행을 prepareLocalExistingVisualsV3({root,stage,plans})에 전달. base는 .wrangler/internal-preview-catalog.
- Cute slider: 14개 원래 SVG표정/스냅/말풍선. current Draggable+Inertia+DrawSVG. private cache5곳을 public getter, throwProps를 inertia로 포팅. 실제 native dot click→6/label WONDERING/icon scale2, pointer drag→다른60px snap/해당 label·icon·말풍선 표시 검증.
- Merry Christmas: 원본3cubic path/300mask/512별눈꽃. 공개 MotionPath API로 원래 d와-8px offset 유지, indexed cycle/getProperty만 포팅. 정식 DrawSVG/Physics2D/EasePack. 실제 mask/letter/particle 변화와 PNG 검증.
- PC1280×800/mobile390×844 각각 재시작2회 총8/8. 오류·외부요청0, 원래 제한 SHA/header0. 파일/PNG 최종해시 감사 통과.
- apps/lab/.wrangler/legacy-membership-visuals-v4-stage 및 -evidence. 로컬 준비 검증이며 부모 공용 gate 추가 필요.
