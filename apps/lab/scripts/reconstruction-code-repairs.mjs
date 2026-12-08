export function repairReconstructionCode(html, repair) {
  if (repair !== 'remove-unused-tiny-emitter-2.1.0')
    throw new Error('UNKNOWN_RECONSTRUCTION_CODE_REPAIR')
  const tag = '<script src="https://cdn.jsdelivr.net/npm/tiny-emitter@2.1.0/index.min.js"></script>'
  if (!html.includes(tag)) throw new Error('REPAIR_SOURCE_CHANGED')
  const remaining = html.replace(tag, '')
  if (/\b(?:TinyEmitter|new\s+Emitter)\b/.test(remaining)) throw new Error('EMITTER_IS_REFERENCED')
  return remaining
}
