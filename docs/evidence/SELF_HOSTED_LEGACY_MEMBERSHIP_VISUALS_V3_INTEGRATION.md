# Legacy membership visuals V3

2개 항목의 제한된 옛 파일 전체를 제외하고 별도 공식 GSAP 3.15.0을 사용했다. 원본 동일성은 미검증이며 재구성으로 표시한다.

- frozen PLAN 2행을 그대로 prepareLocalExistingVisualsV3({root,stage,plans})에 전달. 공용 baseStage는 .wrangler/internal-preview-catalog.
- Flower: 원본 SVG/4표정/4댄스, native4버튼·실제 head/stem 변화·모든 controls 경계 검증. 첫 happy와 마지막 happy가 주기상 같은 프레임으로 돌아오므로 after PNG는 cool 선택의 실제 프레임이며 mood별 PNG/해시4종도 별도 보존.
- WORK/HARD: 동일 SVG cubic path와8글자 preserved; current MotionPath에 원래 d문자열 전달. 실제 글자 위치와 native SVG curve501샘플 거리3px 미만.
- PC1280×800/mobile390×844 각각 재시작2회, 총8/8 기능검증. 외부요청/오류0, 실제 파일/캡처 SHA 최종대조 통과.
- stage/evidence: apps/lab/.wrangler/legacy-membership-visuals-v3-stage 및 -evidence.
- 공개 성공 수가 아닌 로컬 준비/검증 수이며 부모 공용 gate가 추가로 필요하다.
