import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { atomicJson } from './atomic-json.mjs'
import {
  appRoot,
  evidenceRoot,
  releaseReportPath,
  reconstructionMode,
} from './self-hosted-paths.mjs'

const initial = JSON.parse(await readFile(releaseReportPath, 'utf8'))
if (!initial.complete) throw new Error('INCOMPLETE_RELEASE_VERIFICATION')
const targets = initial.items.filter(
  (item) =>
    item.mediaValidator &&
    item.runtime === 'passed' &&
    (reconstructionMode ? item.reconstructionPassed : item.visual === 'passed') &&
    !item.repeatValidation?.passed,
)
const groups = new Map()
for (const item of targets) {
  const mode = item.clockMode ?? 'fast-forward'
  if (!groups.has(mode)) groups.set(mode, [])
  groups.get(mode).push(item.slug)
}
for (const [mode, slugs] of groups) {
  const run = spawnSync(
    process.execPath,
    [path.join(appRoot, 'scripts/verify-internal-preview.mjs')],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        VERIFY_SLUGS: slugs.join(','),
        VERIFY_CLOCK_MODE: mode,
        VERIFY_CONCURRENCY: '3',
      },
    },
  )
  if (run.error) throw run.error
  if (run.status !== 0) throw new Error('REPEAT_VERIFIER_FAILED')
}
const repeated = JSON.parse(await readFile(releaseReportPath, 'utf8'))
if (!repeated.complete) throw new Error('INCOMPLETE_REPEAT_VERIFICATION')
const compact = (item) => ({
  checkedAt: item.checkedAt ?? null,
  version: item.version,
  artifactSha256: item.artifactSha256,
  clockMode: item.clockMode ?? 'fast-forward',
  runtime: item.runtime,
  visual: item.visual,
  ...(reconstructionMode ? { reconstructionPassed: item.reconstructionPassed } : {}),
  ...(item.failureCode ? { failureCode: item.failureCode } : {}),
  views: item.views.map((view) => ({
    width: view.width,
    runtimePassed: view.runtimePassed,
    visualPassed: view.visualPassed,
    differingPixelRatio: view.differingPixelRatio,
    captureSha256: view.captureSha256,
    mediaMatched: view.mediaMatched,
    ...(reconstructionMode
      ? {
          activity: view.activity,
          inputActivity: view.inputActivity,
          scrollActivity: view.scrollActivity,
          scrollEvidence: view.scrollEvidence,
          activityObserved: view.activityObserved,
        }
      : {}),
  })),
})
const run = {
  checkedAt: new Date().toISOString(),
  inputCount: targets.length,
  passed: 0,
  items: [],
}
for (const first of targets) {
  const second = repeated.items.find((item) => item.slug === first.slug)
  const passed =
    !!second &&
    second.version === first.version &&
    second.artifactSha256 === first.artifactSha256 &&
    (second.clockMode ?? 'fast-forward') === (first.clockMode ?? 'fast-forward') &&
    second.runtime === 'passed' &&
    (reconstructionMode ? second.reconstructionPassed : second.visual === 'passed')
  if (passed) {
    second.repeatValidation = {
      passed: true,
      version: second.version,
      artifactSha256: second.artifactSha256,
      clockMode: second.clockMode ?? 'fast-forward',
      firstCheckedAt: initial.checkedAt,
      secondCheckedAt: repeated.checkedAt,
    }
    run.passed++
  }
  run.items.push({
    slug: first.slug,
    passed,
    first: compact(first),
    second: second ? compact(second) : null,
  })
}
await atomicJson(releaseReportPath, repeated)
const evidenceFile = path.join(
  evidenceRoot,
  reconstructionMode
    ? 'SELF_HOSTED_RECONSTRUCTION_REPEAT_VALIDATION.json'
    : 'SELF_HOSTED_CATALOG_REPEAT_VALIDATION.json',
)
let evidence = { schemaVersion: 1, runs: [] }
try {
  evidence = JSON.parse(await readFile(evidenceFile, 'utf8'))
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
evidence.runs.push(run)
await atomicJson(evidenceFile, evidence)
console.log('Repeat-confirmed:', run.passed, '/', run.inputCount)
