# 시각 예제 LOCAL V86 통합

plain prepareLocalExistingVisualsV3 동결1행, `bulk-01m36kmf5xwdqk2f39pmnw7ycf`, version `712e47a8c7b645d16ea3`.

원래 Theremin의 pointerx→32.703195..1046.502261Hz 선형음높이/y→gain/0.1초ramp·Canvas radial색수식/파형/점/문구/소리버튼·mouse/touch입력을 유지했다. 미복구 GyroNorm/Typekit/옛CodePen debug링크를 전체제외하고 기울기센서는미사용이라고표시한비활성버튼으로남긴다. 센서권한을넓히거나가짜센서입력을넣지않았다. AudioContext/gain은실제사용자입력때만생성/재개하며 oscillator stop/disconnect·fade중복stop·touch호환mouse중복/globalmouseup/blur/touchcancel을정리했다. 실제출력계측용Analyser를 gain과destination사이에투명하게연결했다.

PC1280×800/mobile390×844 각 독립2회4/4. 처음context0/무음, native두좌표→실제주파수/실제gain/Float32RMS≈gain/√2와 실제Canvas검은파형높이≈gain/2를 함께확인한다. play토글/heldmouse해제/키보드Space로매회3주기, 모바일CDPtouch까지매회4주기를확인하며 context1/동시oscillator1/stop후disconnect·gain0·RMS0를검증했다. 네이티브마우스가fractional좌표를정수로전달하는이전검사실패는보존했고동일허용오차를유지하며실제입력좌표를정수로주어다시검증했다. wall/audio clock 차이로fade콜백뒤gain이작게남던실제상태는최종명시gain0정리로수선하고새artifact4회를다시실행했다. 출력검증은실제WebAudio그래프의Float32신호이며물리스피커청취를주장하지않는다.

전체Canvas/버튼/한국어조작안내·native resize·동일문서를확인했다. 실제PC/mobile PNG에서색/파형/점/센서미사용과옛debug링크제외를확인했다. 3실행파일/8PNG·자체지원코드2파일·과거기록3개SHA감사, 재포장4artifact동일, prep/verify lint통과. JS/리소스/외부요청/경고0, 자동재생/센서권한확장없음. 원래서체/장치/시각동일성미검증재구성이고공용발행과별도다.
