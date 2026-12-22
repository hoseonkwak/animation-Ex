import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { sendSignedJson, submitCandidateBatches } from './client.ts'
import { inspectForem } from './forem.ts'
import { fetchArchiveFeed } from './archive.ts'
import { CollectionStoppedError, robotsAllows } from './policy.ts'
import { getEditorialSource, type EditorialSourceId } from './editorial-sources.ts'
import {
  parseEditorialFeed,
  devScanPlan,
  nextArchivePage,
  editorialHash,
  parseEditorialArticle,
  selectEditorialArticles,
  buildEditorialCandidates,
  advanceEditorialCheckpoint,
  fetchEditorialDocument,
  validateEditorialCheckpoint,
  priorityWindow,
  type EditorialArticle,
  type EditorialFeedArticle,
  type EditorialCheckpoint,
} from './editorial.ts'
const args = process.argv.slice(2),
  root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  apiBase = process.env.INGESTION_API_URL ?? '',
  credentials = {
    keyId: process.env.INGESTION_KEY_ID ?? '',
    secret: process.env.INGESTION_HMAC_SECRET ?? '',
  }
async function fixture() {
  const feed = await parseEditorialFeed(
      await readFile(path.join(root, 'fixtures/editorial.xml'), 'utf8'),
      'codepenblog',
    ),
    r = await buildEditorialCandidates(
      'codepenblog',
      feed.map((a) => parseEditorialArticle(a)),
    )
  if (feed.length !== 2 || r.items.length !== 2) throw Error('EDITORIAL_FIXTURE_INVALID')
}
async function run() {
  const allowed = new Set([
    '--source',
    '--fixture',
    '--preflight-live',
    '--live',
    '--scheduled',
    '--remote-checkpoint',
  ])
  for (let i = 0; i < args.length; i++) {
    if (!allowed.has(args[i]!)) throw Error('EDITORIAL_UNKNOWN_ARGUMENT')
    if (args[i] === '--source') {
      i++
      if (!args[i]) throw Error('EDITORIAL_SOURCE_REQUIRED')
    }
  }
  if (
    new Set(args.filter((a) => a.startsWith('--'))).size !==
    args.filter((a) => a.startsWith('--')).length
  )
    throw Error('EDITORIAL_DUPLICATE_ARGUMENT')
  const requestedSource = args.indexOf('--source')
  if (requestedSource >= 0) getEditorialSource(args[requestedSource + 1]!)
  await fixture()
  const live = args.includes('--live'),
    preflight = args.includes('--preflight-live')
  if ((live && preflight) || (args.includes('--fixture') && (live || preflight)))
    throw Error('EDITORIAL_MODE_CONFLICT')
  if (args.includes('--scheduled') && !live) throw Error('EDITORIAL_SCHEDULE_REQUIRES_LIVE')
  if (!live && !preflight) {
    process.stdout.write('Editorial fixture passed\n')
    return
  }
  const at = args.indexOf('--source')
  if (at < 0) throw Error('EDITORIAL_SOURCE_REQUIRED')
  const source = getEditorialSource(args[at + 1]!),
    id: EditorialSourceId = source.id
  if (source.automationDisabledReason)
    throw new CollectionStoppedError(
      'SOURCE_AUTOMATION_DISABLED',
      source.id + ': ' + source.automationDisabledReason,
    )
  if (live && (!apiBase || !credentials.keyId || !credentials.secret))
    throw Error('Editorial ingestion credentials required')
  let checkpoint: EditorialCheckpoint | undefined
  if (args.includes('--remote-checkpoint')) {
    if (!apiBase || !credentials.keyId || !credentials.secret)
      throw Error('Editorial checkpoint credentials required')
    const r = await sendSignedJson<{ data: { checkpoint: EditorialCheckpoint | null } }>(
      apiBase,
      '/api/v1/ingestion/checkpoint',
      { sourceKey: 'editorial', category: source.category },
      credentials,
    )
    checkpoint = r.data.checkpoint ?? undefined
    validateEditorialCheckpoint(id, checkpoint)
  }
  const now = new Date().toISOString(),
    articles: EditorialArticle[] = [],
    failures: Array<{ url: string; code: string }> = []
  let feed: EditorialFeedArticle[], selected: EditorialFeedArticle[]
  let archivePage: number | undefined
  const plan = id === 'devto' ? devScanPlan(checkpoint) : undefined
  let emptyBodies = 0
  if (plan) {
    const scan = await inspectForem(plan.tag, plan.page)
    emptyBodies = scan.emptyBodies
    for (const { url, title, pens } of scan.articles) {
      articles.push({
        url,
        title,
        pens,
        body: '',
        fingerprint: await editorialHash(JSON.stringify([title, pens])),
      })
    }
    feed = selected = articles
  } else {
    const empty = new Set<string>(),
      robots = await fetchEditorialDocument(id, source.origin + '/robots.txt', 'robots', empty)
    if (!robotsAllows(robots, new URL(source.feedUrl).pathname))
      throw new CollectionStoppedError('ROBOTS_DISALLOWED', 'Editorial feed disallowed')
    feed = await parseEditorialFeed(
      await fetchEditorialDocument(id, source.feedUrl, 'feed', empty),
      id,
    )
    selected = selectEditorialArticles(id, feed, checkpoint, now)
    if (id === 'csstricks' && !selected.length && checkpoint && feed.length) {
      archivePage = checkpoint.archivePage ?? 3
      await new Promise((r) => setTimeout(r, 1000))
      feed = await fetchArchiveFeed(archivePage)
      selected = selectEditorialArticles(id, feed, checkpoint, now)
    }
    const discovered = new Set(feed.map((a) => a.url))
    for (const article of selected) {
      try {
        if (!robotsAllows(robots, new URL(article.url).pathname))
          throw new CollectionStoppedError('ROBOTS_DISALLOWED', 'Editorial article disallowed')
        if (source.fullContent) {
          articles.push(parseEditorialArticle(article))
          continue
        }
        await new Promise((r) => setTimeout(r, 1000))
        const html = await fetchEditorialDocument(id, article.url, 'article', discovered)
        if (!/<(?:html|article|body|main)\b/i.test(html))
          throw new CollectionStoppedError(
            'ARTICLE_STRUCTURE_CHANGED',
            'Editorial HTML structure missing',
          )
        articles.push(parseEditorialArticle(article, html))
      } catch (error) {
        const code =
          error instanceof CollectionStoppedError ? error.code : 'EDITORIAL_ARTICLE_PARSE_FAILED'
        failures.push({ url: article.url, code })
        if (
          code === 'SOURCE_RATE_LIMITED' ||
          code === 'ROBOTS_DISALLOWED' ||
          failures.length >= 5 ||
          failures.length / Math.max(1, selected.length) > 0.1
        )
          break
      }
    }
  }
  const result = await buildEditorialCandidates(id, articles, checkpoint),
    windowed = ['bramus', 'cssirl', 'smashing'].includes(id)
      ? priorityWindow(result.items)
      : undefined,
    candidates = windowed?.selected ?? result.items,
    summary = {
      sourceId: id,
      archivePage,
      ...(plan ? { tag: plan.tag, page: plan.page, emptyBodies } : {}),
      category: source.category,
      feedArticles: feed.length,
      selectedArticles: selected.length,
      examinedArticles: articles.length,
      failedArticles: failures,
      articlesSeen: articles.length,
      uniquePens: result.uniquePens,
      discoveredPens: result.discoveredPens,
      alreadyProcessedPens: result.discoveredPens - result.items.length,
      pendingPens: result.items.length,
      candidates: candidates.length,
      ...(windowed ? { priorityCount: windowed.priorityCount, deferred: windowed.deferred } : {}),
    }
  if (preflight) {
    process.stdout.write(
      JSON.stringify({ ...summary, sample: candidates.slice(0, 5) }, null, 2) + '\n',
    )
    if (failures.length) throw Error('EDITORIAL_PREFLIGHT_PARTIAL_FAILURE')
    return
  }
  const runId = `editorial-${id}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
    trigger = args.includes('--scheduled') ? 'schedule' : 'manual',
    before = checkpoint ? JSON.stringify(checkpoint) : null,
    batch = candidates.length
      ? await submitCandidateBatches(
          apiBase,
          runId,
          candidates,
          before,
          credentials,
          trigger,
          'editorial',
        )
      : (
          await sendSignedJson<{ data: Awaited<ReturnType<typeof submitCandidateBatches>> }>(
            apiBase,
            '/api/v1/ingestion/batches',
            { runId, sourceKey: 'editorial', trigger, checkpointBefore: before, items: [] },
            credentials,
          )
        ).data,
    saved = batch.items.filter((i) => i.result !== 'failed').map((i) => i.externalId),
    next = await advanceEditorialCheckpoint(id, feed, articles, checkpoint, saved, now)
  if (plan) {
    next.devScan = plan.next(articles.length, batch.failed)
    next.articleStates = []
  }
  // Full feed selection uses only saved external IDs, not per-article cursors.
  if (windowed) next.articleStates = []
  if (id === 'csstricks') {
    next.archivePage =
      archivePage && !failures.length && !batch.failed
        ? nextArchivePage(archivePage, feed, next)
        : (checkpoint?.archivePage ?? 3)
  }
  next.metrics = {
    ...(windowed ? { priorityCount: windowed.priorityCount, deferred: windowed.deferred } : {}),
    articlesSeen: articles.length,
    uniquePens: result.uniquePens,
    discoveredPens: result.discoveredPens,
    alreadyProcessedPens: result.discoveredPens - result.items.length,
    pendingPens: result.items.length,
  }
  next.failedArticles = failures
  if (!feed.length) next.zeroReason = 'EMPTY_FEED'
  else if (!selected.length) next.zeroReason = 'NO_DUE_ARTICLES'
  else if (!result.discoveredPens) next.zeroReason = 'NO_CODEPEN_LINKS'
  else if (!result.items.length) next.zeroReason = 'ALL_DUPLICATES'
  if (failures.length || batch.failed) delete next.zeroReason
  await sendSignedJson(
    apiBase,
    `/api/v1/ingestion/runs/${runId}/complete`,
    { checkpointAfter: next, sourceFailures: failures },
    credentials,
  )
  process.stdout.write(
    JSON.stringify(
      {
        runId,
        ...summary,
        ...batch,
        failed: batch.failed + failures.length,
        candidateFailed: batch.failed,
        sourceFailed: failures.length,
        metrics: {
          articlesSeen: articles.length,
          uniquePens: result.uniquePens,
          discoveredPens: result.discoveredPens,
          alreadyProcessedPens: result.discoveredPens - result.items.length,
          pendingPens: result.items.length,
        },
        checkpoint: next,
      },
      null,
      2,
    ) + '\n',
  )
  if (failures.length || batch.failed) throw Error('EDITORIAL_RUN_PARTIAL_FAILURE')
}
try {
  await run()
} catch (error) {
  process.stderr.write(
    (error instanceof CollectionStoppedError ? error.code : 'EDITORIAL_RUN_FAILED') +
      ': ' +
      (error instanceof Error ? error.message : String(error)) +
      '\n',
  )
  process.exitCode = 1
}
