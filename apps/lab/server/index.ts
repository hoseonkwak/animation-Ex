import {
  claimSelfHosting,
  reportSelfHosting,
  publishSelfHosting,
  bootstrapSelfHosting,
} from './selfHosting'
import { catalogMetrics } from './catalogMetrics'
import { libraryApi } from './library'
import { listReadySelfHosting, readSelfHostingSummary } from './selfHostingStatus'
import { applyReviewedTemplateDisposition } from './reviewedTemplate'
import { actorIdentityHash, AdminApiError, AdminRepository } from './admin'
import {
  authenticateAdminRequest,
  beginGitHubOAuth,
  clearAdminSessionCookie,
  clearOAuthStateCookie,
  completeGitHubOAuth,
} from './auth'
import { ApiInputError, ExamplesRepository, parseExampleFilters } from './examples'
import {
  authenticateIngestion,
  completeIngestionRun,
  handleIngestionBatch,
  IngestionApiError,
  readIngestionCheckpoint,
} from './ingestion'
import { acceptSubmission, PublicRepository, SubmissionError } from './public'
import { readUsageStatus, storeUsageSnapshot } from './operations'
import { recordWorkflowFailure } from './workflowFailure'
import { findReadyPracticeKit } from './practice'
import { acceptExampleReport, ExampleReportError, ExampleReportsRepository } from './exampleReports'
import { loadCandidateTriage } from './triage'
import { listSubmissions } from './submissions'
import { serveInternalPreview } from './internalPreview'
import { enrichPublishedCodeMetadata, listCodeMetadataQueue } from './codeMetadata'
import {
  readAutoPublicationStatus,
  rollbackAutoPublicationBatch,
  setAutoPublicationPaused,
} from './autoPublication'

interface Env {
  ASSETS: Fetcher
  DB: D1Database
  GOOGLE_CLIENT_ID?: string
  ADMIN_GITHUB_USER_ID?: string
  ADMIN_SESSION_SECRET?: string
  GITHUB_CLIENT_ID?: string
  GITHUB_CLIENT_SECRET?: string
  LOCAL_ADMIN_SIMULATION?: string
  INGESTION_KEY_ID?: string
  INGESTION_HMAC_SECRET?: string
  TURNSTILE_SECRET_KEY?: string
  APP_ENVIRONMENT?: 'local' | 'preview' | 'production'
  INGESTION_PAUSED?: string
}

type RequestHandler = (request: Request, env: Env, requestId: string) => Promise<Response>

function withErrorBoundary(handler: RequestHandler) {
  return async (request: Request, env: Env): Promise<Response> => {
    const requestId = crypto.randomUUID()
    try {
      return await handler(request, env, requestId)
    } catch (error) {
      const url = new URL(request.url)
      console.error({
        event: 'request_error',
        requestId,
        method: request.method,
        path: url.pathname,
        environment: env.APP_ENVIRONMENT ?? 'local',
        errorName: error instanceof Error ? error.name : 'UnknownError',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      })
      return json(
        {
          error: {
            code: 'INTERNAL_ERROR',
            message: '요청을 처리하지 못했습니다.',
            requestId,
          },
        },
        { status: 500 },
      )
    }
  }
}

const jsonHeaders = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
} as const

function json(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers)
  for (const [name, value] of Object.entries(jsonHeaders)) {
    if (!headers.has(name)) headers.set(name, value)
  }
  return Response.json(data, { ...init, headers })
}

