# 시각 예제 LOCAL V88 통합

plain prepareLocalExistingVisualsV3 동결1행 `bulk-01m7a561bjafm3jbwnah28gh00`, version `e4a492d81cfea0e94d30`.

자료를 실제읽어보면 원래예제는 음원플레이어가아닌 SVG레코드/곡선문자모션이다. 원래6초textPath흐름·2초stagger·초기seek5·레코드2초무한회전과곡선/원형글자배치를유지했다. 앨범사진/곡명·밴드표기·LeMurmure폰트·무관한외부공통CSS의Mori/Fraktion WOFF와전체캐시PNG/옛GSAP를통째로제외했다. 자체CC0groove/산/AFTERGLOW레코드와새샘플문구/MotionLab2026·실제Arial110px·공식GSAP3.15core/전문라이선스로표시한다. UI에도음원없는SVG모션/원래사진서체미사용을명시하고음원복구나원래밴드이미지동일성을주장하지않는다.

누락된초기startOffset을GSAP가복귀시빈속성으로기록하던브라우저오류는명시적0%초기값으로수선했다. 최초verifier는무한GSAPtimeline이thenable인것을그대로waitForFunction에반환해끝나지않았고,boolean조건으로수정했다. 외부infinite-stagger wrapper duration10000000004를개별6초tween으로오인한검사실패도보존하고실제해당textPath를대상으로하는내부tween을읽어6초임을확인했다. sourceclock/seek를검증기에서조작하지않는다.

PC1280×800/mobile390×844 각 독립2회4/4에서32실시간표본(7초이상),3개offset0–100/각20이상고유상태/세경로모두wrap·100/3위상간격/실제image회전transform·전체레코드/밴드/notice·native resize·실제PNG변화를확인했다. 원래SVG곡선이viewport밖으로나가문구가입퇴장하는부분은별도의source/artifact-bound의도클립증거로기록한다. 실제PC/mobile PNG에서새레코드/글자흐름을확인했다.

6실행파일·8PNG·자체2파일·과거실패2개SHA감사, 재포장4artifact동일, prep/verify lint통과, JS/리소스/외부요청/경고0. 원본시각동일성미검증재구성이며공용발행과별도다.
