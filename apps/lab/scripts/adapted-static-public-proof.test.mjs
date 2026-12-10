import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { mkdir, mkdtemp, readFile, writeFile, rename, rm } from 'node:fs/promises'
import { prepareLegacy74FixedFontStatic } from './prepare-legacy74-fixed-font-static.mjs'
import { validateAdaptedStaticSnapshot } from './adapted-static-validation.mjs'
import {
  prepareAdaptedStaticPublicProof,
  auditAdaptedStaticPublicProof,
  ADAPTED_STATIC_FROZEN_VALIDATOR_SHA256,
} from './adapted-static-public-proof.mjs'
const clone = (p) => JSON.parse(JSON.stringify(p))
test(
  'public D088 metadata preserves private observations but never claims CI read private PNG bytes',
  { timeout: 60000 },
  async (t) => {
    const root = path.resolve(import.meta.dirname, '..'),
      base = path.join(root, '.wrangler/adapted-static-public-tests')
    await mkdir(base, { recursive: true })
    const stage = await mkdtemp(path.join(base, 'actual-'))
    try {
      const { artifacts } = await prepareLegacy74FixedFontStatic({ root, stage })
      for (const artifact of artifacts) {
        const captureRoot = path.join(stage, 'proofs', artifact.slug),
          result = await validateAdaptedStaticSnapshot(artifact, { outputDirectory: captureRoot })
        assert.equal(result.status, 'passed', JSON.stringify(result.proof.failure))
        const projected = await prepareAdaptedStaticPublicProof(artifact, {
            proofPath: result.proofPath,
            captureRoot,
          }),
          proof = projected.proof
        await t.test(
          artifact.slug + ' exact source/metadata/public file bytes and capture metadata',
          async () => {
            assert.equal(proof.validatorSourceSha256, ADAPTED_STATIC_FROZEN_VALIDATOR_SHA256)
            assert.equal(projected.preparedProofSha256, result.proofSha256)
            const expected = clone(result.proof)
            for (const row of expected.rows)
              for (const c of row.captures) c.path = path.basename(c.path)
            expected.publicProjection = proof.publicProjection
            assert.deepEqual(proof, expected)
            const hidden = captureRoot + '-hidden'
            await rename(captureRoot, hidden)
            try {
              const audited = await auditAdaptedStaticPublicProof(artifact, proof, {
                preparedProofSha256: result.proofSha256,
              })
              assert.equal(audited.publishedFileBytesVerified, true)
              assert.equal(audited.captureMetadataVerified, true)
              assert.equal(audited.privateCaptureBytesVerified, false)
              assert.equal(audited.captures, 12)
            } finally {
              await rename(hidden, captureRoot)
            }
          },
        )
        await t.test(artifact.slug + ' rejects claim/hash/policy/source mutations', async () => {
          const mutations = [
            (p) => {
              p.activityObserved = true
            },
            (p) => {
              p.originalComparison = 'verified'
            },
            (p) => {
              p.validatorSourceSha256 = '0'.repeat(64)
            },
            (p) => {
              p.semanticModules[0].sha256 = '0'.repeat(64)
            },
            (p) => {
              p.profile.sourceSignature = '0'.repeat(64)
            },
            (p) => {
              p.publicProjection.pngBytesRecheckedByCI = true
            },
            (p) => {
              p.metadataSha256 = '0'.repeat(64)
            },
            (p) => {
              p.planSha256 = '0'.repeat(64)
            },
            (p) => {
              p.sourceSignature = '0'.repeat(64)
            },
          ]
          for (const mutate of mutations) {
            const bad = clone(proof)
            mutate(bad)
            await assert.rejects(() => auditAdaptedStaticPublicProof(artifact, bad))
          }
          await assert.rejects(
            () =>
              auditAdaptedStaticPublicProof(artifact, proof, {
                preparedProofSha256: '0'.repeat(64),
              }),
            /PREPARED_HASH_CHANGED/,
          )
        })
        await t.test(
          artifact.slug +
            ' rejects malformed captures, duplicate rows, failed render and fake reflow',
          async () => {
            const mutations = [
              (p) => {
                p.rows.pop()
              },
              (p) => {
                p.rows[0].restart = 2
              },
              (p) => {
                p.rows[0].captures[0].path = '../leak.png'
              },
              (p) => {
                p.rows[0].captures[0].path = 'C:\\private\\capture.png'
              },
              (p) => {
                p.rows[0].captures[0].sha256 = 'bad'
              },
              (p) => {
                p.rows[0].captures[1].width = 1280
              },
              (p) => {
                p.rows[0].captures[0].foregroundPixels = 0
              },
              (p) => {
                p.rows[0].captures[0].bytes = 0
              },
              (p) => {
                p.rows[0].roundtripPixelDifference = 0.1
              },
              (p) => {
                p.rows[0].blockedRequests.push('https://external.invalid')
              },
              (p) => {
                p.rows[0].states[0].layout.runningAnimations = 1
              },
              (p) => {
                p.rows[0].states[1].layout.elements = clone(p.rows[0].states[0].layout.elements)
              },
              (p) => {
                p.rows[0].requested.push('https://outside.invalid')
              },
              (p) => {
                p.rows[0].states[0].semantic.fonts = []
              },
            ]
            for (const mutate of mutations) {
              const bad = clone(proof)
              mutate(bad)
              await assert.rejects(() => auditAdaptedStaticPublicProof(artifact, bad))
            }
          },
        )
        await t.test(
          artifact.slug + ' checks every actual published file including license bytes',
          async () => {
            for (const file of ['/index.html', artifact.sourceManifest.licenses[0].path]) {
              const filename = path.join(artifact.directory, file),
                bytes = await readFile(filename)
              await writeFile(filename, 'tampered')
              try {
                await assert.rejects(
                  () => auditAdaptedStaticPublicProof(artifact, proof),
                  /FILE_HASH_CHANGED/,
                )
              } finally {
                await writeFile(filename, bytes)
              }
            }
            const extra = path.join(artifact.directory, 'unexpected.txt')
            await writeFile(extra, 'extra')
            try {
              await assert.rejects(
                () => auditAdaptedStaticPublicProof(artifact, proof),
                /FILE_INVENTORY_CHANGED/,
              )
            } finally {
              await rm(extra)
            }
          },
        )
      }
    } finally {
      await rm(stage, { recursive: true, force: true })
    }
  },
)
