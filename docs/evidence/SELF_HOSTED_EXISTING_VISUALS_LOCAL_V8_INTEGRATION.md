# 원본 동물 시퀀스와 3D 라디오 2개

LOCAL_V8_PLAN 2개를 동결했다. 같은 frozen `prepareLocalExistingVisualsV3`에 items를 넘기며 stage는 `.wrangler/local-visuals-v8-stage`다. 기존 frozen 코드 및 공유 카탈로그/release는 변경하지 않았다. 별도 재현 helper는 `prepare-visuals-local-v8.mjs`와 `verify-visuals-local-v8.mjs`다.

LOCAL_V8_BEHAVIOR는 PC1280×800 / mobile viewport390×844 각 독립 재시작2회, 8/8이다. 원본 metadata→포장 실제 파일 SHA→실제 의미의 동작과 입력→다른 PNG 픽셀 순서로 확인했다. sourceSignature/version/artifactSha256와 두 PNG SHA를 기록했고 FINAL_AUDIT에서 실제 파일과 캡처를 재대조했다. exact stage origin GET/HEAD 외 요청0·errors0이며 운영 공개나 원본 시각 동일성 성공으로 집계하지 않는다.

Animals sequence는 원본 toucan/whale/fox 도형·배경 사분면·시간 순서를 유지한다. Vue2 원본 template은 기존 frozen static compiler로 빌드해 runtime-only2.6.11에서 동작한다. unsafe-eval을 추가하지 않았다. 실제 whale→fox 변형 뒤 원래 끝 상태, Vue 메뉴가 제작자 링크5개를 보여주는 상태, 신뢰된 반복 클릭으로 whale 재시작을 확인했다. FontAwesome 반복 글리프는 자체 Unicode 화살표다.

초기 generic 검사에서 문서 폭은 맞지만 실제 고래 꼬리는 잘리는 문제를 이미지 검토로 발견했다. 700px 이하에서 rem 기준을 viewport1.8vw로 조정하고, 실제 안정된 whale/fox/toucan의 활성 도형 경계를 네 번 다시 검사했다. 배경 사분면은 원래 화면 밖까지 회전하는 구도이며 이를 동물 본체 경계와 혼동하지 않는다. 모바일 메뉴 글자는 별도로14px을 유지한다. 일반화된 overflow:hidden만으로 통과시키지 않았다.

라디오는 원래 CSS3D 라디오와 speaker/key/indicator의 재생·정지 상태를 유지했다. 없는 export-local main.css/main.js는 인라인 원본 코드와 중복된 참조이므로 제거했다. 사용 허락을 확인할 수 없는 외부 음악은 가져오지 않았다. `content/reconstruction-dependencies/authored-radio-sound-v1/sample-audio.js`는 별도로 직접 작성한 MIT 샘플음 코드이며 외부 자료·음원을 복사하지 않는다. 원문 MIT 고지와 SOURCE.json SHA를 보존한다.

라디오의 소리는 자동으로 시작하지 않는다. 원래처럼 클릭했을 때만 낮은 gain의 순수 사인파 샘플을 재생하고, 화면에도 샘플 소리임을 표시했다. 신뢰된 클릭 뒤 실제 AudioContext running과 analyser waveform RMS>0.002, 원본 speaker 애니메이션 class를 확인했다. 재클릭 후 suspended/paused와 시각 상태 복귀, 다시 재생 직후 frame을 제거했을 때 오류0을 확인했다. 원본 음악 확보·동일 재생으로 표시하지 않는다. pagehide에서 자체 graph를 닫으며 미완료 resume의 취소도 처리한다.

소리 지원 module의 단일 export 키워드만 제거해 원본 classic inline script 앞에 넣는다. 해당 원문 파일의 SHA와 변환 명세는 계획의 authoredSupport에 있고 실제 포장 artifact와 결합되어 있다. 원래 sourceSignature, 제작자·허용 라이선스, D-080/not-verified 및 sourceCanonicalUrl을 유지한다. REPAIR_HISTORY에 모바일 경계와 음원 처리 차이를 기록했다.
