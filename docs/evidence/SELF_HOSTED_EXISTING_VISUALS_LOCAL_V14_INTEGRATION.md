# 로컬 OFL 가변폰트 2개 통합

LOCAL_V14_PLAN 두 항목은 동결했다. 이 묶음은 기존 v3 packager만으로 완성되지 않는다. 별도 frozen `repair-visual-variable-font-v14.mjs`의 `prepareExistingVisualVariableFontV14({root,stage,plans:plan.items})`를 사용해야 한다. 이 함수가 기존 frozen prepareLocalExistingVisualsV3를 호출한 뒤 검증된 WOFF2/OFL 원문을 포장하고 정확히 하나의 **SELF_HOSTED_VARIABLE_FONT** 자리만 같은 version prefix로 바꾼다. stage는 `.wrangler/local-visuals-v14-stage`, 재현 loader/검사는 prepare/verify-visuals-local-v14.mjs다. 공용 stage/catalog/release는 변경하지 않았다.

새 helper의 LF normalized SHA256은 e4cda9d025a947f4ccb76e42e8d0de72ce32aae6fdfcf43f291337405049df40 이다. 계획의 variableFontRepair.transformerSha256 및 별도 transformer.file/SHA와 결합되어 있다. 기존 v3 helper SHA와 기존 동결 묶음은 그대로다. 모든 font binding 검사는 기존 packager 호출 전에 수행한다. 정확히 승인된 font/OFL 두 파일 경로만 허용하며 실제 SHA·wOF2 magic·SIL OFL 원문까지 확인한다. 임의 path나 다른 font를 허용하는 일반적인 binary loader가 아니다.

새 font snapshot `content/reconstruction-dependencies/anybody-variable-5.3.1-visuals-v14`는 공식 npm @fontsource-variable/anybody5.3.1의 Latin standard normal이다. font metadata는 Google Fonts의 Anybody v13, 제작자는 The Anybody Project Authors, upstream https://github.com/Etcetera-Type-Co/Anybody 이다. 원문 OFL1.1과 copyright를 보존하고 font binary는 수정하지 않았다. registry tgz SHA1/SRI와 tarballSHA256, WOFF2/OFL/metadata SHA·bytes를 SOURCE.json에 기록했다. font SHA는041c675622919a7a380210851ecb00be81458a886441dab13269e1339b492354, 실제 지원 axes는 wght100~~900/wdth50~~150이다. 런타임 외부 폰트 요청은 없다.

Hover For Font Weight Change는 원래 SplitText의 문자별 hover 지연 계산과 weight100→750→100을 보존한다. 원래 Gingham 파일의 허용 라이선스를 확인하지 못해 복사하지 않고 위 OFL Anybody로 대체했으며 notice에 밝힌다. CSS의 Gingham Variable family는 소스 내부 alias이고 binary 자체 이름/저작권은 바꾸지 않았다. 원래 wdth250은 새 font의 지원 max150으로 clamp되며 굵기 변화는 실제 가변축이다. CodePen 전용 SplitText0.7 trial 전체를 제거하고 정식 GSAP3.15.0 core/SplitText로 실행한다. jQuery3.1.1 주소는 검증된 local3.1.0으로 조정하고 사용하는 API의 실제 동작을 검사했다.

첫 PC hover 검사의 link는 줄을 넘나드는 inline union rect여서 중앙이 실제 글자 밖이었다. native 입력은 첫 실제 c2 glyph를 가리키도록 바꿨다. leave 뒤 문자가 바로 돌아오지 않는 경우도 원래 delay=abs(charX-pointerX)*0.0025+0.5초로2.7초까지 걸리는 실제 코드였다. 타임라인을 변경하지 않고 실제 모든 글자가100으로 돌아올 때까지 최대5초 관찰했다. 네 번 모두 local font loaded, 실제 wght 값·다른 PNG·active link 경계·복귀를 확인했다.

GSAP 3 ETC Variable Font Wave는 원래10줄의 fontWeight/fontStretch 시간차, 3D 상자, camera perspective와 장식 배경 폭 파동을 보존한다. 옛 ETCAnybodyPB 파일을 가져온 것이 아니라 현재 정식 Anybody 파일이며 그 차이를 notice에 명시한다. 폭 범위는 실제 지원하는150%→50%로 조정했다. 초기 모바일의 투영된 상자가390px viewport를 넘으므로 상자만65% 비율로 줄였다. 배경 장식 글자가 실제 documentWidth983px를 만들던 문제는 글자 자체를20vw 이하로 비례 축소하여 해결했다. 새 clipping으로 숨기지 않았다. GSAP 로고 그림은 단순 출처 문자로 바꿨다. 네 번 모두 실제10줄의 weight/stretch·perspective·픽셀 변화와 active frame/문서 폭을 검사했다.

BEHAVIOR8/8은 PC1280×800/390×844 각 독립 재시작2회, sandbox allow-scripts, exact stage origin GET/HEAD 외 요청0·console/page errors0·invalid-property/missing-plugin 경고0이다. 실제 font loaded 및 PNG 변화까지 확인했다. FINAL_AUDIT에서 sourceSignature/version/artifactSha256와 실제 포장17파일·16PNG SHA를 재대조했다. 모바일 두 캡처도 검토했다. metadata top-level D-080/not-verified/sourceCanonicalUrl을 보존한다. 운영 공개/원본 글꼴 확보/원본 시각 비교 성공으로 세지 않는다.

`verify-visual-variable-font-v14-static.mjs`는 잘못된 transformer, font/license path traversal, 다른 font 파일, 부적절한 license code, font SHA와 license SHA 변조7개를 결정적으로 거부하고 stage가 쓰이지 않았는지 검사한다. STATIC7/7이다. helper의 node Buffer import와 이 사전 검증 계약을 확정한 뒤 최종 버전으로8회 native 검증을 새로 했다. 초기 실패 기록은 `.wrangler/local-visuals-v14-evidence/initial-native-failures.json`에 남는다.

최종 버전: hover df62cca187c0156ad037, wave c4bc544d77366906d57c. 새 frozen helper/동결 item/WOFF2를 수정하면 새 버전과 네 번의 새 proof가 필요하다. 공통 publisher에서는 이 두 항목을 일반 v3 묶음과 분리해 본 함수를 호출한 뒤 result를 합쳐야 한다.
