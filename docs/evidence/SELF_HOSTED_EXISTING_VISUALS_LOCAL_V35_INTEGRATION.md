# 시각 예제 LOCAL V35 통합

동결 PLAN1행을 plain prepareLocalExistingVisualsV3에 전달한다. 연필이 연필을 그리는 원래 SVG의5개 경로(납/아래팁/위팁/윤곽/능선), 같은cubic·offset, 그림자추적/채움·회전/퇴장/반복을 유지했다. 옛 제한MorphSVG/DrawSVG/기타JS는 통째로 제외하고 별도 공식GSAP3.15 core/MorphSVG/DrawSVG/MotionPath를 저장했다. 같은path를 getRawPath/transformRawPath/rawPathToString으로 옮기며 getProperty/globalTimeline 공개API로 private transform와 globalTimeScale만 대체했다. 속도1.2배/원래11.453초 타임라인과 SVG그림을 바꾸지 않았다.

실제 시계로 각뷰×재시작2회,54표본/전체반복 이상을 관찰해 원래5개 DrawSVG dash진행, 연필 x/y, 그림자 같은좌표, 채움·회전, iteration증가를 확인했다. 원래SVG 안 장식연필 퇴장만 source/artifact/indexHTML-bound clipReview로 기록했고 추가clipping은 없다. 4/4, 오류·외부0,8파일/8실제PNG SHA감사·lint통과. 원본화면 동일성 미검증 재구성이다. 공용게이트/운영성공과 로컬준비는 구분한다.
