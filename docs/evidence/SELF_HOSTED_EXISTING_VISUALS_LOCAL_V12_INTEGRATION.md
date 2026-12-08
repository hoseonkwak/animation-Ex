# 이미지 패널 확대와 컬러 돋보기 2개

LOCAL_V12_PLAN 동결2개는 같은 frozen prepareLocalExistingVisualsV3 계약이다. prepare/verify-visuals-local-v12.mjs, 별도 stage `.wrangler/local-visuals-v12-stage`를 사용하며 공용 pipeline/catalog/release는 수정하지 않았다.

외부 Unsplash/Flickr 사진을 요청하거나 복사하지 않았다. 기존 semantic-role-svg-v1이 생성하는 자체 CC0 샘플 풍경으로 대체하고 original source code의 실제 인터랙션을 유지했다. 원본 사진 복구·시각 동일성으로 집계하지 않는다. 샘플 생성 명세/경로/해시는 실제 포장과 결합된다.

4개 패널은 원래 CSS flex/hover 확장, active 이미지 높이100%와 다른 패널 축소를 그대로 유지한다. 실제 trusted hover로 active 패널 폭이1.4배 이상 커지고 다른 패널은 작아지며 원래 이미지 높이 전환이 완료되는지 검사했다. leave 후 원래 폭으로 돌아온다. 각 샘플 이미지 naturalWidth/complete와 모든 패널 rect도 검사했다. active 패널의 이미지는 원래처럼 캡션까지 확장되고 좁아진 inactive 캡션은 원래 overflow:hidden 구조 안에 있다. 추가로 내용/DOM을 숨기는 수선을 하지 않았다.

컬러 돋보기는 원본 native mousemove/leave, grayscale 전환, background-position 좌표 계산을 유지한다. 샘플 naturalWidth600px를 PC에서600px 그대로 표시하면 원래 ratio가1이 되어 실제 확대가 없는 문제를 native 검사로 발견했다. 표시폭을 최대480px/모바일 viewport-32px로 제한해 실제 ratio>1인 돋보기를 만들었다. 원본 로직을 가짜 transform으로 대체하지 않았다. 첫 trusted pointer로 grayscale/컬러 렌즈가 켜지고, 두 번째 포인터로 렌즈 좌표와 실제 background-position이 바뀌며 leave 뒤 숨겨진다. 이미지와 활성250px 렌즈가 두 viewport 안에 실제 들어온다.

BEHAVIOR8/8은1280×800/390×844 각 독립 재시작2회다. sandbox allow-scripts, exact stage origin GET/HEAD 외 요청0·errors0을 유지하고 실제 PNG 차이도 확인했다. FINAL_AUDIT은 sourceSignature/version/artifactSha256, 포장11파일·16PNG SHA를 재대조했다. 모바일 두 장도 직접 검토했다. 운영 공개 성공은 parent 공통 gate 이후 별도 판단한다.

버전: image panels d0a99a9887b02b6bc5fa, magnifier2b1a5acbf1b1fbbbf8ca. 원본 제작자·라이선스와 top-level D-080/not-verified/sourceCanonicalUrl을 유지했다.
