# 시각 예제 LOCAL V73 통합

동결 PLAN1행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`로 포장한다. page transition `bulk-01m4wqcdby74th7426s513c0v6` version은 `7981dd44c5e3a154720c`다.

확보된 원래8행×14열=112cell overlay의 row+random stagger·scale/opacity·전후 transformOrigin 반전·Promise에 연결된 intro/detail/back과 image y/opacity를 유지했다. 구/오타/중복 core와 미사용 ScrollTrigger는 전체 제외하고 공식GSAP3.15 core·전문 라이선스를 로컬 사용한다. 외부 font는 시스템서체, stock2사진은 자체CC0 추상사람/듣기모티브와 호수 샘플로 전체 대체한다. 원래 인물·사진·작가화풍 동일성을 주장하지 않는다.

원문의 overlay grid-area가 암묵 열로 이탈하지 않도록 실제 demo 전체를 덮는 absolute8행 grid로 한정했다. 원래112개 Cell 수와 타임라인 수식을 바꾸지 않았으며 모바일 본문/뒤로가기 열만 반응형으로 조정했다. 원래 Promise resolve 직전의 실제112개 scale/opacity/rect를 읽어 기록하는 SHA-bound observer를 추가하고 원래 resolve를 그대로 실행한다. 검사에서 Promise/시간/핸들러를 직접 바꾸지 않는다.

PC1280×800/390×844 각 독립 재시작2회4/4에서 매번 native open/back 두 왕복, 총16전환을 실제로 수행했다. 실제 show-complete112개 모두scale>1/opacity1·최외곽 전체viewport덮임 및 hide-complete112개scale/opacity0·중간 wave를 관찰했다. 활성 제목/이미지/뒤로가기·복원된 intro 제목/선택이미지·overlay 경계와 URL/timeOrigin 동일성 및 재입력 가능을 확인했다. 모바일 실제 PNG에서 호수·전체 문장·뒤로가기 버튼이 잘리지 않는다.

최초 전체 성공 실행의 중복 completion 배열 원자료를 별도 보존했다. 같은 prefix를 매시간샘플에 반복 복사하는 기록만 줄이고 모든 검사조건/112개 완료배열은 각 전환 final.completions에 그대로 남긴 별도 전체4회를 다시 실행했다. 성공 기준/관찰 수를 줄이지 않았다. 최종7파일/8PNG SHA 감사·재포장4artifact동일·lint·JS/리소스/외부/warning0. 원본 화면 동일성 미검증 재구성이며 공용·운영 발행과 구분한다.
