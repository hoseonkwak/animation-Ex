# 14개 외부 요청 없는 기존 시각 예제 수선

최종 동결 계획은 SELF_HOSTED_EXISTING_VISUALS_LOCAL_V2_PLAN.json이다. 변환기 repair-existing-visuals-local-v2.mjs와 그 계획의14개 items 객체는 변경하지 않는다.

- prepareLocalExistingVisuals({root:appRoot,stage:targetStage,plans:plan.items,baseStage:immutableOriginalStage})를 호출한다. 기본 원본stage는 .wrangler/internal-preview-catalog이다. 선택적으로 baseCatalog를 전달할 수 있다. 반환 map으로 v1의 같은14개 slug만 교체한다.
- 기존 frozen-v1 변환기가 raw acquisition/source/base artifact 해시를 먼저 검증한다. v2는 정확한 공식 MIT/BSD 라이브러리를 내부파일로 복사하고, 외부 폰트/reset을 시스템 글꼴·기본 CSS로 바꾸며, 외부 사진을 직접 만든 CC0 SVG로 바꾼다.
- v2의 transformer SHA는 LF 정규화한 소스 해시이며 계획과 다르면 준비를 중지한다. referenceStatus는 not-verified, 원본 시각 비교는 not-applicable이다. 원본 코드/제작자/라이선스는 유지한다.
- 후보 origins는 빈 배열이다. 검증에서는 about/data 이외 모든 non-localhost 네트워크 요청을 차단하고 그 요청이 한 건이라도 발생하면 실패로 기록한다. sandbox는 allow-scripts만 사용하고 allow-same-origin·unsafe-eval을 추가하지 않는다.
- SELF_HOSTED_EXISTING_VISUALS_LOCAL_V2_BEHAVIOR.json에14개×PC1280x800/mobile390x844×독립 재시작2회=56/56 passed가 있다. 최종 stage120개 파일의 실제 SHA와 각 행 sourceSignature/version/artifactSha256을 재대조했다.
- Smash them walls는 실제 canvas click으로 clicks 0→1, geometry fragments 81~84개 생성, camera Z 이동을 각4회 확인했다. 정지된 초기 화면을 움직임 성공으로 간주하지 않는다.
- 화염 사례는 원본 WebGL shader를 유지하고 직접 그린 화염/변위·깊이맵/흐림 SVG를 쓴 스타일화된 재구성이다. TWGL의 crossOrigin anonymous 공식 옵션으로 opaque sandbox의 texture taint를 해결했다. 원본 사진을 복구했다고 표시하지 않는다.
- A Shuffle Story는 Lottie 외부 data.json 및 오디오 자산의 라이선스/자체 재제작이 남아 이14개에 포함하지 않았다.
- vendor 근거·고정버전·LICENSE·tarball SHA는 SELF_HOSTED_EXISTING_VISUALS_LOCAL_V2_DEPENDENCIES.json에 있다.
- Frozen26 v1 및 기존 authored48 파일은 변경하지 않았다. 원본 비교/획득 성공 집계도 변경하지 않는다.
