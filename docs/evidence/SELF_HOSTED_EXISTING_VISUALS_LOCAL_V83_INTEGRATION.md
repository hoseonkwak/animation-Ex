# 시각 예제 LOCAL V83 통합 · 독립저작3파일

이 묶음은 plain V3가 아니라 `prepareAuthoredReconstructions({root,stage,plans})`로 포장한다. 동결 PLAN1행 `bulk-01m7a6nzy3twvwj88bjh5v54d8`, version `29910e1dcfa3236729b0`, kind authored/sourceCodeCopied false. 원래 snippet·인물/상표 base64이미지·Google효과 인용 코드·DOM snapshot/html2canvas·128겹canvas 모두 사용하지 않았다.

확보HTML의 클릭하면 픽셀이 흩어지는 주제를 참고해 자체 잎사귀/새문구 카드를 직접Canvas에 그린다. 440×300그림 전체를6px격자3700조각으로 정확히 덮으며 각조각은 원본자체그림의 실제해당bitmap을 drawImage로 옮긴다. 자체 지연/회전/가속이동/alpha로 흩어지고,3.1초뒤 비워지며 복귀하면 처음 그림이 그대로 돌아온다. 원래 DOM을 캡처하거나 Google/원문128프레임 수식과 같다고 주장하지 않는다. UI notice에서도 독립그림/DOM캡처 미사용을 명시한다. 외부리소스나 라이브러리 없이 실제표시Canvas 하나와 재사용하는 detached그림Canvas 하나만 쓴다.

PC1280×800/mobile390×844 각 독립2회4/4에서 nativeCanvas click/Space/button 세 주기를 각각 끝까지 검사했다(12완료). 중복시작 guard·네번째주기 도중 native취소/복귀·resize도 확인했다. 실제sourcebitmap과readyframe RGBA가 bit일치,3700셀의132000픽셀 coverage가 모두 정확히1이며, native중간동작에서 실제픽셀의 이동/alpha·source대비차이가 충분하고 완성뒤 실제alpha0이다. 복귀뒤 같은bitmap으로 정확히 돌아온다. 상태카운터만으로 분해를 통과시키지 않았다. 전체초기카드/조작부가 보이며 흩어지는 조각이drawingfield를 나가는 것은 source/artifact-bound 의도클립 증거로 분리했다.

최종5실행파일과기본8PNG/추가motion12PNG SHA감사·자체3파일 SHA·authored재포장4artifact동일·prep/verify lint통과. PC/mobile 실PNG에서 자체그림과 실제분해를 확인했고 JS/리소스/외부요청/경고0. 원본 시각/코드/DOMsnapshot 복구 성공으로 집계하지 않는 독립 재구성이다. 공용 발행과 별도다.
