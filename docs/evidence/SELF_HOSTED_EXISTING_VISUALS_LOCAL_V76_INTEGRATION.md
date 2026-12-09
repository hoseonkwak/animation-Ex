# 시각 예제 LOCAL V76 통합

동결 PLAN1행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`로 포장한다. 우주공간 `bulk-01m4xdzp5vg56ms2csrgsswdga` version은 `15bf174005dab8ea7703`이다.

공식 npm Three0.121.1·동일 OrbitControls·SimplexNoise2.4.0의 원문 archive SHA1/SHA512/전문MIT와 파일 SHA를 확인해 고정 로컬로 연결했다. 원래1212정점/2420face의 반지름30±3 noise3D 핵/법선/회전·구배경·50moving+30fixedstars·속도/원점reset·FPS loop·autoOrbit/drag/wheel·80msdebouncedresize를 그대로 유지한다. 기존7 stock사진/스프라이트는 자체CC0 starrysky/nucleusbands/4transparentpointtextures로 전체 대체하고 원래 이미지 동일성을 주장하지 않는다.

옛 global Orbit 배포는 자체 deprecation warning을 출력하므로 경고를 숨기지 않고 같은 공식0.121.1 ESM으로 옮겼다. Orbit 원문 구현은 그대로이며 상대 import 한 개만 bare three로 바꾸고 문서 importmap이 같은 버전 로컬module을 연결한다. 처음 직접 URL import를 둔 vendor에서 CSP가 외부요청을 차단한 실패도 보존하고, 최종은 모두 로컬로 해결된다. 실행모듈의 상태를 읽는 SHA-bound getter만 추가했다.

PC1280×800/390×844 각 독립 재시작2회4/4에서 실제20시간샘플/80제출점/5540삼각형·6로드텍스처·GL오류0·핵반경/법선·회전/frame수식을 측정했다. 각 실행100개 초과 reset없는 실제 moving-star interval을 원래 x/y/z/velocity의 프레임별수식과 정밀 대조했다. 실제 autoOrbit과 native polar drag·wheel거리증가·resize를 검증했다. 회전한 원자핵의 world AABB 모서리는 실제 mesh 밖을 과대포함하므로 진단으로 보존하되, 핵의 모든1212 실제정점을 현재행렬로 투영한 min/max가 초기·모든시간샘플·native입력전후 viewport 안에 있는지 더 정확히 검사했다. 2420삼각형 전체는 이 실제 정점 extrema 안에 있다. 모바일 실제PNG에서 변형 nucleus와 별 및 두 컨트롤이 온전히 보인다.

현재 sandbox는 fullscreenEnabled=false다. 보안정책을 넓히지 않고 실제 unavailable 표시/disabled를 검증했으며 fullscreen 성공으로 집계하지 않는다. 다른 허용 환경은 실제 fullscreen API/상태 및 거부 catch를 사용한다. 원래 New Version 제작자 링크는 유지했다.

최종16파일/8PNG SHA 감사·재포장4artifact동일·lint·JS/리소스/외부/비GPU warning0. 스크린샷 GPU ReadPixels 성능 warning은 실제 원문을 별도 보존한다. 원본 화면 동일성 미검증 재구성이며 공용·운영 발행과 구분한다.
