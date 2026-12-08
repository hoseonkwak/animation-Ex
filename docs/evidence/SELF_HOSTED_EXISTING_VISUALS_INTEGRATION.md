# 기존 시각 예제 26개 동결 통합 계약

- 계획: SELF_HOSTED_EXISTING_VISUALS_FROZEN_26.json의 items 배열을 순서와 속성 그대로 사용한다.
- 변환기: apps/lab/scripts/repair-existing-visuals-frozen-v1.mjs. SHA256은 동결 계획 transformer 필드에 기록했다. 이후 작업 변환기는 별도 repair-existing-visuals.mjs이다.
- API: prepareExistingVisualRepairs({ root: appRoot, stage: targetStage, plans: frozen.items, baseStage: immutableOriginalStage, baseCatalog: originalCatalogOptional }).
- 원본 baseStage는 기존 .wrangler/internal-preview-catalog이고, 원본 catalog/파일/획득 소스의 해시를 모두 확인한다. baseCatalog 옵션을 생략하면 baseStage/catalog.json을 읽는다.
- 원본 준비와 동일한 함수 내에서 실행한다면, 원본 파일을 stage에 먼저 생성한 뒤 baseStage: stage, baseCatalog: 생성 직후 원본 catalog를 명시한다. 반환된 map을 원본 catalog에 Object.assign한 뒤 최종 catalog.json을 쓴다. authored reconstruction 처리와 slug가 겹치면 오류로 중지한다.
- 변환 순서: 원본 해시 확인 → 버전 경로 rebasing → 지정 아이콘 키트 대체 → 정식 GSAP script 교체 → 지정 샘플 SVG 경로 교체 → 불필요 script 제거 → 라이선스/RECONSTRUCTION.json 기록.
- 특수 파일은 변환기가 자동 복사한다: __gsap_vendor__의 정식 3.15.0 script·LICENSE-NOTICE.txt, __sample_visual_images__의 자체 CC0 SVG. GSAP 경로는 이미 설치된 node_modules/gsap의 정확한 SHA로 검증하며 trial 파일은 거부한다.
- 새로운 version은 SHA256(JSON.stringify({policy:'existing-visual-repair-v1',plan})).slice(0,20)이다. 계획 필드/속성 순서를 바꾸지 않는다.
- 원본 시각 동일성은 not-verified이며 원본 복구 성공으로 계산하지 않는다. 원본 MIT·제작자 정보와 GSAP 자체 라이선스가 각각 남는다.
- 공개 조건: SELF_HOSTED_PARALLEL_EXISTING_VISUALS_BEHAVIOR.json의 정확한 version/sourceSignature/artifactSha256에 PC1280×800/mobile390×844 각각 restart1/2의 passed=true가 모두 있어야 한다. source/runtime 오류나 restrictedTrialAssets가 있으면 보류한다.
- __codepen_assets__ 중 대체된 옛 파일은 제외하며, 새 의존성 때문에 sandbox/CSP/allow-same-origin/unsafe-eval를 넓히지 않는다.
