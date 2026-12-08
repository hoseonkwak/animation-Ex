# 시각 예제 LOCAL V21 통합

동결 PLAN 1행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`에 전달한다. stage/evidence는 `.wrangler/local-visuals-v21-stage`, `-evidence`다.

원래 singing panda SVG/8색 음계 wedge/시선·귀·얼굴·입과 Tone.Synth/Gain을 보존한다. 같은 공식 MIT Tone13.3.11 npm tarball SHA1/SHA256/라이선스 원문을 저장했다. 기존 CSP에서 blob Worker를 허용하지 않기 위해 공식 timeout scheduler 기본값1곳만 바꾼 `Tone.timeout.js`를 별도로 만들고 원문 `Tone.js`와 변경 전후 SHA/치환 문자열·개수를 SOURCE.json/PLAN에 보존했다. 라이선스/검증 체크를 삭제한 변경이 아니다. sing 함수의 AudioContext.resume만 추가하고 공유 외부 SVG는 샘플 화살표로 바꿨다.

실제 PC1280×800/mobile390×844 재시작2회씩4/4. native 두 포인터 좌표에서 눈과 귀 방향이 변하고, 실제 원형 UI의 hit test로 찾은 두 색 wedge를 native 클릭하면 해당 원래 음의 frequency와 running WebAudio context, 실제 analyser RMS>0을 확인했다. 원래 gain에서 parallel analyser로 관찰하며 출력 그래프/시계를 대체하지 않았다. 입ry10→3 복구도 확인했다. after PNG는 실제 첫 음이 나고 입이 열려 있는 프레임이다. 오류·외부요청0, 패키지/PNG 최종 SHA 감사와 script ESLint 통과.

원본 시각 동일성 미검증 재구성이다. 공개 성공이 아닌 로컬 준비/검증 수이며 부모 공용 gate와 운영 배포 증거는 별도로 필요하다.
