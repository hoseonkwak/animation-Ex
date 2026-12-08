# Splitting Laser Write 원본보존 실행

LOCAL_V17_PLAN1개를 동결했다. same frozen prepareLocalExistingVisualsV3 계약이며 prepare/verify-visuals-local-v17.mjs와 `.wrangler/local-visuals-v17-stage`만 사용한다. versioncdfe1486f41464428963, origins0개. 공유 카탈로그/release나 기존 동결 소스는 변경하지 않았다.

원래 RETRO/LASER/WRITE3단어, 일반 write/aria-hidden laser 두 layer, clip-path keyframes, 단어별 지연과 hover pause를 보존한다. 원래 버전 없는 Splitting JS 및0.11.3 CSS URL 대신 공식 Splitting1.0.5 JS/CSS를 고정했다.0.11.3 npm/원래 gitHead의 배포 트리에는 원문 license 파일이 없었기 때문에 이를 새로 만들어 원문이라고 주장하지 않았다. 원문 MIT 파일을 포함한1.0.5를 사용하고 실제 lines/word 분할 호환성을 검사했다. 버전 차이를 notice에 명시한다.

`content/reconstruction-dependencies/splitting-1.0.5-visuals-v17`은 공식 npm tgz SHA1/SRI와 tarballSHA256, 수정하지 않은 JS/CSS와 원문 LICENSE SHA·bytes를 SOURCE.json에 기록한다. CSS는 원본 authored CSS 앞에 그대로 넣고 원래 외부 stylesheet URL 둘을 제거한다. stylesheetSource path/SHA와 실제 prependCss가 원문 bytes로 끝나는지를 FINAL_AUDIT에서 별도로 검사했다. JS는 같은 version prefix 아래에서 실행한다.

원래 별도 observed script는 앱 애니메이션을 실행하지 않고 외부 Splitting badge CSS를 요청한 뒤 Google Analytics를 실행했다. 이 자산 전체와 script tag를 제외했다. tracking 코드를 부분 편집하거나 외부 호출을 허용하지 않았다. 원래 제작자 출처와 라이브러리 원문 고지는 보존한다.

BEHAVIOR4/4는 PC1280×800/390×844 각 독립 재시작2회다. 실제 word node가 각 layer3개이며 텍스트가 RETRO/LASER/WRITE인지 검사한다. 실제 write/laser clip-path 값과 실제 PNG가 바뀌고 native hover가 원래6개 CSSAnimation을 모두 paused로 만든다.600ms 동안 각 animation currentTime와 실제 PNG 해시가 완전히 같고 native leave 후 모두 running으로 돌아가 시간도 증가한다. 단순 animation 속성 존재로 통과시키지 않았다.

중간 프레임은 원래 레이저가 쓰는 과정이라 일부 글자만 보일 수 있다. 따라서 실제 시간으로 세 단어의 clip-path가 모두 끝까지 열릴 때까지 추가 관찰하고 completed PNG도 남겼다. 원본 시간을 seek하거나 animation-delay를 바꾸지 않았다. 이 완성 단계의 모바일 모습도 직접 확인했다. 모든 단어/전체 title/document 폭은 두 viewport에 맞는다.

sandbox allow-scripts, exact stage origin GET/HEAD 외 요청0·console/page errors0을 유지한다. FINAL_AUDIT에서 sourceSignature/version/artifactSha256와 실제 포장5파일·20PNG(전/후/정지2장/완성 각4회) SHA 및 원문 CSS input을 대조했다. D-080/not-verified/sourceCanonicalUrl을 유지한다. 원본 시각 비교·운영 공개 성공으로 세지 않으며 parent 공통 gate가 필요하다.
