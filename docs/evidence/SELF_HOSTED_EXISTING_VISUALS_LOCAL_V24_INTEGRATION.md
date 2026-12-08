# 시각 예제 LOCAL V24 통합

동결 PLAN 2행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`에 전달한다. stage/evidence는 `.wrangler/local-visuals-v24-stage`, `-evidence`다.

- Article list: 원래4개 article의 popup 확장/다른항목fade/leave숨김 CSS를 보존한다. 외부사진은 자체CC0 풍경 썸네일, 긴 본문은 샘플 문장, 미존재 prototype 링크는#로 바꿨다. 모바일 음수 margin으로 popup이 viewport를 실제 넘던 부분만 보완했고 마지막 popup도 native scroll로 볼 여유를 뒀다. native4항목 각각 hover→필요시 nativewheel→leave로 popup/문단 bounds, 다른 이미지 opacity<0.1, 기본 hidden/opacity0 복구를 확인했다.
- 8 flip cards: 원래 CSS3D 양면과4/3/2/1열·700ms 회전을 보존한다. 외부사진은 자체CC0 샘플, back은 짧은 샘플문장이다. source의1개 잘못된 style에 background-image 속성명만 복구했다. native8카드 각각 hover/leave로 앞면180/뒷면0의 실제3D 행렬과 복구를 측정하고 active back내용을 검사했다. 모바일은 원래 긴 목록이므로 native auto-scroll 후 해당 카드의 경계를 검증했다.

PC1280×800/mobile390×844 재시작2회씩8/8, 각각4/8항목 모두 실제 입력 검증. 패키지/PNG SHA 감사·오류/외부요청0·script ESLint 통과. 새로운 공통 popup/flip으로 원래 코드를 대체하지 않았다. 원본 시각 동일성 미검증 재구성이며 로컬 준비 수와 부모 공용 gate/운영 성공 수는 별개다.
