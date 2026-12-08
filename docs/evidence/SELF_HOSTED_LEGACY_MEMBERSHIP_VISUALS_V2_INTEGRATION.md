# Legacy membership 시각 예제 우선 수선2차

SELF_HOSTED_LEGACY_MEMBERSHIP_VISUALS_V2_PLAN3개를 동결했다. 기존 frozen prepareLocalExistingVisualsV3 계약이며 전용 prepare/verify-legacy-membership-visuals-v2.mjs와 `.wrangler/legacy-membership-visuals-v2-stage`를 사용한다. 공유 quarantine/catalog/release와 기존 동결 파일은 수정하지 않았다.

세 사례의 제한 파일 SHA를 readonly baseline에 대조하고 옛 JS 자산 전체를 새 포장에서 제외했다. 필요한 GSAP3.15.0/DrawSVG와 기존 검증된 MIT jQuery3.1.0/mo-js0.288.1 배포본만 포장했다. 코드 내 membership/domain 체크를 부분 삭제하는 방식이 아니다. 실제 출력에 제한 SHA 및 membership/trial marker가 없고 origins0개임을 검사했다.

SVG 우주 패턴 토글은 원래7개 기호/별·체크박스·15개 타임라인을 유지한다. 정식 DrawSVG로 교체한 뒤 source의 symbol 자체는 렌더 가능한 그래픽 노드가 아니어서 전체 객체 회전이 되지 않는 것을 발견했다. 원래 내부 g를 실제 target으로 지정하고 중심 회전을 명시했다. SVG transform 속성을 덮던 transform:inherit 한 줄만 제거했다. 원본 기호 path/시간/그리드는 그대로다. defs의 diplay 오타도 수정했다. SVG display:none defs 내부 g의 computedStyle transform은 none으로 보일 수 있으므로 실제 SVG transform attribute/inline transform도 기록했다. 실제 보이는 패턴 outline mask가 변하는 것도 별도로 확인했다.

토글 ON 뒤 원래10초 지연이 지난12초까지 실제 기다려 source 기호 변환과 실제 planet DrawSVG dash 변화를 확인했다. 직접 seek/시간 조작을 하지 않았다. OFF 뒤 SVG 타임라인 clock·실제 transform이 정지한다. CSS 별 필드는 원래 checkbox 제어 밖에 있어 계속 움직인다고 구분한다. 전체 페이지가 정지했다고 주장하지 않는다.

이 예제의 배경 그리드는 원래 body overflow:hidden인 viewport 밖까지 장식 SVG를 생성한다. 이를 background wrapper의 overflow:clip에 명시해 document 가로 폭을 맞춘다. 토글/설명은 wrapper 밖에 있다. 네 번 모두 원본 index SHA/CSS, sourceSignature/version/artifactSha256와 실제 before/after background/타일 geometry, interactive descendants0, active panel/label 경계를 `intentionalClipReview`에 기록했다. 장식 배경의 의도된 edge partial이며 기능이나 본문을 숨겨 통과한 것이 아니다. root 공통 gate에서 이 source/artifact-bound review를 확인해야 한다.

아이콘 메뉴는 실제4개 원본 아이콘·색 mask dot 이동·선택 강조/커서를 유지한다. 사용하지 않는 제한 MorphSVG는 전체 제외하고 core만 필요하다. legacy cycle의 대상별 duration/ease/fill/scale는 reserve property를 잘못 function value로 넣지 않고 실제 대상별 gsap.to/set으로 옮겼다. 속도1.82는 현재 globalTimeline.timeScale API로 보존했다. 모바일에서 양끝 버튼이 잘리던 slice를 meet으로 바꿨다. 원래 clip-circle 중심을 실제 SVG viewBox 좌표로 변환해 native click하고2→0 선택에서 실제 mask x·색/scale/cursor·전체 control rect를 확인했다.

좋아요는 원래 체크 상태·Elastic scale·15개 mo.js burst를 유지한다. 제한 DrawSVG는 원래 사용하지 않아 전체 제외하고 공식 core만 사용한다. mo.js의 부모는 같은 jQuery 객체의 실제 DOM 요소로 명시한다. 원래60px 버튼/입자 중심이 어긋나는 좌표는 같은60px parent 중심에 맞췄다. Material Icons font는 직접 그린 sample thumb SVG로 바꿨고 source에 존재하지 않는 filter id 참조만 제거했다. 첫650ms 검사에서는 실제 입자가 이미0.15px까지 작아져0개로 관찰되었다. 원본 시간을 바꾸지 않고 실제 burst가 보이는350ms에15개 ellipse/실제크기/평균중심을 검사했다. 원래 좋아요를 다시 누르면 상태와 rgba 배경이 복귀한다.

BEHAVIOR12/12는 PC1280×800/390×844 각 독립 재시작2회다. sandbox allow-scripts, exact stage origin GET/HEAD 외 요청0·console/page errors0·missing/invalid-property 경고0이다. 실제 동작/픽셀/sourceSignature/version/artifactSha256를 결합하고 모바일 패턴과 burst 모습을 검토했다. FINAL_AUDIT은 실제 포장20파일·24PNG SHA와 제한 전체 파일 제외를 재대조했다. D-080/not-verified/sourceCanonicalUrl도 유지한다. 원본 시각 비교 또는 운영 공개 성공으로 세지 않는다.

버전: pattern2cc5a1aeef38c2ea9171, iconsdb51faf8797f6078abbc, likec9e4a458884b77897ce0. parent 공통 검증 뒤에만 새 공개 성공으로 집계한다. 남은 배정4개는 별도 묶음으로 계속 수선하며 본3개 동결 내용은 변경하지 않는다.
