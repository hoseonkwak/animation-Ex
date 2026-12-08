# 시각 예제 LOCAL V51 통합

동결PLAN1행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`에 전달한다. 원래Three110/Trackball은같은공식npm0.110.0 MIT, d3-ease1.0.3은공식BSD-3-Clause 원문·전문/registrySHA1·SHA512·tarSHA256로고정저장했다. 미사용dat.GUI전체를제외한다.

원래3개돌출삼각형의원래shape좌표/depth1/bevel.3·1.5scale/배치, 금색Phong·4조명/10초d3cubic반대방향회전/600점입자/Trackball동작은유지했다. 미복구사진normalmap과입자bitmap은자체CC0blue-normal bump SVG/radial point SVG로명시적으로대체해표면차이를알린다. 첫render의미정의timestamp만0으로보호했다. 좁은화면에서는같은3개삼각형이전부보이도록camera거리만fit하며nativeorbit/zoom비율을resize때보존한다. 공식Trackball파일은수정하지않고실제canvas에입력을연결·삽입후/resize입력경계를재계산한다.

실제원래geometry/좌표/재질/600점·조명4·공식revision/두로컬텍스처load, 두frame의실제회전대칭/배경회전비3·PNG변화, native마우스drag의camera변화와wheel의거리증가, 실제viewportresize를검증했다. 첫장면의3개돌출삼각형projection8corner가PC/mobile모두보인다. 원래WebGLfrustum의배경입자clip만source/artifact-bound로설명하며추가CSSclipping이없다.

2뷰×재시작2회4/4,패키지파일/8실제PNG SHA감사·lint·GLerror/오류외부0. Chromium PNG readback성능경고만원문별도분류하고다른warning은0을요구한다. 원본화면동일성미검증재구성이며공용gate/운영공개성과와구분한다.
