export function repairNativeBirdSprite(html) {
  const original = 'http://cfriedri.ch/codepen/04/birds.svg'
  if (!html.includes(original) || !html.includes('button-bird') || !html.includes('fly-cycle'))
    throw new Error('BIRD_SPRITE_SOURCE_CHANGED')
  // Four distinct wing positions at the source animation's 120px frame spacing.
  const poses = [
    'M5 10Q19 0 30 21Q41 0 55 10Q43 8 31 28Q18 8 5 10Z',
    'M2 17Q18 9 30 22Q43 9 58 17Q41 14 31 28Q19 14 2 17Z',
    'M6 29Q17 16 30 22Q43 16 54 29Q40 21 31 28Q20 21 6 29Z',
    'M4 19Q19 3 30 22Q42 3 56 19Q41 12 31 28Q20 12 4 19Z',
  ]
  const sprite = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="33" viewBox="0 0 480 33">${poses.map((pose, index) => `<path transform="translate(${index * 120} 0)" d="${pose}" fill="#1d2239"/>`).join('')}</svg>`
  return html.replaceAll(original, 'data:image/svg+xml,' + encodeURIComponent(sprite))
}
