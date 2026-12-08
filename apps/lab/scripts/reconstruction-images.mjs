import { createHash } from 'node:crypto'

export function reconstructionImage(url) {
  const parsed = new URL(url)
  if (
    !(
      parsed.hostname === 'source.unsplash.com' ||
      /[.](png|jpe?g|webp|avif)$/i.test(parsed.pathname)
    ) ||
    !['http:', 'https:'].includes(parsed.protocol)
  )
    throw new Error('UNSUPPORTED_RECONSTRUCTION_IMAGE')
  const id = createHash('sha256').update(url).digest('hex')
  const hue = Number.parseInt(id.slice(0, 4), 16) % 360
  const dimensions = parsed.pathname.match(/\/(\d+)x(\d+)\/?$/)
  const width = Math.min(4096, Math.max(1, Number(dimensions?.[1] ?? 900)))
  const height = Math.min(4096, Math.max(1, Number(dimensions?.[2] ?? 600)))
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 900 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label="샘플 풍경 이미지"><defs><linearGradient id="sky" x2="1" y2="1"><stop stop-color="hsl(${hue} 65% 78%)"/><stop offset="1" stop-color="hsl(${(hue + 45) % 360} 55% 40%)"/></linearGradient></defs><path fill="url(#sky)" d="M0 0h900v600H0z"/><circle cx="670" cy="140" r="70" fill="#fff5cf"/><path d="M0 460 260 170 500 460 680 280 900 480V600H0Z" fill="hsl(${hue} 35% 26%)"/><path d="M0 530 300 420 560 550 900 440V600H0Z" fill="hsl(${hue} 40% 18%)"/></svg>`
  return { path: `/reconstructed-images/${id.slice(0, 20)}.svg`, bytes: Buffer.from(svg) }
}

export function rewriteReconstructionImages(text, replacements, prefix) {
  for (const original of [...replacements].sort((a, b) => b.length - a.length)) {
    const sample = reconstructionImage(original)
    text = text
      .split(original)
      .map((part, index) => {
        if (!index) return part
        return (/^[\s"'`)<\\]/.test(part) || !part ? prefix + sample.path : original) + part
      })
      .join('')
  }
  return text
}
