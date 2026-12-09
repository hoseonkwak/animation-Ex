# 시각 예제 LOCAL V82 통합

동결 PLAN1행을 plain prepareLocalExistingVisualsV3로 포장한다. `bulk-01m4xdzt6hxbd1eza31d5brcv0`, version `a3438cb12dcd10480f76`.

원래40색 pointlight의 네 구간sin궤도·15밝기·7거리·0.1작은구체·scene .007/frame 회전 및 nativeOrbit를 유지했다. 미복구Head/Eyes/Jaw/Teeth 네 OBJ와 옛Three86/OBJLoader/Orbit는 전체 제외하고, 자체 다면체 용의 긴주둥이·두뿔·뺨·눈·콧구멍·붉은턱·여덟이빨·등돌기를 새로운geometry로 제작했다. 자체 slate/ivory/emissive 재질을 사용하며 원래 모델/검은표면/광학 동일성은 미검증이다. 공식Three151ESM/동일버전OrbitControls MIT/전문라이선스를 사용한다. 중복Renderer는 하나로 줄이고 자체 용의 전체 크기에 맞게 카메라거리를 보정했다.

PC1280×800/mobile390×844 각 독립2회4/4. 실제16시간표본마다40빛의x/y/z를 해당renderTime과원래sin수식에 대조하며 .007×실제frame의 scene회전을 확인했다. 자체23mesh 역할과모든정점의 frustum범위·실제GPU삼각형·native2Orbit drag/wheel/resize·전체canvas/notice 경계를 검증했다. 실제PC/mobilePNG에서 용머리/두뿔/눈/턱/이빨/빛을 확인했다. 최초 어두운 작은머리 버전은 채택하지 않고 새 자체재질/fit버전으로 전체4회를 다시 실행했다.

원래 camera에서처음안보이던 작은빛구체 geometry가 이동후 lazyupload되어 memory.geometries62→63인 정상경로를 context leak로 오인한 검사실패는 보존했다. 최종검사는 실제 scene의 고유geometry63개와 실제uploaded≤63를 대조하고, JSHandle로 얻은 동일WebGLContext 객체가native resize뒤에도 같은지 확인한다. 카운터만 같다고 context가같다고 주장하지 않는다.

7실행파일·8PNG·자체support/license2파일·이전기록2개 SHA감사, 재포장4artifact 동일, prep/verify lint 통과. JS/리소스/외부요청/비GPU경고0이며 GPUReadPixels 원문 성능경고는 별도 기록. 원래OBJ/화면동일성 미검증 재구성이고 공용 발행과 별도다.
