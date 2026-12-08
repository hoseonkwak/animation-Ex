# SVG·GSAP 소스 동작 4개 로컬화

LOCAL_V7_PLAN 4개를 동결했다. 같은 frozen `prepareLocalExistingVisualsV3`에 items를 넘기며 stage는 `.wrangler/local-visuals-v7-stage`다. 재현은 `prepare-visuals-local-v7.mjs`와 `verify-visuals-local-v7.mjs`다. 기존 frozen 코드와 공유 카탈로그/release는 변경하지 않았다.

LOCAL_V7_BEHAVIOR는 PC1280×800 / mobile viewport390×844 각각 독립 재시작2회, 16/16이다. sourceSignature/version/artifactSha256, 실제 다른 PNG SHA, 원본 의미의 SVG geometry/transform을 기록했다. metadata 정적 확인 뒤 포장 파일 실제 SHA를 확인했고, FINAL_AUDIT에서 모든 포장 파일과 캡처 SHA를 다시 읽어 대조했다. exact stage origin GET/HEAD 외 요청0·errors0이며 운영 공개 또는 원본 시각 동일성 성공 수와 구분한다.

GSAP는 기존 frozen 패키저의 정식3.15.0 Standard no charge 배포본을 사용한다. 기존 trial 파일을 고치거나 도메인 검사를 없애지 않고 그 파일 전체를 제외했다. 케찹에 실제 필요한 jQuery3.4.1은 npm 공식 배포본을 SHA1·SHA512 SRI로 검증하고 원문 MIT 라이선스를 보존해 `content/reconstruction-dependencies/jquery-3.4.1-visuals`에 내부 저장했다. SOURCE.json은 tgzSHA와 실제 JS/라이선스 SHA를 포함한다. 이 패키지는 다른 담당의 파일과 겹치지 않는 새 디렉터리다.

- 케찹: 실제 보이는 병 path의 bounding box를 이용한 신뢰된 클릭으로 원본 몸통 path가 변형되고 다리가 사라진다. 원래 타이머가 다리·원본 path 길이·포인터 접근을 복구한다. 본체 SVG가 원래 scale(.5)이므로 고정 content 좌표로 클릭하면 병을 놓치는 probe도 수선했다. 원래 별도1920×3000 SVG 전환막은 중간에 viewport 밖으로 퍼진다. 이를 정상 문서 폭이라고 숨기지 않고 intentionalTransitionReview에 실제 중간 폭·전환막 경계·source/artifact와 안정된 시작/복귀 폭을 기록했다. 4500ms 기다린 뒤 캡처/측정 오버헤드를 포함해 복귀를 확인했으며 정확한 wall-clock SLA를 주장하지 않는다.
- 케찹의 실제 결함도 고쳤다. 투명해진 소스 SVG가 scale1로 남아 모바일 문서 폭422px을 유지하던 현상이다. 원본 fade-out의 onComplete에서 초기 inactive scale0으로 되돌려, 보이는 효과를 유지하면서 시작/복귀 폭390px을 확인했다. 부모의 전환막 의도 경계 검토 전에는 공개 통과로 세지 않는다.
- 촛불: 원래 SVG의 점프·불꽃 ellipse·그림자/눈과 DrawSVG/Physics2D 실행을 유지한다. 4path와 여러 ellipse/circle로 구성된 원본을 임의의 5path 최솟값으로 부정하지 않고 실제 불꽃 도형 변화와 픽셀을 확인했다.
- 늘어나는 SVG 글자: 실제 원본 long/short polygon 경로 사이 MorphSVG 변형 및 CustomEase/CustomWiggle 행렬 변화를 확인했다. 관계없는 폰트나 템플릿으로 대체하지 않았다.
- 파도 글자: 원래 두 SVG path 텍스트층 각각의 독립 transform과 색상 픽셀이 CustomWiggle로 바뀐다.

REPAIR_HISTORY에는 실제 실패/원인을 보존했다. source iframe의 sandbox allow-scripts와 CSP는 유지했으며 허용 출처를 넓히지 않았다. 원 제작자·라이선스 고지 및 재구성/not-verified 표시를 보존한다.
