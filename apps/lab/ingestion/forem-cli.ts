import { inspectForem } from './forem.ts'

if (process.argv[2] !== '--preflight-live') throw Error('FOREM_PREFLIGHT_ONLY')
console.log(
  JSON.stringify(await inspectForem(process.argv[3], Number(process.argv[4] ?? 1)), null, 2),
)
