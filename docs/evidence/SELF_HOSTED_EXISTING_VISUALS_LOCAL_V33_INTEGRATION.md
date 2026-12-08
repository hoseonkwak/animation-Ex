# 시각 예제 LOCAL V33 통합

동결 PLAN 2행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`에 전달한다. stage/evidence는 `.wrangler/local-visuals-v33-stage`, `-evidence`다.

- 귀여운 병따개: 확보된 원래 SVG/병 흔들림/팔 morph/코르크 팝/연기 DrawSVG/두 Physics2D 입자/복귀 반복을 유지했다. 옛 전체 JS를 제외하고 별도 공식 GSAP3.15 core/MorphSVG/DrawSVG/Physics2D와 전문 라이선스로 교체했다. 실제 시계로 cork y<-500 후 복귀, 팔 경로 세 종류 이상, 연기 dash 변화, 두 입자 그룹, 반복 증가를 확인했다. 원래 y-4000으로 날아가는 비상호작용 코르크만 원래 SVG overflow:hidden에서 잘리며 병 본체는 보인다. source/artifact/indexHtml SHA에 결합한 clipReview를 남겼다.
- 토끼와 당근: 원래 SVG/몸·머리 점프/귀 morph/당근 로프/착지 먼지와 지연·반복을 유지했다. 보이지 않는 scale0 먼지 노드가 끝없이 누적되던 두 callback에 0.3초 효과 완료 후 제거만 추가했다. 실제 시계의 몸·머리 위치/타원 반경, 귀 경로, 로프 각도 변화, 여러 실제 반복의 먼지 생성·0개 복귀/최대8개 이하를 검증했다.

PC1280×800/mobile390×844 각각 재시작2회, 총8/8 통과. 오류·외부요청0, 최종 패키지16파일과 실제 PNG16장의 SHA256 감사를 통과했다. 원본 화면 동일성 미검증 재구성이며 로컬 준비와 공용 게이트·운영 공개 성공은 구분한다. frozen source/plan/evidence를 수정하지 않는다.
