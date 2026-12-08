# 시각 예제 LOCAL V42 통합

동결PLAN1행을 plain prepareLocalExistingVisualsV3에 전달한다. 원래20개Mover클래스의실제벡터위치·0.2가속도·최대속도6·atan2방향·3색막대·포인터/resize 앱코드는그대로다. 원래p5구현파일은포함하지않고 이사례가쓰는Vector add/setMag/limit/sub, 실제Canvas2D RGB배경/색/변환·스타일stack/rect·native포인터·RAF/resize만수행하는독립MIT전용backend를작성했다. 전체p5API/원래renderer동일성복구가아님을notice/SOURCE에명시하고코드·전문라이선스SHA를묶었다.

2개의실제native포인터목표를순서대로이동해각각20개객체의평균거리가줄어들고,22개실제시계표본/뷰에서모든속도≤6·가속도0.2·방향atan2일치·유한값/실제색상Canvas픽셀·실제viewportresize후같은20개를검증했다. 타임라인seek/내부입력핸들러강제호출은없다.

PC1280×800/mobile390×844 각각재시작2회4/4,5파일/8실제PNG SHA감사·scriptlint·backendNode문법검사·오류외부0. 원본화면동일성미검증재구성이며공용gate/운영공개성과와구분한다.
