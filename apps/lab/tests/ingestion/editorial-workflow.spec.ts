// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const workflow = await readFile(
  new URL('../../../../.github/workflows/editorial-ingestion.yml', import.meta.url),
  'utf8',
)
const discovery = workflow
  .split('      - name: Discover editorial CodePen references')[1]!
  .split('      - name: Write source result summary')[0]!
const run = discovery.split('        run: |\n')[1]!.replace(/^ {10}/gm, '')
const summary = workflow.match(/node --input-type=module <<'NODE'\r?\n([\s\S]*?)\s+NODE\r?\n/)![1]!

describe('Editorial workflow의 실제 실패 전파', () => {
  it('수집기가 실패하면 tee가 성공해도 예약/수동 단계는 실패한다', async () => {
    expect(discovery).toContain('shell: bash')
    const command =
      /node --experimental-transform-types ingestion\/editorial-cli\.ts \\\r?\n\s*--source[^\n]+\\\r?\n\s*\| tee editorial-result\.json/
    expect(run).toMatch(command)
    const script = run.replace(
      command,
      "(printf 'collector stopped\\n' >&2; exit 19) | tee editorial-result.json",
    )
    const folder = await mkdtemp(path.join(tmpdir(), 'editorial-workflow-'))
    try {
      for (const event of ['schedule', 'workflow_dispatch']) {
        const result = spawnSync(
          process.platform === 'win32' ? 'C:/Program Files/Git/bin/bash.exe' : 'bash',
          ['-e', '-c', script],
          {
            cwd: folder,
            encoding: 'utf8',
            timeout: 10000,
            env: { ...process.env, GITHUB_EVENT_NAME: event, EDITORIAL_SOURCE: 'csstricks' },
          },
        )
        expect(result.error).toBeUndefined()
        expect(result.status).toBe(19)
        expect(result.stderr).toContain('collector stopped')
        expect(await readFile(path.join(folder, 'editorial-result.json'), 'utf8')).toBe('')
      }
    } finally {
      await rm(folder, { recursive: true, force: true })
    }
  })

  it('빈/잘못된 결과는 Summary 실패로 남기고 정상 0건은 성공으로 기록한다', async () => {
    const folder = await mkdtemp(path.join(tmpdir(), 'editorial-summary-'))
    try {
      for (const body of [
        '',
        '{',
        '{}',
        JSON.stringify({ runId: 'fixture', accepted: 0, duplicates: 0, failed: 0 }),
      ]) {
        await writeFile(path.join(folder, 'editorial-result.json'), body)
        const output = path.join(folder, 'summary.md')
        await writeFile(output, '')
        const result = spawnSync(process.execPath, ['--input-type=module', '-e', summary], {
          cwd: folder,
          encoding: 'utf8',
          timeout: 10000,
          env: { ...process.env, EDITORIAL_SOURCE: 'csstricks', GITHUB_STEP_SUMMARY: output },
        })
        const valid = body.includes('fixture')
        expect(result.status).toBe(valid ? 0 : 1)
        expect(await readFile(output, 'utf8')).toContain(
          valid ? '"accepted": 0' : '수집이 결과 기록 전에 중단',
        )
      }
    } finally {
      await rm(folder, { recursive: true, force: true })
    }
  })
})
