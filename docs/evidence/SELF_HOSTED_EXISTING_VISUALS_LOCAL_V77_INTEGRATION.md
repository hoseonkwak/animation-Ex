# 시각 예제 LOCAL V77 통합

이 묶음은 **plain V3가 아닌** `prepareAuthoredReconstructions({root,stage,plans})` 경로다. 동결 PLAN1행 kind=authored·author=Kwak Motion Lab·sourceCodeCopied=false, `content/reconstructions/bulk-01m7a55nvx1xs7syb8c1wbky28/{index.html,main.css,main.js}` 세 파일의 SHA/manifest를 사용한다. version은 `a912667438fa9db4fbed`다.

원래 제목 A Shuffle Story/취득 HTML의 'SVG animation with audio layers' 및 autoplay/loop=false·시작/그림click 재생정지·속도0.1~~2·음량0~~1·완료처음복귀 구조는 확인했다. 핵심 mixstories/data.json과 원래 plot/캐릭터/음원은 미복구다. 공식 lottie-web 현재 전체 tree와 해당 path commit history에서도 결과가 없다는 조사 원자료/SHA를 보존했다. 원본 그림을 추측한 복구본이나 Lottie/Howler SDK 재현이라고 주장하지 않는다.

확인 가능한 컨트롤 구조를 바탕으로 기차/배/로켓/등불의 자체 SVG4카드를 섞는 새 짧은 여행을 독립 제작했다. 네 장면은 각기 바퀴·배 흔들림·로켓분사·등불빛의 고유 동작을 가진다. 실제 사용자 시작 전에는 AudioContext도 만들지 않으며, user gesture 후에만 자체 WebAudio4음색/합성음 패턴을 재생한다. 외부 라이브러리/이미지/음원/원문 코드를 복사하거나 호출하지 않는다. 안내문에 새 이야기·음원/원본 미복구를 화면에도 표시한다.

PC1280×800/390×844 각 독립 재시작2회4/4에서 native 재생→그림click정지(시간·모든transform·오디오정지)→재개·range Home/End/Arrow키로 mute/unmute 실제 analyser RMS·실제1x/2x시간비율을 확인했다. 두16초 이야기 완주/0초복귀/재생 및 실제4장면·고유motion 10상태초과를 관찰했다. Audio graph가 계속1oscillator/3node이고 autoplay가 없음을 검사했다. 모든 card/control 경계·같은URL/timeOrigin·고유scene 그림과 전체 안내문을 실제 모바일PNG로 확인했다.

최종5파일/8PNG SHA 감사·동결manifest 재포장4artifact동일·lint·JS/리소스/외부/warning0. 이는 별도의 자체저작 재구성이며 원본 Lottie/장면/음원 확보·비교 성공 또는 공용·운영 발행과 구분한다.
