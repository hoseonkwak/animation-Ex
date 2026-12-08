# 시각 예제 LOCAL V65 통합

동결 PLAN2행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`로 포장한다. 천둥/비 `bulk-01m4xdzhka48gf6bpbhrp75n1g` version은 `9a6b9ba3d2214d98ef68`, 사진 효과 `bulk-01m4xdzhth1aef9r1q7sdwcnwa`는 `26d3139734ae4055111c`다.

공식 npm 배포 SHA1/SHA512와 tgz SHA256·원문 MIT 전문을 확인한 동일 Three0.147.0/0.151.0을 각각 로컬로 사용한다. 사진의 OrbitControls도 동일 0.151.0 패키지 원문이다. stock 사진/연기는 전체 제외하고 자체 CC0 자연 노이즈 연기 SVG·grayscale 높이/alpha map·기존 자체 인물 SVG를 사용했다. 원본 이미지·인물 동일성은 주장하지 않는다.

천둥 예제는 원래 15000 Points·25개500×500 Lambert cloud plane·안개.002·카메라·조명·실제 무작위 flash를 보존한다. legacy PlaneBufferGeometry 명칭만 동일 Three의 PlaneGeometry로 바꿨다. 실제 프레임당 cloud 회전-.002와 전체 pointfield z-.222, 무작위 flash power 8상태 초과, 15000점 제출·텍스처 로드·GL오류0을 실제 시계로 측정했다. 원문 자체가 점이므로 새 빗줄기 효과로 꾸미지 않았다. 원래 z-wrap guard는 보존하되 전체 순환을 관찰했다고 주장하지 않는다. 드문 flash 정체는 기준을 낮추지 않고 최대100×173ms 추가 실제 관찰로 검증했다.

사진 예제는 원래 10201정점/20000삼각형 plane·Lambert3map·shadow·독립 map offset·alphaTest 진동·OrbitControls를 보존했다. 좁은 화면에서 보수적인 실제 displacement0..0.6 상자 전체가 초기 frustum에 들어오도록 카메라 거리를 보정하며 사용자의 실제 Orbit zoom 비율을 유지한다. ESM에 SHA로 묶인 읽기 전용 검사 함수만 추가해 GPU 제출 삼각형/텍스처/offset/alphaTest·카메라를 측정한다. 원래 GPU 변형을 CPU 정점 변형이라고 주장하지 않는다. native drag와 wheel, resize를 실제로 수행했다. 사용자의 회전 이후 원래 예술적 edge crop은 초기 프레이밍 검사와 구분한다.

PC1280×800/390×844 각 독립 재시작2회 총8/8. 사진4행은 동일 sourceSignature/version/artifact 및 전후 PNG SHA가 맞는 이전 성공 원본 증거를 재사용하고 그 경로·SHA를 기록했다. 천둥은 최종 새 연기/Geometry버전으로 새4회 검사했다. 최종16파일/16PNG SHA 감사·lint 통과. JS/리소스/GL 오류와 외부 요청0, 비GPU warning0이다. 스크린샷 ReadPixels로 발생한 GPU driver 성능 warning은 실제 원문을 분리 보존하며 warning0으로 숨기지 않는다. 원본 화면 동일성 미검증 재구성이며 공용 gate·운영 발행과 구분한다.
