# 시각 예제 LOCAL V59 통합

동결 PLAN1행은 plain V3 대신 새 동결 helper `prepareRetroVisualsV59({root,stage,plans})` (`repair-retro-visuals-v59.mjs`)에 전달한다. 같은 V3 원문 보존 수선 후 SHA-pinned 자체 WAV/CC0 고지/SOURCE 3파일을 추가하고 최종 RECONSTRUCTION 메타데이터와 hashes를 다시 기록한다. 다른 공용 파일/원본 계획은 바꾸지 않는다. 양성 재포장과 asset경로탈출/hash불일치/잘못된 라이선스 거절을 `test-retro-visuals-v59.mjs`로 검사했다.

`bulk-01m36m77f5bqy5h6d00yevrwc4`의 최종 version은 `eacbdb7ac74c1f45ba8f`다. 원래 CSS 레트로 자동차(실제 차체·바퀴), 일몰/야자수2개/별/원근격자/원문 테마 글자와 음악 토글/resize를 보존한다. 캐시에 확보된 같은 제작자의 원래 MIT CSS3개와 로컬 SVG를 유지했다. 미복구 followme CSS와 외부·followme 부가JS 전체만 제외했다. 작은 야자수의 inifinte 오타를 infinite로 수선했다. 원래 MP3는 별도 음원 라이선스를 현재 자료만으로 확정하지 못해 전체 제외하고, 직접 새로 작곡·합성한 CC0 8초 PCM16 WAV로 대체했다. 원래 녹음/멜로디 복사·전사 없음이며 원래 음악을 복구한 것으로 집계하지 않는다. 새 WAV/SOURCE/고지는 content/reconstruction-dependencies/authored-retro-audio-v59에 있다.

1280×800/390×844 각 독립 재시작2회4/4 통과. 실제 시간에서 sunset --shift/원근grid 배경위치/차체와 두 야자수 transform 각8상태 초과, CSS 차체/바퀴 실제 경계를 확인했다. native music 버튼 play/pause와 focus Enter/Space 입력으로 8초 로컬 미디어 로드·muted=false/volume>0/currentTime 진행 및 정지 시 시각 고정을 검사했다. 녹음을 직접 청취했다고 주장하지 않으며, 자체 PCM 파일의16개 halfsecond구간 RMS>0.01/peak<0.81도 별도로 검사했다. native resize 후42~99개 별을 실제 재생성하고 장면·버튼 경계를 확인했다. 모바일 PNG도 검토했다.

최종13파일/8실제PNG SHA 감사·frozen helper 재포장 일치·오류/외부 요청0·lint 통과. WAV HTTP 검증 서버에는 일반 정적 미디어처럼 Content-Length와 byte Range(206)를 제공한다. 초기 chunked 응답의 duration=Infinity 관측, 미사용 followme CSS CSP실패, SOURCE LF확정 전 아티팩트의 관측도 HISTORY로 보존하고 최종 아티팩트에서4회를 새로 검사했다. 원래 clip은 같은 fixed scene의 원근grid/reflection/자동차 장식에 한정하며 음악 버튼은 밖에서 항상 보인다. 원본 화면·음악 동일성 미검증 재구성이며 공용 gate·운영 공개 성과와 구분한다.
