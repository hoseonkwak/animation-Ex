import { IngestionParseError, normalizeCodePenUrl } from './normalize.ts'
import { suggestTags } from './tags.ts'
import type { IngestionCandidate, NormalizedPen } from './types.ts'

export interface SparkPen extends NormalizedPen {
  title: string
  description: string
}

export interface SparkIssue {
  id: string
  url: string
  title: string
  pens: SparkPen[]
}

export interface SparkDiscoveryMetrics {
  issuesSeen: number
  previouslyCompletedIssues: number
  discoveredPens: number
  alreadyProcessedPens: number
  pendingPens: number
}

export interface SparkCheckpoint {
  category: 'CodePen/Spark'
  completedIssueIds: string[]
  processedExternalIds: string[]
  lastIssueId: string | null
  /** 이번 실행의 등록 전 발견·중복·대상 수. 공개 예제 수나 등록 후 잔여 수가 아니다. */
  metrics?: SparkDiscoveryMetrics
  zeroReason?: 'NO_NEW_ISSUES' | 'NO_MOTION_PENS' | 'ALL_DUPLICATES' | 'NO_UNSEEN_PENS'
}

export interface SparkDiscoveryResult extends SparkDiscoveryMetrics {
  items: IngestionCandidate[]
  /** 이전 checkpoint에서 완료하지 않은 호. 완료호의 새 Pen도 items에 포함한다. */
  issueIds: string[]
}

function content(xml: string, tag: string): string {
  const value = xml.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'))?.[1] ?? ''
  return value
    .trim()
    .replace(/^<!\[CDATA\[|\]\]>$/g, '')
    .trim()
}

function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#(?:39|x27);/gi, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function assertIssuePens(issue: SparkIssue): void {
  if (!issue.pens.length) {
    throw new IngestionParseError(
      'SPARK_ISSUE_STRUCTURE_CHANGED',
      `Spark ${issue.id}호에서 소개 Pen을 찾지 못했습니다.`,
    )
  }
}

function externalId(issueId: string, pen: SparkPen): string {
  return `spark:${issueId}:${pen.creatorSlug.replaceAll('/', '~')}:${pen.penId}`
}

export function parseSparkFeed(xml: string): SparkIssue[] {
  const issues: SparkIssue[] = []
  for (const item of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    const body = item[1] ?? ''
    const url = content(body, 'link')
    const id = url.match(/^https:\/\/codepen\.io\/spark\/(\d+)\/?$/)?.[1]
    if (!id) continue
    const description = content(body, 'description')
    const pens = new Map<string, SparkPen>()
    // Spark의 주 예제 제목 링크만 읽는다. 본문 참고·챌린지 링크까지 확장하지 않는다.
    for (const heading of description.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi)) {
      const end = (heading.index ?? 0) + heading[0].length
      const next = description.slice(end).search(/<h3\b|<hr\b/i)
      const segment = description.slice(end, next < 0 ? undefined : end + next)
      for (const anchor of (heading[1] ?? '').matchAll(
        /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
      )) {
        let pen: NormalizedPen
        try {
          pen = normalizeCodePenUrl((anchor[1] ?? '').replace(/&amp;/g, '&'))
        } catch {
          continue
        }
        if (pens.has(pen.penKey)) continue
        const title =
          plainText(anchor[2] ?? '') || plainText(heading[1] ?? '') || `CodePen ${pen.penId}`
        pens.set(pen.penKey, { ...pen, title, description: plainText(segment) })
      }
    }
    const issue = { id, url, title: plainText(content(body, 'title')), pens: [...pens.values()] }
    assertIssuePens(issue)
    issues.push(issue)
  }
  if (!issues.length) {
    throw new IngestionParseError(
      'SPARK_FEED_STRUCTURE_CHANGED',
      'Spark 피드에서 호를 찾지 못했습니다.',
    )
  }
  return issues
}

export function buildSparkCandidates(
  issues: readonly SparkIssue[],
  checkpoint?: SparkCheckpoint,
): SparkDiscoveryResult {
  const completed = new Set(checkpoint?.completedIssueIds ?? [])
  const processed = new Set(checkpoint?.processedExternalIds ?? [])
  const issueIds: string[] = []
  const items: IngestionCandidate[] = []
  const seen = new Set<string>()
  const seenIssues = new Set<string>()
  let previouslyCompletedIssues = 0
  let alreadyProcessedPens = 0
  for (const issue of issues) {
    assertIssuePens(issue)
    if (!seenIssues.has(issue.id)) {
      seenIssues.add(issue.id)
      if (completed.has(issue.id)) previouslyCompletedIssues++
      else issueIds.push(issue.id)
    }
    for (const pen of issue.pens) {
      const id = externalId(issue.id, pen)
      if (seen.has(id)) continue
      seen.add(id)
      if (processed.has(id)) {
        alreadyProcessedPens++
        continue
      }
      items.push({
        externalId: id,
        discoveredVia: { key: 'spark', url: issue.url, category: 'CodePen/Spark' },
        source: {
          type: 'codepen',
          url: pen.canonicalUrl,
          canonicalUrl: pen.canonicalUrl,
          creatorName: pen.creatorSlug.split('/').at(-1) ?? pen.creatorSlug,
          creatorSlug: pen.creatorSlug,
          title: pen.title,
        },
        suggestedTitleKo: pen.title,
        tags: suggestTags('CodePen/Spark', `${pen.title} ${pen.description}`).map((tag) => ({
          ...tag,
          confirmed: false,
        })),
      })
    }
  }
  return {
    items,
    issueIds,
    issuesSeen: seenIssues.size,
    previouslyCompletedIssues,
    discoveredPens: seen.size,
    alreadyProcessedPens,
    pendingPens: items.length,
  }
}

export function sparkZeroReason(
  result: SparkDiscoveryMetrics,
): SparkCheckpoint['zeroReason'] | undefined {
  if (result.pendingPens > 0) return undefined
  return result.issuesSeen === 0 ? 'NO_NEW_ISSUES' : 'NO_UNSEEN_PENS'
}

export function advanceSparkCheckpoint(
  issues: readonly SparkIssue[],
  previous: SparkCheckpoint | undefined,
  savedIds: readonly string[],
): SparkCheckpoint {
  const processed = new Set([...(previous?.processedExternalIds ?? []), ...savedIds])
  const completed = new Set(previous?.completedIssueIds ?? [])
  const idsByIssue = new Map<string, Set<string>>()
  for (const issue of issues) {
    assertIssuePens(issue)
    const ids = idsByIssue.get(issue.id) ?? new Set<string>()
    for (const pen of issue.pens) ids.add(externalId(issue.id, pen))
    idsByIssue.set(issue.id, ids)
  }
  for (const [issueId, ids] of idsByIssue) {
    if ([...ids].every((id) => processed.has(id))) completed.add(issueId)
    else completed.delete(issueId)
  }
  return {
    category: 'CodePen/Spark',
    completedIssueIds: [...completed],
    processedExternalIds: [...processed],
    lastIssueId: issues[0]?.id ?? previous?.lastIssueId ?? null,
  }
}
