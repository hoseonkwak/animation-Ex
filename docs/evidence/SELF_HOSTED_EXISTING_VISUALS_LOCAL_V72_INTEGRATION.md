# 시각 예제 LOCAL V72 통합

동결 PLAN1행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`로 포장한다. FlyingBirds `bulk-01m7a73rsazvzq9bnjmfvc442y` version은 `bc793bbeb4e86fd970f8`이다.

확보된 원래190Boid의 avoidance/alignment/cohesion/separation·경계힘·속도/방향·phase sin날갯짓·depth색·200반경 native mouse 반발과 resize를 유지했다. 원래 Three75 CanvasRenderer/Projector/Bird.js는 미복구여서 전체 제외한다. 공식Three147 WebGL MIT·전문 라이선스와 독립 제작 MIT 낮은다각형 부리/꼬리/몸통/두날개6정점4삼각형 geometry를 연결했다. 원본 mesh/Canvas renderer/API·외형 동일성을 주장하지 않는다. 원래 vertices4/5 y쓰기만 자체 buffer accessor로 연결하며 실제 두 날개 buffer가 갱신된다.

좁은 화면의 camera 거리만 반응형으로 보정하고 resize 시 원래 pointer5분할 기준을 현재viewport로 갱신했다. 개수/Boid물리를 바꾸거나 원래 핸들러를 검사에서 직접 호출하지 않는다. closure acceleration을 읽는 함수와 native mouse 이벤트 내부 전후 읽기 전용 기록만 추가해 실제 반발 힘을 검사한다.

PC1280×800/390×844 각 독립 재시작2회4/4, 실제20시간샘플에서190개 모두 finite·mesh/boid좌표일치·원래 phase/양날개 y/buffer·속도로 계산한 방향·depth색과 실제GL제출 삼각형/GL오류0을 검증했다. 매 실행 native pointer두 위치에서190개 각각200반경/정규화0.9 반발 힘 delta를 원래 수식과 대조했고 native resize camera/aspect/pointer기준과 canvas 경계를 확인했다. 원래 큰 월드의 일부 새가 frustum 밖으로 날아가는 장식은 source/artifact-bound로 구분한다. 모바일 실제 PNG에서 주황 바탕의 깊이별 회색 낮은다각형 새떼가 보이며 정적인 배경이나 영상으로 대체하지 않았다.

최종5파일/8PNG SHA 감사·재포장4artifact동일·prep/verify lint·독립 backend 문법/lint(HTML에서소비하는Bird전역과THREE명시)·JS/리소스/외부/비GPU warning0. 스크린샷 GPU ReadPixels 성능 warning은 발생하면 분리 기록한다. 원본 화면 동일성 미검증 재구성이며 공용·운영 발행과 구분한다.
