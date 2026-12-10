import { readFile, realpath, lstat } from 'node:fs/promises'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { parseCodePenUrl } from '../src/shared/codepenUrl.ts'
import { assertAutomaticProof, assertPrivateCaptureMetadata } from './automatic-self-hosting.mjs'
const hash = (b) => createHash('sha256').update(b).digest('hex')
const check = (ok, code) => {
  if (!ok) throw Error(code)
}
function object(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
}
// This is a static deployment audit, not a new browser/original-comparison run.
export async function auditAutomatedCatalog(root = path.resolve(import.meta.dirname, '../../..')) {
  const base = await realpath(root)
  const read = async (rel) => {
    check(
      typeof rel === 'string' &&
        !path.isAbsolute(rel) &&
        !rel.includes('\\') &&
        !rel.split('/').some((p) => !p || p === '.' || p === '..' || p.toLowerCase() === '.git'),
      'AUTOMATIC_AUDIT_UNSAFE_PATH',
    )
    const file = path.join(base, rel),
      resolved = await realpath(file),
      stat = await lstat(file)
    check(
      resolved.startsWith(base + path.sep) && stat.isFile() && !stat.isSymbolicLink(),
      'AUTOMATIC_AUDIT_UNSAFE_FILE',
    )
    return readFile(file)
  }
  const catalog = JSON.parse(await read('apps/lab/server/automatedPreviewCatalog.json'))
  check(object(catalog), 'AUTOMATIC_AUDIT_INVALID_CATALOG')
  let files = 0,
    captures = 0
  for (const [slug, s] of Object.entries(catalog)) {
    check(
      object(s) &&
        /^[a-z0-9-]{1,120}$/.test(slug) &&
        /^[a-f0-9]{20}$/.test(s.version) &&
        Array.isArray(s.origins) &&
        s.origins.length === 0 &&
        ['index', 'directory'].includes(s.entryDocument),
      'AUTOMATIC_AUDIT_INVALID_IDENTITY',
    )
    check(
      typeof s.canonicalUrl === 'string' &&
        parseCodePenUrl(s.canonicalUrl)?.canonicalUrl === s.canonicalUrl,
      'AUTOMATIC_AUDIT_INVALID_CANONICAL',
    )
    const p = s.publicationProof
    check(
      object(p) &&
        /^[a-f0-9]{40}$/.test(p.commit) &&
        Number.isSafeInteger(p.sourceCandidateVersion) &&
        p.sourceCandidateVersion > 0 &&
        /^[a-f0-9]{64}$/.test(p.sourceSignature) &&
        /^[a-f0-9]{64}$/.test(p.proofSha256),
      'AUTOMATIC_AUDIT_INVALID_PUBLICATION',
    )
    check(
      p.proofPath === `docs/evidence/automatic-previews/${slug}/${s.version}.json`,
      'AUTOMATIC_AUDIT_INVALID_PROOF_PATH',
    )
    const proofBytes = await read(p.proofPath)
    check(hash(proofBytes) === p.proofSha256, 'AUTOMATIC_AUDIT_PROOF_HASH_CHANGED')
    const proof = JSON.parse(proofBytes),
      prefix = `apps/lab/public/runtime/${slug}/${s.version}`
    check(s.displayKind === proof.displayKind, 'AUTOMATIC_AUDIT_DISPLAY_KIND_MISMATCH')
    check(
      Array.isArray(s.files) &&
        Array.isArray(p.files) &&
        JSON.stringify(s.files) === JSON.stringify(p.files.map((f) => f.path)),
      'AUTOMATIC_AUDIT_FILE_LIST_MISMATCH',
    )
    for (const f of p.files) {
      check(object(f) && /^\/[A-Za-z0-9_@./-]+$/.test(f.path), 'AUTOMATIC_AUDIT_BAD_RUNTIME_PATH')
      const b = await read(prefix + f.path)
      check(b.length === f.bytes && hash(b) === f.sha256, 'AUTOMATIC_AUDIT_RUNTIME_HASH_CHANGED')
      files++
    }
    const manifest = JSON.parse(await read(prefix + '/SOURCE_MANIFEST.json')),
      a = proof.acquisition
    check(
      object(a) &&
        object(manifest) &&
        a.sourceKind === 'official-codepen-snapshot' &&
        a.sourceCodeCopied === true &&
        a.authoredReconstruction === false &&
        typeof a.candidateId === 'string' &&
        a.candidateId.length > 0 &&
        a.candidateId === manifest.candidateId &&
        a.candidateVersion === p.sourceCandidateVersion &&
        a.candidateVersion === manifest.candidateVersion &&
        a.canonicalUrl === s.canonicalUrl &&
        a.sourceSignature === p.sourceSignature &&
        manifest.sourceSignature === p.sourceSignature &&
        manifest.slug === slug &&
        manifest.version === s.version &&
        manifest.canonicalUrl === s.canonicalUrl,
      'AUTOMATIC_AUDIT_SOURCE_BINDING_CHANGED',
    )
    check(
      Array.isArray(a.sourceFiles) &&
        Array.isArray(manifest.sourceFiles) &&
        JSON.stringify(a.sourceFiles) ===
          JSON.stringify(
            manifest.sourceFiles.map(({ path, sha256, bytes }) => ({ path, sha256, bytes })),
          ),
      'AUTOMATIC_AUDIT_SOURCE_FILES_CHANGED',
    )
    assertAutomaticProof(
      {
        slug,
        ...s,
        files: p.files,
        artifactSha256: p.artifactSha256,
        sourceSignature: p.sourceSignature,
        provenance: manifest,
      },
      proof,
      {
        slug,
        canonicalUrl: s.canonicalUrl,
        candidateId: a.candidateId,
        candidateVersion: a.candidateVersion,
      },
    )
    // Actual PNG bytes/CRC/viewport were checked in the ignored private CI stage.
    // This static public audit validates metadata, not a new visual comparison.
    captures += assertPrivateCaptureMetadata(proof)
    const thumbnail = await read(`apps/lab/public/self-hosted-thumbnails/${slug}-${s.version}.png`)
    check(
      hash(thumbnail) === proof.rows[0].local.samples[0].capture.sha256,
      'AUTOMATIC_AUDIT_THUMBNAIL_CHANGED',
    )
  }
  return { snapshots: Object.keys(catalog).length, files, captures }
}
