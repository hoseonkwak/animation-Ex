# 코드 이전과 분류·제목 보강

기준: D-086, D-090. 새 예제는 자체 실행 공개 단계에서, 기존 예제는 `Code metadata enrichment` 작업에서 같은 분류기를 사용한다. AI API와 유료 서비스를 사용하지 않는다. `code-structure-v2`는 URL 자체·기본 Hello World·한국어 임베드 ID도 기본 제목으로 구분하며, 움직임을 설명하는 의미 있는 제목은 보존한다. 신규 공개에서 내용에 맞는 대체 제목을 만들 수 없으면 보류한다.

## 분류와 제목

- HTML의 실제 요소·역할·class/id, 제한된 자체 CSS·JS와 라이브러리 호출을 분석한다. vendor·node_modules·번들 보조 폴더와 minified 라이브러리는 분석 대상에서 제외한다. 입력은 최대 5개 파일, 파일별 앞뒤 합계 최대 131,072자로 제한하고 검사 파일·한도를 metadata에 기록한다. 모든 코드를 의미적으로 이해했다고 주장하지 않는다.
- 버튼·폼·메뉴·갤러리 등 명확한 UI 구조를 먼저 분류한다. 다른 UI 영역으로 특정되지 않는 Canvas·3D·SVG 그림과 CSS 아트는 `그래픽·아트`로 분류한다. 근거가 부족하면 `INSUFFICIENT_CODE_STRUCTURE`로 남긴다.
- 기술·트리거·일부 모션·기법 태그를 기존 Explore 필터에 연결한다. 태그는 `source=inferred, confirmed=0, confidence=0.9`이며 근거를 `candidates.metadata_json.codeClassification`에 보관한다. 시각 검증 성공이나 Hero 확정을 의미하지 않는다.
- 일반 기본 제목만 교체한다. 실제 문서에 의미 있는 제목이 있으면 우선하고, 없으면 확인 가능한 대상·기술·움직임으로 제목을 구성한다. 기존 원본 제목은 보존하며 다른 의미 있는 제목과 관리자/확정 영역 태그는 보호한다.
- 기존 공개 예제의 코드, 공개 여부, 실행 검증 플래그와 공개 날짜는 바꾸지 않는다. 분류 추가로 전체 예제 수가 늘지 않는다. 홈 대표 카테고리 합계와 필터 조회는 같은 `entry_tags`를 사용한다.

## 자동 적용과 복구

새 예제는 `publishSelfHosting`의 배포 바이트 검증 뒤 같은 D1 transaction에서 적용한다. 기존 공개분은 CI 배포 후와 매일 **12:27 KST**의 `Code metadata enrichment`에서 보강한다. 이미 처리한 classifier/코드 버전은 대기열에서 제외한다. 자체 코드 미확보, 전환 lease/ready 상태, 공개 중지와 삭제 항목은 수정하지 않는다.

v2는 기본 제목 판정만 바꾸므로 같은 코드 버전의 v1 구조 분류와 의미 있는 제목은 그대로 유효하다. v1의 기본 제목 항목 또는 코드 버전이 바뀐 항목만 다시 보강한다. 분류 버전 숫자를 올리려고 전체 공개 예제를 재작성하지 않는다. 이미 v2로 보강된 항목도 그대로 보존한다.

```bash
# apps/lab. 기존 서명 인증 환경변수가 필요하다.
# 대기열 확인만 수행
node --experimental-transform-types scripts/enrich-code-metadata.mjs --limit 3500
# 기존 공개 자체 코드의 분류·제목 보강
node --experimental-transform-types scripts/enrich-code-metadata.mjs --apply --limit 3500
```

운영 API 출처를 고정하며 인증값을 출력하지 않는다. 무료 사용량 보호나 401/403/429에서 중단한다. 항목 실패는 slug와 코드만 `.wrangler/code-metadata/report.json`에 기록하고 CI를 실패 처리한다. 보고서에는 처리·변경·기본 제목 교체·판정 불가 수를 나눈다. `sections`는 코드의 **추론 결과 분포**이며 관리자 태그 보호 후 실제 홈 카테고리 증가량과 다를 수 있다. 작업 전후 공개 Discovery API로 실제 미분류/카테고리 합계를 대조한다.

분류 규칙이 의미 있게 바뀌면 `codeClassificationVersion`을 올려 기존 코드에도 재적용한다. 관리자 수정과 동시 실행은 version/metadata/title CAS로 보호하고 실패를 성공으로 기록하지 않는다.

## 검증

- 코드 분류 fixture: 폼 안 SVG, 여러 이미지, 메뉴, CSS 로더, 글자·3D, vendor/주석 제외, 기본 제목 ID와 의미 있는 제목 구분.
- D1 계약: 제목/원본 보존, 필터 조회, 그래픽·아트 집계와 합계, 관리자 태그, 재실행 멱등성, 공개 중지·동시 변경 보호.
- 필터 패널: viewport 높이를 넘으면 내부 스크롤하며 키보드로 마지막 필터에 접근한다. 기본 최대 높이는 `100dvh - 108px`이다.
