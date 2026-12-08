# 시각 예제 LOCAL V50 통합

동결PLAN1행을 plain prepareLocalExistingVisualsV3에 전달한다. 원래Three r134는공식npm three0.134.0 원문·MIT전문/registrySHA1·SHA512·tarSHA256과함께로컬저장했다. 미사용OrbitControls전체/폰트/reset은제외한다.

원래SphereGeometry(30,32,16)2000개·랜덤위치±1000/회전·scale0~2/노란Toon재질·빛/FogExp2/카메라·그룹회전/resize를보존했다. 원래각mesh.matrix를그대로InstancedMesh의2000개행렬로옮겨, 수량/형상을낮추지않고그리기호출만묶었다. alphaHash는원래134에서미지원경고만내던옵션이라제외했다. 실제DoubleSide+transparent의앞/뒷면2pass이므로2drawcalls/3,840,000triangles이며geometry자체는구당960triangles다. 테스트가처음fog.type 및단일pass를가정한오류는HISTORY에보존하고공개isFogExp2/실제2pass계수를검증했다.

실제4nativeframe이상진행해회전증분비4/실제PNG변화, 각2000행렬유한값/범위/샘플불변, 실제renderer계수/geometry·재질·fog, 실제viewportresize카메라/buffer를2뷰×재시작2회확인했다. 오류·외부0,렌더GLerror0. PNG를읽을때Chromium GPU드라이버가남기는ReadPixels stall성능메시지만별도분류해원문을보존하며그외warning은0을요구했다. 브라우저로그를비활성화하지않았다.

4/4,5파일/8실제PNG SHA감사·lint통과. 원본화면동일성미검증재구성이며공용gate/운영공개성과와구분한다.
