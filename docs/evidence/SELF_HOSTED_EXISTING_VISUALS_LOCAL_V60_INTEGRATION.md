# 시각 예제 LOCAL V60 통합

동결 PLAN1행은 새 `prepareTvGlitchV60({root,stage,plans})` (`repair-tv-glitch-v60.mjs`)으로 포장한다. V3 수선 후 원문 inline JPEG의 정확한 SHA/138839 UTF8바이트/1등장을 확인하고 자체 샘플 경로로 바꾸며 새 SVG/CC0/MIT/SOURCE 파일을 추가하고 최종 hashes/metadata를 다시 쓴다. 공개 메타데이터에 원래 data URI 자체를 담지 않는다. 원문 JPEG/전체 p5파일은 최종 배포 파일에 없다. hash/count/asset경로/assetSHA 거절 및 최종 파일/metadata 계약5개를 test-tv-glitch-v60.mjs로 검사했다.

`bulk-01m37akwn3men86vknhzgz8vra` version은 `005c690457e112ccf787`이다. 원래 Glitch 클래스의 실제 픽셀 알고리즘(밝은 moving scan line1개, 수평 shift band6개, RGB shift1개, 흩어진 crop3개, 간헐적인 무효과 복귀)을 보존했다. p5 0.5.7 전체를 제외하고 이 소스가 사용하는 createCanvas/loadImage/loadPixels/updatePixels/get/image/push/pop/translate/clear/background/floor/random 기능만 새 MIT nativeCanvas pixel-surface backend로 구현했다. p5 원문·완전한 API·renderer 동일성을 주장하지 않는다. 원래 전체 버퍼 restore loop는 같은 typedarray.set으로 대응했다. 원래 inline 사진은 복사하지 않고 직접 그린 CC0 TV색상 테스트카드로 대체했다. 최초 화면 크기에 맞춘 샘플 이미지와 native canvas resize를 지원한다.

원래 입력 없는 timed-only 사례다. PC1280×800/390×844 각 독립 재시작2회4/4에서 실제7.62초를 관찰했다. moving row t1이 각각26~33개 상태, 픽셀 checksum>10상태, 실제6band/RGB/crop3개 버퍼 생성, throughFlag=false일 때 원본 픽셀과 차이0, glitch상태 픽셀차이100개 초과, Canvas DOM1개/샘플로드1회 고정·실제 resize를 확인했다. source의 임의 pass-through 때문에 첫/후 스크린샷이 같은 프레임일 수 있어 시계를 바꾸거나 데모를 멈추지 않고 최대12회의 bounded 실제 캡처를 추가했다. 최종 row별2/5/3/9회 시도에서 픽셀 차이>0.001인 실제 프레임을 얻고 그 시도 전부 SHA/기하/픽셀비율과 함께 보존했다. 초기 짧은 주기 관찰의 aliasing/같은 자연 pass-through 캡처 실패는 HISTORY에 남겼다. 검사 기준을 낮추지 않고 관찰 간격을127ms로 비동기화하고 시간을 늘렸다.

최종7파일·기본8PNG+추가19캡처 SHA 감사/동결 helper 재포장 일치·오류외부0·lint 통과. 실제 모바일 PNG도 검토했다. base 샘플 카드 전체 경계는 화면 안이며 source에서 일부 crop 조각이 카드 밖으로 나오는 원래 TV효과만 viewport Canvas에 한정했다. 가짜 이미지·영상으로 실행을 대체하지 않는다. 원본 화면/bitmap/렌더러 동일성 미검증 재구성이며 공용 gate·운영 공개 성과와 구분한다.
