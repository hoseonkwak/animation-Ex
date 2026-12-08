// Independently authored geometric sample font, CC0-1.0; no original font outlines were imported.
export function createFloatingTypefaceV1(word = 'floating') {
  const patterns = {
    f: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    l: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    o: ['01110', '11011', '10001', '10001', '10001', '11011', '01110'],
    a: ['01110', '11011', '10001', '11111', '10001', '10001', '10001'],
    t: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    i: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
    n: ['10001', '11001', '11001', '10101', '10011', '10011', '10001'],
    g: ['01111', '11000', '10000', '10111', '10001', '11001', '01111'],
  }
  const glyphs = {}
  for (const character of new Set(word)) {
    const rows = patterns[character]
    if (!rows) throw Error('UNSUPPORTED_FLOATING_FONT_CHARACTER ' + character)
    const outlines = []
    for (let row = 0; row < rows.length; row++) {
      for (let column = 0; column < 5; column++) {
        if (rows[row][column] !== '1') continue
        const x = column * 110,
          y = (6 - row) * 110,
          size = 106
        outlines.push(
          `m ${x} ${y} l ${x} ${y + size} l ${x + size} ${y + size} l ${x + size} ${y} l ${x} ${y}`,
        )
      }
    }
    glyphs[character] = { ha: 660, x_min: 0, x_max: 546, o: outlines.join(' ') }
  }
  return {
    glyphs,
    familyName: 'Motion Lab Geometric Floating Sample',
    ascender: 800,
    descender: -100,
    underlinePosition: -100,
    underlineThickness: 40,
    boundingBox: { yMin: 0, xMin: 0, yMax: 766, xMax: 546 },
    resolution: 1000,
    original_font_information: {
      copyright:
        'Newly authored geometric sample outlines, Kwak Motion Lab. CC0-1.0 https://creativecommons.org/publicdomain/zero/1.0/',
    },
    cssFontWeight: 'normal',
    cssFontStyle: 'normal',
  }
}
