# 시각 예제 LOCAL V38 통합

동결PLAN2행을 plain prepareLocalExistingVisualsV3에 전달한다. 원래CSS/HTML 효과와 반응형을 보존하고 외부사진을 자체CC0풍경샘플, 외부폰트/reset을 시스템글꼴/로컬기본값으로 바꿨다.

- 정보사진카드: 원래hover에서20px정보점2개가100px crop사진으로 확장/좌우이동/설명 fade-in되며 leave하면 원복한다. 실제3개IMG모두같은샘플로load되고 카드/정보사진/문구가 화면안에 있는지 확인했다. ionicon의 단순+를 같은 문자로 옮겼고 참고제작자링크는 유지했다.
- 두패널슬라이드: 각패널 제목의 nativehover로 panel/content실제transform변화/배경 veil0/황색제목·테두리1, iframe밖으로 native포인터를 옮겨 원래leave복귀를 확인했다. PC가로/모바일세로 배치와 두활성제목·hitpoint경계를 측정했다. 원래120%트랙과 .panels overflow:hidden만 source/artifact/indexHTML-bound clipReview에 한정했다. 원래fullframe panel이1,1을계속점유하여첫probeleave가성립하지않은 실패는 HISTORY에 남기고 입력을 실제영역밖으로 옮겼다. 코드의 hover동작을 바꿔 검사를피하지 않았다.

2뷰×재시작2회 총8/8,9파일/16실제PNG SHA감사·scriptlint·오류외부0. 원본화면 동일성 미검증 재구성이며 공용게이트/운영공개성과와 구분한다.
