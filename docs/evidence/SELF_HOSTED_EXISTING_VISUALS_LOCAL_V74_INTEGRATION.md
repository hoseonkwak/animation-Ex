# 시각 예제 LOCAL V74 통합

동결 PLAN1행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`로 포장한다. 3DHand `bulk-01m4xdzmp76mr3vhvaby9pdwqp` version은 `7b0a78fd4b07d3be9dab`이다.

미복구 rawgit hand.OBJ·옛 postprocessing/loader/SceneUtils는 전체 제외했다. 원래 THREE 장면의 손 역할을 독립 MIT 손바닥/손목/엄지 포함5개 각3분절 손가락의 회색 낮은다각형 메시로 새로 제작했다. 공식 Three147 MIT·전문 라이선스와 독립 render-target grayscale/grain/648scanline/RGBshift compositor를 연결한다. 원본 손 포즈/모델 또는 공식 FilmPass/RGBShift 광학/API 동일성은 미검증이며 관계없는 배경으로 바꾸지 않았다.

원래 mouse camera .05 easing/lookAt·흰4면 pyramid .003/frame회전·광원/큰 wireframeplane 및7초간격 .003→.01→.003→.05→.003 RGB값 시간을 유지한다. 옛 flatShading/Plane/cylinder 구문만 현재 생성자로 수선했다. 모바일 camera거리·resize의 pointer중심/targetbuffer를 보정했다. 자체 mesh와 compositor의 전문MIT·SHA는 포장 소스에 유지하며 원문제작자/라이선스도 보존한다.

PC1280×800/390×844 각 독립 재시작2회4/4에서 실제 RGB수식 전체순서·실제linked shader GL uniform·noise/scan/count·씬 solid34264삼각형+wire98304선 및 postquad2삼각형을 관찰했다. 초기 '두 재질 모두 삼각형'이라는 검사 가정은 원래 두 번째 material이 wireframe GL_LINES라 틀렸음을 원문 공식 Three147 archive source로 확인했다. 기준을 임의 완화하지 않고 각 실제 mesh index/material에서 산출한 정확34264/98304와 drawcount가 일치하고 합>60000인 독립 계약으로 검사했다. 손37mesh와5개의3분절 역할 및 보수적 Box3의8projectedcorners가 초기·모든 시간·native입력전후 각상태 전체viewport 안에 있는지도 실제 기록을 추가 대조했다.

native pointer두 위치의 실제 event 시점 camera/frame·정수좌표를 SHA-bound 읽기 전용 observer로 기록해 .95^N easing과 pyramid .003N을 정확 대조했다. 테스트에서 시간/원래 핸들러를 직접 바꾸지 않는다. native resize의 camera/currentpointer중심/렌더target·한canvas 경계를 확인했다. 최초 검사에서 pre-event프레임/소수 요청좌표를 기준으로 오판한 원자료와 readonly inspector scope 실수도 보존했다. 모바일 실제PNG의 손바닥/손목·네 손가락+엄지·회색필름·pyramid/선격자·원문크레딧이 잘리지 않는 것을 확인했다.

최종5파일/8PNG SHA 감사·재포장4artifact동일·prep/verify lint·독립 backend lint(HTML소비 Native 전역과THREE명시)·JS/리소스/외부/비GPU warning0. GPU ReadPixels 성능 warning은 발생시 원문을 분리 기록한다. 재구성이며 원본 모델 복구/화면 동일성 성공이나 공용·운영 발행으로 합산하지 않는다.
