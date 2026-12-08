# Legacy membership 시각 예제 우선 수선1차

SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V1_PLAN3개를 동결했다. parent가 지정한 legacy-membership-visuals10개 중 Candle/BLOAT/Menu를 우선 수선했다. 기존 frozen prepareLocalExistingVisualsV3 계약이며 전용 prepare/verify-legacy-membership-visuals-v1.mjs, stage `.wrangler/legacy-membership-visuals-v1-stage`를 사용한다. 공유 quarantine/catalog/plan/release와 기존 frozen 소스는 수정하지 않았다.

배정 파일의 모든 restricted path/SHA가 원본 readonly baseline의 실제 파일과 일치하는지 먼저 확인했다. legacy 제한 파일뿐 아니라 이 세 사례의 기존 JS 자산 전체를 새 포장에서 제외하고 필요한 기능만 별도 공식 GSAP3.15.0 core/plugin으로 포장했다. membership/domain 체크나 copyright header만 부분 삭제해서 유지한 코드가 없다. 원본 캐시/기존 frozen 증거는 보존했다. 새 package는 origins0개다.

FINAL_AUDIT은 각 제한 SHA가 실제 출력 어느 파일에도 없고, JS/HTML에 membership/trial/deploy 제한 marker가 없는지 확인한다. 원래 경로/SHA·이전 버전과 whole-file exclusion은 계획/감사 데이터에 남겼다. 과거 original 또는 재구성 공개와 이 새 조정본을 구분하며 원본 시각 비교 성공으로 세지 않는다.

Candle은 이전 LOCAL_V7에서 실제 동작은 통과했지만 미사용 legacy GSDevTools 파일이 포장에 남아 있던 사례다. 이 파일과 다른 옛 JS 자산을 모두 제외하고 원래 불꽃/점프/눈/그림자와 공식 DrawSVG/Physics2D를 유지한다. 새로운 검사에서 source에 존재하지 않는 #smoke/#wind를 초기화하는 잔여 두 줄이 GSAP target-not-found 경고를 내는 것도 확인했다. HTML에 이 ID가 없고 앱 다른 곳에서도 사용하지 않음을 확인해 그 두 호출만 제외했다. 경고를 숨기거나 빈 대상 stub를 넣지 않았다. 실제 불꽃 ellipse의 시간 변화·원본 도형 수·픽셀을4회 확인했다.

BLOAT는 제한 MorphSVG 전체를 정식 MorphSVG로 교체한다. 원래 기본 ease 설정은 현재 실제 gsap.defaults로 옮겼다. 원본에 완전히 동일한 B path/id가 연속 두 개 있어 동일 복제본 하나만 제외했다.5개 글자의 실제 path d와 길이, 노란 glyph ink 면적이 각각 변하고 전체 BLOAT가 두 viewport 안에 보이는 것을4회 검사했다. 문자열 normalization만으로 morph 성공이라고 주장하지 않았다.

Hamburger Menu는 제한 MorphSVG 전체를 정식 MorphSVG로 교체하고 local jQuery2.1.3을 사용한다. 실제 native 메뉴 클릭이 원래3개 SVG 상태를 따라 큰 형태로 변하고 linegroup을 보여주며 native close가 초기 모양/상태/숨김으로 돌아간다. 최초 그룹 bbox 중앙은 SVG 선들 사이의 투명한 틈이어서 underlying shape가 hit를 받았다. 실제 보이는 첫 선 path를 native 클릭해 부모 group의 원래 close handler를 검증했다. 강제 click/event dispatch나 새 동작으로 바꾸지 않았다. 외부 FontAwesome/Oswald는 앱에서 사용하는 아이콘이 없으므로 제외하고 시스템 글꼴을 사용했다.

BEHAVIOR12/12: PC1280×800/390×844 각 독립 재시작2회, sandbox allow-scripts, exact stage origin GET/HEAD 외 요청0·console/page errors0·missing/invalid-property 경고0이다. 실제 기능·픽셀 변화와 geometry를 sourceSignature/version/artifactSha256로 결합하고 모바일 모습을 직접 확인했다. FINAL_AUDIT은 실제 포장21파일·24PNG SHA와 whole restricted exclusions를 재대조했다. D-080/not-verified/sourceCanonicalUrl top-level도 확인했다.

버전은 Candle550a66cf66a0b85d696e, BLOATadbb6fe28670448e40f7, Menua950ea439530bff8e58a다. parent 공통 gate 이후에만 새 공개 성공으로 세어야 한다. 남은 배정7개는 별도 새 묶음으로 이어서 수선하며 본3개 동결 내용은 변경하지 않는다.
