# 시각 예제 LOCAL V66 통합

동결 PLAN1행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`로 포장한다. `bulk-01m4xdjr56zfqr78pkqptr9xdc` version은 `6801d29647978a495baa`다.

확보된 원래 Voronoi polygon 빛의 GLSL 법선·specular·환경 샘플링·시간 이동/회전·pointer 빛 위치 수식과 같은 제작자 WTCGL WebGL backend 원문을 그대로 유지했다. 최종 backend SHA가 기존 캐시 원문과 동일하며 원래 Pen 및 추가 공개 MIT dependency 제작자/전문 고지를 보존한다. 원래 외부 noise PNG/environment JPG는 전체 제외하고 자체 CC0 RGB turbulence lookup/painted environment SVG로 대체했다. 원래 텍스처·원본 화면 동일성은 미검증이다.

PC1280×800/390×844 각 독립 재시작2회4/4에서 실제 shader compile/link·두 텍스처 로드·GL오류0·실제12개 시간 관찰의 u_time 증가 .2 초과를 측정했다. native pointer 세 좌표(0 포함)에 대한 원래 aspect 보정 수식과 실제 GL uniform이 일치하고 native resize의 원래2배 drawingbuffer 및 canvas 경계를 검증했다. 시간이나 핸들러를 임의 호출하지 않았으며 모바일 실제 PNG에서 삼각 polygon 조명/색면이 전체 뷰포트에 나타남을 확인했다. 화면 변화비율1%초과·최종6파일/8PNG SHA 감사·lint 통과, JS/리소스/외부/GL/비GPU warning0이다. GPU ReadPixels 성능 warning은 발생시 원문을 분리 기록한다.

첫 실행은 PC1회 성공 뒤 작업시간이 길어 중단했으며 그 JSON을 보존했다. 관찰12회/성공 기준을 줄이지 않고 최종 전체4회를 다시 완료했다. 자동 검토가 관찰 횟수 축소 제안을 거절했으므로 그 변경은 적용하지 않았다. source-preserving 재구성이며 원본 확보/동일성 성공이나 공용·운영 발행으로 합산하지 않는다.
