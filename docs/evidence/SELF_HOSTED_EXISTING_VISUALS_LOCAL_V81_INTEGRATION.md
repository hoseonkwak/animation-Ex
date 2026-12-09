# 시각 예제 LOCAL V81 통합

동결 PLAN1행을 plain prepareLocalExistingVisualsV3로 포장한다. `bulk-01m4xdjq7pb6ffn3q8k06dk3ah`, version `1b3652f08630c7d2ad38`.

원래 제목은 참고 출처로 유지하되, 실행의 원래 토토로 도형 코드는 전체 제외했다. 브랜드 없는 자체 숲 오소리의 짧은 귀·얼굴줄무늬·주둥이·연결된 양팔·발가락·꼬리·도토리 목걸이를 새로운 Zdog 코드로 제작했다. 원래 Humanoid의 코/눈/귀 좌표→head/body/arms 수식과1.5초 GSAP만 유지한다. p5/webcam/ml5/PoseNet/모델·jQuery·옛 GSAP·배경사진을 전체 제외하며 공식Zdog1.0.1 MIT/GSAP3.15 core와 전문라이선스를 사용한다. 카메라나 ML을 복구한 것으로 주장하지 않는다. UI에 수동 포즈/카메라·TensorFlow 미사용을 명시하고 네 슬라이더로 가상 keypoint를 전달한다. 새 캐릭터 동작/전체 반응형 stage/native3D drag/초기화를 제공한다.

PC1280×800/mobile390×844 각 독립2회4/4. 각 실행 네 range의 native Home/End8입력으로 실제 head/body/arms값이 원래 수식과 맞는지, belly countertilt/양팔 반대회전이 실제3D도형에 적용되는지 검사했다. native3D drag후 root 회전/초기화/resize와 모든 조작부 및 실제 canvas alphaPixel범위를 확인한다. 글자만 바뀌는 검사가 아니다. 실제 PC/mobile PNG에서 새로운 동물과 전체 조작부를 육안 확인했다. 처음 자체 동물의 팔 연결이 어색한 버전은 최종 채택하지 않고 새 geometry로 바꾸고 전체 네 번을 다시 검사했다.

최종7실행파일 SHA·기본8PNG+pose4PNG·자체support/character/layout/license4개 감사, 재포장4artifact 동일, prep/verify lint 통과. JS/리소스/외부요청/경고0. 초기에 검증 probe가 원래canvas를 반복 readback해 경고를 낸 원문 실패는 보존하고, 별도 OffscreenCanvas snapshot에서 willReadFrequently로 읽어 실제 실행canvas/렌더링은 바꾸지 않고 전체 검사를 다시 실행했다. 원본 캐릭터/ML/시각 동일성 미검증 재구성이며 공용 발행과 별도이다.