export default {
  async scheduled(_event: ScheduledController, env: Env) {
    await catalogMetrics(env.DB)
  },
  fetch: withErrorBoundary(async (request, env, requestId): Promise<Response> => {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/runtime/'))
      return serveInternalPreview(request, env.DB, env.ASSETS)

    if (
      url.pathname.startsWith('/api/v1/') &&
      ['frame', 'iframe'].includes(request.headers.get('Sec-Fetch-Dest') ?? '')
    ) {
      return json(
        { error: { code: 'FRAME_NAVIGATION_FORBIDDEN', requestId } },
        {
          status: 403,
          headers: {
            'X-Frame-Options': 'DENY',
            'Content-Security-Policy': "frame-ancestors 'none'; default-src 'none'",
          },
        },
      )
    }

    if (url.pathname === '/api/v1/library' || url.pathname.startsWith('/api/v1/library/')) {
      return libraryApi(request, env, requestId)
    }
    if (request.method === 'GET' && url.pathname === '/api/v1/health') {
      return json({ data: { service: 'kwak-motion-lab', status: 'ok' }, meta: { requestId } })
    }

    if (url.pathname.startsWith('/api/v1/auth/')) {
      try {
        if (request.method === 'GET' && url.pathname === '/api/v1/auth/session') {
          try {
            const identity = await authenticateAdminRequest(request, env)
            return json({
              data: { authenticated: true, provider: identity.provider },
              meta: { requestId },
            })
          } catch (error) {
            if (error instanceof AdminApiError && (error.status === 401 || error.status === 403)) {
              return json({ data: { authenticated: false }, meta: { requestId } })
            }
            throw error
          }
        }
        if (request.method === 'GET' && url.pathname === '/api/v1/auth/github/start') {
          return beginGitHubOAuth(request, env)
        }
        if (request.method === 'GET' && url.pathname === '/api/v1/auth/github/callback') {
          try {
            const result = await completeGitHubOAuth(request, env)
            const headers = new Headers({
              'Cache-Control': 'no-store',
              Location: `${url.origin}/admin/review`,
            })
            headers.append('Set-Cookie', result.sessionCookie)
            headers.append('Set-Cookie', clearOAuthStateCookie())
            return new Response(null, { status: 302, headers })
          } catch (error) {
            if (error instanceof AdminApiError) {
              const reason = error.status === 403 ? 'forbidden' : 'failed'
              const headers = new Headers({
                'Cache-Control': 'no-store',
                Location: `${url.origin}/admin/review?auth=${reason}`,
              })
              headers.append('Set-Cookie', clearOAuthStateCookie())
              return new Response(null, { status: 302, headers })
            }
            throw error
          }
        }
        if (request.method === 'POST' && url.pathname === '/api/v1/auth/logout') {
          assertSameOrigin(request, url)
          return json(
            { data: { authenticated: false }, meta: { requestId } },
            { headers: { 'Set-Cookie': clearAdminSessionCookie() } },
          )
        }
      } catch (error) {
        if (error instanceof AdminApiError) {
          return json(
            { error: { code: error.code, message: error.message, requestId } },
            { status: error.status },
          )
        }
        throw error
      }
    }

    if (request.method === 'GET' && url.pathname === '/api/v1/discovery') {
      const { data, cacheStatus, maxAge } = await discoveryData(url, env)
      return json(
        { data, meta: { requestId } },
        {
          headers: {
            'cache-control': `public, max-age=${maxAge}`,
            'x-discovery-cache': cacheStatus,
          },
        },
      )
    }

    if (request.method === 'POST' && url.pathname === '/api/v1/submissions') {
      try {
        await acceptSubmission(request, env.DB, {
          ...(env.TURNSTILE_SECRET_KEY ? { secret: env.TURNSTILE_SECRET_KEY } : {}),
          localSimulation:
            env.LOCAL_ADMIN_SIMULATION === 'true' &&
            (url.hostname === 'localhost' || url.hostname === '127.0.0.1'),
        })
        return json({ data: { received: true }, meta: { requestId } }, { status: 202 })
      } catch (error) {
        if (error instanceof SubmissionError) {
          return json(
            {
              error: { code: error.code, message: error.message, fields: error.fields, requestId },
            },
            { status: error.status },
          )
        }
        throw error
      }
    }

    const reportMatch = url.pathname.match(/^\/api\/v1\/examples\/([a-z0-9-]+)\/reports$/)
    if (request.method === 'POST' && reportMatch) {
      try {
        await acceptExampleReport(request, env.DB, reportMatch[1]!, {
          ...(env.TURNSTILE_SECRET_KEY ? { secret: env.TURNSTILE_SECRET_KEY } : {}),
          localSimulation:
            env.LOCAL_ADMIN_SIMULATION === 'true' &&
            (url.hostname === 'localhost' || url.hostname === '127.0.0.1'),
        })
        return json({ data: { received: true }, meta: { requestId } }, { status: 202 })
      } catch (error) {
        if (error instanceof ExampleReportError) {
          return json(
            { error: { code: error.code, message: error.message, requestId } },
            { status: error.status },
          )
        }
        throw error
      }
    }

    if (request.method === 'GET' && url.pathname === '/sitemap.xml') {
      const slugs = await new PublicRepository(env.DB).sitemapSlugs()
      const paths = [
        '/',
        '/explore',
        '/sections',
        '/about',
        ...slugs.sections.map((slug) => `/sections/${slug}`),
        ...slugs.examples.map((slug) => `/examples/${slug}`),
      ]
      const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((path) => `<url><loc>${url.origin}${path}</loc></url>`).join('')}</urlset>`
      return new Response(body, {
        headers: {
          'content-type': 'application/xml; charset=utf-8',
          'cache-control': 'public, max-age=3600',
        },
      })
    }

    if (request.method === 'GET' && url.pathname === '/robots.txt') {
      const preview = env.APP_ENVIRONMENT === 'preview'
      return new Response(
        preview
          ? 'User-agent: *\nDisallow: /\n'
          : `User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${url.origin}/sitemap.xml\n`,
        {
          headers: {
            'content-type': 'text/plain; charset=utf-8',
            ...(preview ? { 'x-robots-tag': 'noindex, nofollow' } : {}),
          },
        },
      )
    }

    if (request.method === 'GET' && url.pathname === '/api/v1/examples') {
      try {
        const filters = parseExampleFilters(url)
        const data = await new ExamplesRepository(env.DB).list(filters)
        return json(
          { data, meta: { requestId } },
          { headers: { 'cache-control': 'public, max-age=60' } },
        )
      } catch (error) {
        if (error instanceof ApiInputError) {
          return json(
            {
              error: { code: error.code, message: error.message, fields: error.fields, requestId },
            },
            { status: 400 },
          )
        }
        throw error
      }
    }

    const practiceKitMatch = url.pathname.match(/^\/api\/v1\/examples\/([a-z0-9-]+)\/practice-kit$/)
    if (request.method === 'GET' && practiceKitMatch) {
      const kit = await findReadyPracticeKit(env.DB, practiceKitMatch[1]!)
      if (kit) {
        return json(
          { data: kit, meta: { requestId } },
          { headers: { 'cache-control': 'public, max-age=60' } },
        )
      }
      return json({ error: { code: 'PRACTICE_KIT_NOT_FOUND', requestId } }, { status: 404 })
    }

    const exampleMatch = url.pathname.match(/^\/api\/v1\/examples\/([a-z0-9-]+)$/)
    if (request.method === 'GET' && exampleMatch) {
      const repository = new ExamplesRepository(env.DB)
      const item = await repository.findPublishedBySlug(exampleMatch[1]!)
      if (item) {
        return json(
          { data: item, meta: { requestId } },
          { headers: { 'cache-control': 'no-store' } },
        )
      }
      if ((await repository.statusBySlug(exampleMatch[1]!)) === 'unpublished') {
        return json(
          {
            error: {
              code: 'CONTENT_UNPUBLISHED',
              message: '운영 정책에 따라 공개가 중지된 예제입니다.',
              requestId,
            },
          },
          { status: 410 },
        )
      }
    }

    if (request.method === 'POST' && url.pathname.startsWith('/api/v1/ingestion/')) {
      const rawBody = await request.text()
      try {
        const ingestionRequestId = await authenticateIngestion(request, rawBody, env)
        if (url.pathname === '/api/v1/ingestion/workflow-failure') {
          return json({ data: await recordWorkflowFailure(rawBody, env.DB), meta: { requestId } })
        }
        if (url.pathname === '/api/v1/ingestion/code-metadata/queue') {
          return json({ data: await listCodeMetadataQueue(rawBody, env), meta: { requestId } })
        }
        if (url.pathname === '/api/v1/ingestion/code-metadata') {
          const usage = await readUsageStatus(env.DB)
          if (env.INGESTION_PAUSED === 'true' || usage.level === 'paused') {
            throw new IngestionApiError(
              429,
              'INGESTION_PAUSED_LIMIT',
              '무료 사용량 보호를 위해 분류 보강을 중지했습니다.',
            )
          }
          return json({
            data: await enrichPublishedCodeMetadata(rawBody, env),
            meta: { requestId },
          })
        }
        if (url.pathname.startsWith('/api/v1/ingestion/self-hosting/')) {
          const action = url.pathname.slice('/api/v1/ingestion/self-hosting/'.length)
          if (['claim', 'bootstrap', 'publish'].includes(action)) {
            const usage = await readUsageStatus(env.DB)
            if (env.INGESTION_PAUSED === 'true' || usage.level === 'paused')
              throw new IngestionApiError(
                429,
                'INGESTION_PAUSED_LIMIT',
                '무료 사용량 보호를 위해 자체 실행 처리를 중지했습니다.',
              )
          }
          if (action === 'claim')
            return json({ data: await claimSelfHosting(rawBody, env), meta: { requestId } })
          if (action === 'report')
            return json({ data: await reportSelfHosting(rawBody, env), meta: { requestId } })
          if (action === 'publish')
            return json({ data: await publishSelfHosting(rawBody, env), meta: { requestId } })
          if (action === 'bootstrap')
            return json({ data: await bootstrapSelfHosting(rawBody, env), meta: { requestId } })
          if (action === 'ready')
            return json({ data: await listReadySelfHosting(env.DB), meta: { requestId } })
          if (action === 'approved-disposition')
            return json({
              data: await applyReviewedTemplateDisposition(rawBody, env.DB),
              meta: { requestId },
            })
          throw new IngestionApiError(
            404,
            'SELF_HOSTING_ROUTE_NOT_FOUND',
            '자체 실행 처리 경로를 확인해주세요.',
          )
        }
        if (url.pathname === '/api/v1/ingestion/usage') {
          try {
            return json({
              data: await storeUsageSnapshot(env.DB, JSON.parse(rawBody)),
              meta: { requestId },
            })
          } catch (error) {
            if (error instanceof SyntaxError || error instanceof TypeError) {
              throw new IngestionApiError(400, 'INVALID_USAGE_SNAPSHOT', error.message)
            }
            throw error
          }
        }
        if (url.pathname === '/api/v1/ingestion/checkpoint') {
          return json({
            data: { checkpoint: await readIngestionCheckpoint(rawBody, env) },
            meta: { requestId },
          })
        }
        if (url.pathname === '/api/v1/ingestion/batches') {
          const usage = await readUsageStatus(env.DB)
          if (env.INGESTION_PAUSED === 'true' || usage.level === 'paused') {
            throw new IngestionApiError(
              429,
              'INGESTION_PAUSED_LIMIT',
              '무료 사용량 보호를 위해 수집이 일시 중지되었습니다.',
            )
          }
          const data = await handleIngestionBatch(rawBody, ingestionRequestId, env)
          return json(
            { data, meta: { requestId } },
            { headers: { 'x-ingestion-usage-level': usage.level } },
          )
        }
        const completeMatch = url.pathname.match(/^\/api\/v1\/ingestion\/runs\/([^/]+)\/complete$/)
        if (completeMatch) {
          await completeIngestionRun(rawBody, completeMatch[1]!, env)
          return json({ data: { completed: true }, meta: { requestId } })
        }
      } catch (error) {
        if (error instanceof IngestionApiError) {
          return json(
            { error: { code: error.code, message: error.message, requestId } },
            { status: error.status },
          )
        }
        throw error
      }
    }
    if (url.pathname.startsWith('/api/v1/admin/')) {
      try {
        const identity = await authenticateAdminRequest(request, env)
        if (request.method !== 'GET') assertSameOrigin(request, url)
        const actorHash = await actorIdentityHash(identity.subject, env.ADMIN_SESSION_SECRET)
        const repository = new AdminRepository(env.DB)

        if (url.pathname === '/api/v1/admin/auto-publication') {
          if (request.method === 'GET') {
            return json({ data: await readAutoPublicationStatus(env.DB), meta: { requestId } })
          }
          if (request.method === 'POST') {
            const body = (await request.json()) as { paused?: unknown }
            if (typeof body?.paused !== 'boolean') {
              throw new AdminApiError(400, 'INVALID_BODY', 'paused는 boolean이어야 합니다.')
            }
            await setAutoPublicationPaused(env.DB, body.paused)
            return json({ data: await readAutoPublicationStatus(env.DB), meta: { requestId } })
          }
        }
        const autoRollback = url.pathname.match(
          /^\/api\/v1\/admin\/auto-publication\/batches\/([^/]+)\/rollback$/,
        )
        if (autoRollback && request.method === 'POST') {
          await rollbackAutoPublicationBatch(env.DB, autoRollback[1]!, actorHash)
          return json({ data: await readAutoPublicationStatus(env.DB), meta: { requestId } })
        }

        if (request.method === 'GET' && url.pathname === '/api/v1/admin/submissions') {
          return json({ data: await listSubmissions(env.DB, url), meta: { requestId } })
        }
        if (request.method === 'GET' && url.pathname === '/api/v1/admin/self-hosting')
          return json({ data: await readSelfHostingSummary(env.DB), meta: { requestId } })
        if (request.method === 'GET' && url.pathname === '/api/v1/admin/ingestion-runs') {
          return json({ data: await repository.ingestionRuns(), meta: { requestId } })
        }
        if (url.pathname === '/api/v1/admin/example-reports' && request.method === 'GET') {
          const status = url.searchParams.get('status') ?? 'open'
          if (status !== 'open' && status !== 'closed') {
            throw new ExampleReportError(400, 'INVALID_FILTER', '신고 상태를 확인해주세요.')
          }
          return json({
            data: await new ExampleReportsRepository(env.DB).list(status),
            meta: { requestId },
          })
        }
        const reportResolution = url.pathname.match(
          /^\/api\/v1\/admin\/example-reports\/([^/]+)\/resolve$/,
        )
        if (reportResolution && request.method === 'POST') {
          await new ExampleReportsRepository(env.DB).resolve(
            reportResolution[1]!,
            await request.json(),
            actorHash,
          )
          return json({ data: { resolved: true }, meta: { requestId } })
        }
        if (request.method === 'GET' && url.pathname === '/api/v1/admin/operations') {
          return json({
            data: {
              environment: env.APP_ENVIRONMENT ?? 'local',
              ingestionPaused: env.INGESTION_PAUSED === 'true',
              usage: await readUsageStatus(env.DB),
            },
            meta: { requestId },
          })
        }
        if (request.method === 'GET' && url.pathname === '/api/v1/admin/examples') {
          const filter = url.searchParams.get('filter') ?? 'all'
          if (
            filter !== 'all' &&
            filter !== 'unchecked' &&
            filter !== 'failed' &&
            filter !== 'hero'
          ) {
            return json(
              {
                error: { code: 'INVALID_FILTER', message: '공개 예제 점검 필터를 확인해주세요.' },
                meta: { requestId },
              },
              { status: 400 },
            )
          }
          return json({ data: await repository.publishedEntries(filter), meta: { requestId } })
        }
        if (request.method === 'GET' && url.pathname === '/api/v1/admin/candidates') {
          return json({ data: await repository.list(url), meta: { requestId } })
        }

        if (request.method === 'GET' && url.pathname === '/api/v1/admin/candidates/triage') {
          return json({ data: await loadCandidateTriage(env.DB), meta: { requestId } })
        }

        const candidateMatch = url.pathname.match(/^\/api\/v1\/admin\/candidates\/([^/]+)$/)
        if (candidateMatch && request.method === 'GET') {
          return json({ data: await repository.detail(candidateMatch[1]!), meta: { requestId } })
        }
        if (candidateMatch && request.method === 'PATCH') {
          return json({
            data: await repository.update(candidateMatch[1]!, await request.json()),
            meta: { requestId },
          })
        }

        const actionMatch = url.pathname.match(
          /^\/api\/v1\/admin\/candidates\/([^/]+)\/(preview-checks|approve|decision|reject)$/,
        )
        if (actionMatch && request.method === 'POST') {
          const [, candidateId, action] = actionMatch
          const body = await request.json()
          if (action === 'preview-checks') {
            return json({
              data: await repository.previewCheck(candidateId!, body, actorHash),
              meta: { requestId },
            })
          }
          if (action === 'approve') {
            return json(
              {
                data: await repository.approve(
                  candidateId!,
                  body,
                  request.headers.get('Idempotency-Key') ?? '',
                  actorHash,
                ),
                meta: { requestId },
              },
              { status: 201 },
            )
          }
          const decisionBody =
            action === 'reject' && body && typeof body === 'object'
              ? { ...(body as object), decision: 'reject' }
              : body
          return json({
            data: await repository.decide(candidateId!, decisionBody, actorHash),
            meta: { requestId },
          })
        }

        const unpublishMatch = url.pathname.match(
          /^\/api\/v1\/admin\/examples\/([^/]+)\/unpublish$/,
        )
        const publishedPreviewMatch = url.pathname.match(
          /^\/api\/v1\/admin\/examples\/([^/]+)\/preview-checks$/,
        )
        const publishedHeroMatch = url.pathname.match(
          /^\/api\/v1\/admin\/examples\/([^/]+)\/hero-review$/,
        )
        if (publishedHeroMatch && request.method === 'POST') {
          await repository.reviewPublishedHero(
            publishedHeroMatch[1]!,
            await request.json(),
            actorHash,
          )
          return json({ data: { recorded: true }, meta: { requestId } })
        }
        if (publishedPreviewMatch && request.method === 'POST') {
          await repository.publishedPreviewCheck(
            publishedPreviewMatch[1]!,
            await request.json(),
            actorHash,
          )
          return json({ data: { recorded: true }, meta: { requestId } })
        }
        if (unpublishMatch && request.method === 'POST') {
          await repository.unpublish(unpublishMatch[1]!, await request.json(), actorHash)
          return json({ data: { unpublished: true }, meta: { requestId } })
        }
      } catch (error) {
        if (error instanceof AdminApiError || error instanceof ExampleReportError) {
          return json(
            {
              error: {
                code: error.code,
                message: error.message,
                fields: error instanceof AdminApiError ? error.fields : undefined,
                requestId,
              },
            },
            { status: error.status },
          )
        }
        if (error instanceof SyntaxError) {
          return json(
            {
              error: { code: 'INVALID_JSON', message: 'JSON 요청 본문을 확인해주세요.', requestId },
            },
            { status: 400 },
          )
        }
        throw error
      }
    }

    return json(
      { error: { code: 'NOT_FOUND', message: '요청한 API를 찾을 수 없습니다.', requestId } },
      { status: 404 },
    )
  }),
} satisfies ExportedHandler<Env>

function assertSameOrigin(request: Request, url: URL): void {
  const origin = request.headers.get('Origin')
  if (!origin || origin !== url.origin) {
    throw new AdminApiError(403, 'ORIGIN_FORBIDDEN', '같은 출처의 요청만 허용합니다.')
  }
}

// Only the anonymous payload is shared. Never replay request IDs or failures.
async function discoveryData(url: URL, env: Env) {
  let cache: Cache | undefined
  if (typeof caches !== 'undefined' && env.APP_ENVIRONMENT && env.APP_ENVIRONMENT !== 'local') {
    try {
      cache = await caches.open('public-discovery-v1')
    } catch {
      console.warn({ event: 'discovery_cache_open_failed' })
    }
  }
  const key = new Request(
    url.origin + '/__cache/discovery-v1/' + new Date().toISOString().slice(0, 10),
  )
  if (cache) {
    try {
      const hit = await cache.match(key)
      if (hit) {
        const age = Math.max(
          0,
          Math.ceil((Date.now() - Number(hit.headers.get('x-stored-at'))) / 1000),
        )
        if (age < 60) return { data: await hit.json(), cacheStatus: 'HIT', maxAge: 60 - age }
      }
    } catch {
      console.warn({ event: 'discovery_cache_read_failed' })
    }
  }
  const data = await new PublicRepository(env.DB).discovery()
  if (cache) {
    try {
      await cache.put(
        key,
        Response.json(data, {
          headers: { 'cache-control': 'public, max-age=60', 'x-stored-at': String(Date.now()) },
        }),
      )
    } catch {
      console.warn({ event: 'discovery_cache_write_failed' })
    }
  }
  return { data, cacheStatus: cache ? 'MISS' : 'BYPASS', maxAge: 60 }
}
