import { afterEach, describe, expect, it, vi } from 'vitest'
import { sendSignedJson } from '../../ingestion/client'

const send = () =>
  sendSignedJson(
    'https://fixture.invalid',
    '/api/v1/ingestion/self-hosting/publish',
    {},
    {
      keyId: 'fixture-key',
      secret: 'fixture-secret',
    },
  )
afterEach(() => vi.unstubAllGlobals())

describe('서명 클라이언트의 안전한 오류 진단', () => {
  it('API 오류의 기존 메시지와 검증된 코드 및 HTTP status를 보존한다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              code: 'SELF_HOSTING_DEPLOYED_ASSET_MISSING',
              message: 'Existing API message',
            },
          }),
          { status: 409 },
        ),
      ),
    )
    await expect(send()).rejects.toMatchObject({
      message: 'Existing API message',
      code: 'SELF_HOSTING_DEPLOYED_ASSET_MISSING',
      status: 409,
    })
    for (const code of ['private-token=abc', 'BAD\nCODE', 'A'.repeat(101), 123, null]) {
      vi.stubGlobal(
        'fetch',
        vi
          .fn()
          .mockResolvedValue(new Response(JSON.stringify({ error: { code } }), { status: 403 })),
      )
      await expect(send()).rejects.toMatchObject({
        message: 'Ingestion API HTTP 403',
        code: 'INGESTION_HTTP_403',
        status: 403,
      })
    }
  })
  it('비JSON HTTP 실패는 응답 본문을 노출하지 않고 상태 코드만 남긴다', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(new Response('<html>private-response-secret</html>', { status: 502 })),
    )
    await expect(send()).rejects.toMatchObject({
      message: 'Ingestion API HTTP 502',
      code: 'INGESTION_HTTP_502',
      status: 502,
    })
  })
  it('성공 상태의 비JSON 응답은 INVALID_RESPONSE로 구분한다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('private-response-secret', { status: 200 })),
    )
    await expect(send()).rejects.toMatchObject({
      message: 'Ingestion API invalid JSON response',
      code: 'INVALID_RESPONSE',
      status: 200,
    })
  })
})
