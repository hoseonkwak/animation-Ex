import { Buffer } from 'node:buffer'
// A current Standard No Charge distribution must replace historical restricted files.
// This diagnoses headers; it never modifies license checks or plugin bytes.
export function historicalRestrictedLibraryReason(bytes) {
  const text = Buffer.isBuffer(bytes) ? bytes.toString('utf8') : String(bytes)
  const banner = text.match(/\/\*![\s\S]*?\*\//)?.[0] ?? text.slice(0, 2500)
  if (/only for trial use on codepen[.]io/i.test(banner)) return 'HISTORICAL_CODEPEN_ONLY_TRIAL'
  if (/\b[a-z][a-z0-9]*\s+is\s+a\s+Club\s+GreenSock\s+membership\s+benefit/i.test(banner))
    return 'HISTORICAL_MEMBERSHIP_ONLY_DISTRIBUTION'
  return null
}
