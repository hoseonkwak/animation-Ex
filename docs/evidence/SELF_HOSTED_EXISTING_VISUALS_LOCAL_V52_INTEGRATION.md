# 시각 예제 LOCAL V52 통합 — 동일 문서 SVG fragment 전환

동결 PLAN1행을 plain `prepareLocalExistingVisualsV3({root,stage,plans})`에 전달한다. V46의SVGpattern1행만새버전으로교체한다. V46/44는수정하지않았다.

현재실행폴더와정확히일치하는base태그1개를검사한뒤제거하고초기location.hash/원래href=#slide-*를사용한다. base주소·태그개수가다르면명시오류다. 원래SVGpattern/path·blur/이동·:target CSS·샘플이미지는유지하며문서URL을index.html로변경하는링크를사용하지않는다. 실행정책/CSP는변경하지않는다.

2뷰×재시작2회각각에서 실제index.html진입과폴더/진입을둘다검사했다(총8entry사례). 각진입후실제native2→1→2에서URL경로불변/fragment만변경, documentGET1회유지, performance.timeOrigin과독립document nonce불변으로문서재로드없음을확인했다. :target배경과두전경의opacity/blur0/identitytransform·두버튼/전경경계도검증했다. 실제SVGpattern PNG차이>5%/밝은픽셀>30%로단순버튼글자변화만으로통과하지않게했다.

처음테스트서버가폴더의빈마지막path를index.html로해석하지못한404는HISTORY에남겼고서버만수선하여양진입을새로전부실행했다. 최종4/4행(8entry)·오류외부0,7파일/폴더8PNG+index8PNG SHA감사·lint통과. 원본화면동일성미검증재구성이다.
