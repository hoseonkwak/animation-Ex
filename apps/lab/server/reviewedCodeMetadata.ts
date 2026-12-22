import policies from './reviewedSelfHostingPolicies.json'
import policiesV2 from './reviewedSelfHostingPoliciesV2.json'
import tooltip from './reviewedTooltip.json'
import reconstructionMetadata from './reviewedReconstructionMetadata.json'
import type { CodeClassification } from '../src/shared/codeClassification'

// Manual code/semantic review of these exact source graphs; never inferred from a Pen ID.
const reviewed: Record<string, [string, string, string, string]> = {
  [tooltip.slug]: [
    tooltip.sourceSignature,
    '첫 호버에만 지연을 주는 CSS 버튼 툴팁',
    'button',
    '버튼',
  ],
  'pen-01m9csrj51vwbfcrdcbgz6tdyg': [
    '838102e13d0dab1fb785e19a4399a25b518c99dea34e7316eb263cd8bed50308',
    '확대·축소와 드래그로 움직이는 그림',
    'image',
    '이미지',
  ],
  'pen-01m9csqy4r7fsmae7jv0c7t55w': [
    '1ac11291d6be4eff116e290138d874aa4c451f56c39adf2535c35fa65c336c0f',
    '다이어그램 소식을 전하는 메일 레이아웃',
    'text',
    '텍스트',
  ],
  'pen-01m9csqxknpbxktf9hxhrn443e': [
    'c8a3237714623dfdaa40968595adc674d23a7ecf8f4d399c3e48e8ed4221288c',
    'Sora 폰트 월간 리포트 메일',
    'dashboard',
    '대시보드',
  ],
  'pen-01m9csrz5c5mwr0vp6hbynz57y': [
    'c79605ed771007975e67c262439671d772aca56d9d08347e3a730cc0254e19ee',
    '물결 모양의 CSS 구분선',
    'graphics',
    '그래픽·아트',
  ],
  'pen-01m9csryhmtz55gf60q6100zbt': [
    '4c70df4f888a4aa458498c0f7e7ffb5355cb2da3888a491a9e8e3d9195a2972c',
    '지그재그 모양의 CSS 구분선',
    'graphics',
    '그래픽·아트',
  ],
  'pen-01m9csrps5f6msg4n6tjr0yhyq': [
    '375b10a4e70819daa4d55c3802f97f7beae4fbfb9516f332e9fa7888ca3748da',
    '긴 제목의 카드 타이포그래피',
    'card',
    '카드',
  ],
  'pen-01m9csrbs2yan7wgg9qq6a8vk0': [
    '4d945771fd642a8db493ede6440fbb1dbbf89afa8a255bd612eeccbdb191221e',
    '세 가지 CSS 배치 방식의 좌우 이동',
    'graphics',
    '그래픽·아트',
  ],
  'pen-01m9csrb80xcptz0wg6688h5yy': [
    'dbc5ea5b4d5a353f7433245ee909ab3f4fb6486d67e38f44c346480b18330a04',
    'CSS 레이어 우선순위 비교',
    'graphics',
    '그래픽·아트',
  ],
  'pen-01m9csr443k2r3armtkgm2mgw6': [
    '800b715e4112719a92394556c72da7729b609de4ef50e9544e006c305580cd55',
    'HTML marquee 텍스트 흐름',
    'text',
    '텍스트',
  ],
  'pen-01m9csr3jx9ag1bx6was58fc09': [
    '4e47bd78172a03379d5d00f98007863a0dc51e60d918677d89b00f038122d313',
    '숫자 입력 합산',
    'form',
    '폼',
  ],
  'pen-01m9csqzsbjncvj00fwp8bgx28': [
    'fabe6a32fdefc4052b3e97ca131e300e081a04464bb136bf77c1fbfdc026577c',
    '원뿔형 그라디언트 테두리',
    'graphics',
    '그래픽·아트',
  ],
  'pen-01m9csqz7srag6njw6f1t477s7': [
    '9a217c0f1cd2b0bd4b3eec7f4c6eb8878b8d9ca4e15fdc50a964e005f7b8502d',
    '긴 색상 경로의 원뿔형 그라디언트',
    'background',
    '배경',
  ],
  'pen-01m9csqt3fv2meyyedxd2q4mr7': [
    '1bebbe7cdecd2159e224c372ad6effcc54ee56dae889ba9faa29e33b4167adfd',
    '라벨로 연결하는 Shadow DOM 입력',
    'form',
    '폼',
  ],
  'pen-01m9csqrrcdf0vr9r9cymhk4k9': [
    'f8d23718e9591e9476cdfe49a05b69f0375f45fd6754dc518d578a25adfb5233',
    '화면 너비에 따라 바뀌는 OKLCH 배경',
    'background',
    '배경',
  ],
}

export function applyReviewedCodeMetadata(
  classification: CodeClassification,
  target: { slug: string; canonicalUrl: string; sourceSignature?: string | undefined },
): CodeClassification {
  const item = reviewed[target.slug]
  if (
    !item ||
    item[0] !== target.sourceSignature ||
    (
      { ...policies, ...policiesV2, [tooltip.slug]: tooltip.canonicalUrl } as Record<string, string>
    )[target.slug] !== target.canonicalUrl
  )
    return classification
  const [, title, section, label] = item
  return {
    ...classification,
    basis: 'source-bound-reviewed-code',
    section,
    unresolvedReason: null,
    suggestedTitle: title,
    tags: [
      ...classification.tags.filter((t) => t.axis !== 'section'),
      {
        axis: 'section',
        key: section,
        label,
        evidence: 'D087-exact-source-code-and-semantic-review',
      },
    ],
  }
}

export function applyReviewedReconstructionMetadata(
  classification: CodeClassification,
  target: { slug: string; canonicalUrl: string; version: string },
): CodeClassification {
  const entry = (
    reconstructionMetadata as Record<
      string,
      {
        canonicalUrl: string
        version: string
        title: string
        section: string
        label: string
        sourceSignature: string
      }
    >
  )[target.slug]
  if (!entry || entry.canonicalUrl !== target.canonicalUrl || entry.version !== target.version)
    return classification
  return {
    ...classification,
    basis: 'source-bound-reviewed-code',
    suggestedTitle: entry.title,
    section: entry.section,
    unresolvedReason: null,
    tags: [
      ...classification.tags.filter((t) => t.axis !== 'section'),
      {
        axis: 'section',
        key: entry.section,
        label: entry.label,
        evidence: 'D087-exact-reconstructed-version-and-semantic-review',
      },
    ],
  }
}
