# 시각 예제 독립 저작 FACE V47 통합

동결 PLAN1행을 기존 `prepareAuthoredReconstructions({root,stage,plans})`에 전달한다. stage/evidence는 `.wrangler/visuals-authored-face-v47-stage`, `-evidence`다. 기존 source-preserving plainv3 대신 **authored** 패키지다.

원래라이브러리두개가기존수집기록에서404이며JSON은이번단1회확인에서도403이었다(PLAN의URL/상태/시각/SHA, 재요청없음). 원래그림과Lottie/API를복구하지못했으므로원래동작동일성이나원본코드확보성공으로세지않는다. 확보된컨트롤러에서확인한2축정규화포인터/4500ms자동blink/300px하단얼굴·peach배경역할을근거로, 원래코드·데이터를복사하지않고새SVG인물·눈/머리/얼굴parallax·360ms깜빡/직접깜빡버튼을독립작성했다. 실존인물/원래캐릭터의외형일치주장은없다.

실제native두포인터위치에서pupil/head/face가상응하는x/y로이동, 실제4500ms자동blink로눈높이<8px→>18px복귀, native버튼에서도같은닫힘·복귀와모든그림/버튼경계를검증했다. 초기중복SVG/CSS회전중심으로눈방향이왜곡된실패를수선했고, 짧은고정70ms검사의불안정성은실제보이는닫힘구간을가진360ms디자인과실제눈기하대기로수선했다. 모든초기실패는REPAIR_HISTORY에보존했다. 타이머seek/내부blink호출은하지않았다.

PC1280×800/mobile390×844 각재시작2회4/4,3새소스/5패키지파일/일반8PNG+실제blink8PNG SHA감사·lint·오류외부0. 새저작수로분리하며공용gate/운영공개성과와로컬준비를구분한다.
