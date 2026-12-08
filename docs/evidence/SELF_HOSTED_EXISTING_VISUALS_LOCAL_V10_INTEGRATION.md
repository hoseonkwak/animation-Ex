# SVG 글자·박쥐 변신·닉시 튜브 3개

LOCAL_V10_PLAN을 동결했다. 같은 frozen `prepareLocalExistingVisualsV3({root,stage,plans:plan.items})` 계약이며 별도 stage `.wrangler/local-visuals-v10-stage`를 사용한다. prepare helper는 동결 JSON만 읽는다. 공유 pipeline/catalog/release는 변경하지 않았다.

BEHAVIOR12/12는 PC1280×800, mobile viewport390×844 각각 독립 재시작2회, sandbox allow-scripts 그대로다. exact origin GET/HEAD 외 요청0·console/page error0·실제 missing/invalid-property 경고0이다. FINAL_AUDIT은 포장21파일·24PNG SHA를 sourceSignature/version/artifactSha256에 대조했다. 모바일 세 가지 캡처를 실제로 검토했다. 운영 공개/원본 시각 비교 성공을 주장하지 않는다.

SVG는 원본 s/v/g 도형과 MotionPath/DrawSVG 순서를 보존한다. 실제 main timeline·이동 matrix·stroke dash 변화·다른 PNG를 확인했다. 원래 v 도형이 main0.76초쯤부터 시작하므로 고정1500ms 대기만으로는 일부 run에서 main0.73초의 아직0인 v를 캡처했다. 이제 실제 main이1.4초를 넘은 동작 상태와2.7초 뒤 마무리를 기다린다. 타임라인을 seek하거나 원본 속도를 바꾸지 않는다.

Vampire Bat는 공식 Snap.svg0.5.1 Apache-2.0 배포본이며 원문 LICENSE와 NOTICE를 함께 보존했다. 원래 박쥐의 날개·연기·흡혈귀 신체·실제 클릭 변신 및 재클릭 복귀를 유지한다. GSAP는 공식3.15.0 core다. 구버전 GSAP의 혼합 top-level transformOrigin과 css 객체를 현재 API에서 같은 css 객체에 넣는 1개 실제 source 수선을 했다. 랜덤 원점 값·연기 clone·x/opacity/fill은 그대로다. 잘못된 property 경고를 숨기지 않고 원인을 고쳤다. 실제 4회 모두 BAT→VAMPIRE→BAT 상태, 실제 SVG opacity/경계/픽셀을 검사했다.

Nixie는 원본 여섯 개 튜브마다 0~9 열 개의 숫자와 활성 한 개를 보존한다. 원본4.5초 cycle의 실제 랜덤 숫자와 안정 명도1 상태를 검사한다. 초기 random/dim 단계에서 미약한 픽셀을 찍는 시간 alias를 발견해 source clock의 실제 안정 상태→다음 실제 random change→다음 안정 상태를 기다리도록 했다. 시계를 조작하지 않았다. 모바일은 같은150px 튜브를2열×3행, 중간 폭은3열, 넓으면6열로 배치한다. 숨겨서 통과하지 않으며 활성 튜브 여섯 개가 실제 viewport에 모두 들어오는지 검사했다. jQuery는 원본과 같은3.1.0 정식 MIT 배포본이다.

새 vendor 두 개는 content/reconstruction-dependencies/snapsvg-0.5.1-visuals-v10 과 jquery-3.1.0-visuals-v10이다. official registry metadata의 tgz SHA1/SRI를 확인하고 tarball SHA256, 실제 JS/원문 LICENSE/NOTICE SHA를 SOURCE.json에 기록했다. 런타임에는 네트워크를 사용하지 않는다. 시스템 글꼴 대체와 정식 GSAP 조정은 notice에 명시한다.

버전: SVG fbfa7d57fd9a4bab9c48, Vampire479a31340d7ecd273b4b, Nixie1b6bb69b0ec2d3a84ace. 원본 캐시/sourceSignature/제작자 고지를 보존했으며 D-080/not-verified/sourceCanonicalUrl top-level metadata를 실제 포장에서 검사했다.
