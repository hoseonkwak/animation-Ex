# 시각 예제 LOCAL V58 통합

동결 PLAN1행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`에 전달한다. A Hoppy Ending `bulk-01m7a55gjn9c1q0ps90vdz9nwm`의 새 version은 `82ba771bdeacdb1e23f3`이다.

원래 상세 SVG 캥거루의 몸통 hop, 3단 다리, 귀/꼬리/코, 혀9관절, shadow, leg/dust morph, 장애물과 달리는 지면/먼지10개 및4.5초 반복을 보존했다. 옛 GSAP1/제한 JS 전체를 제외하고 별도 공식 GSAP3.15 core/CustomEase/MorphSVG 및 전문 라이선스를 사용한다. 새 MIT 호환 helper는 원문 AST로 확인한18개 `TimelineMax.add(array,position,"sequence")` 호출만 별도 child timeline에 순서대로 넣고 정확한 원래 position 식을 유지한다. 특히 혀 index×.0212 오프셋을 유지하며 병렬 source배열은 바꾸지 않았다. helper는 원래 SVG/애니메이션 코드를 복사한 것으로 표시하지 않는다.800×600 장면은 원래 clip 범위 안에서 비율로 축소하고 native resize에 대응한다.

1280×800·390×844 각 독립 재시작2회4/4. 실제6.28초 관측에서4.5초 반복/hip>35px, 몸통·다리·귀·꼬리·혀의 실제 각도, shadow/캐릭터 scale, 지면>1000px, leg/dust geometry>15상태 및 먼지10개 고정을 검사했다. 실제 runtime child graph에서 hip sequence 시작0/.1/.45·duration.75, 혀1~9 각 시작 index×.0212와 child 시작0/.15/.4/.9·duration1.33도 readonly 대조했다. native 창 resize 후 실제 전체 banner경계와 원래 비율을 확인했다. 원래 foreground/background가 들어오고 나가는 abs-banner clip은 source/artifact-bound 검토로 유지했다.

원래 입력 없는 timed-only 예제로 무관한 조작 UI를 추가하지 않았다. 최종7파일/8실제PNG SHA 감사, 오류·외부 요청0·lint 통과. 모바일 실제 PNG를 검토해 캥거루/꼬리/다리/지면/먼지가 원래 장면에 보이고 전체 banner가 잘리지 않음을 확인했다. 계획의 position 설명을 바로잡은 이전 아티팩트 관측도 HISTORY에 남기고 최종 메타데이터/아티팩트에서4회를 새로 실행했다. 원본 화면 동일성 미검증 재구성이며 공용 gate·운영 공개 성과와 구분한다.
