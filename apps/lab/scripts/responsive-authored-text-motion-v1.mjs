/** Independent vector glyph/bounce sample compositions. CC0-1.0. No original JSON, font or Newton solver recovered. */
const glyphs = {
  M: ['10001', '11011', '10101', '10001', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
}
const fixed = (k) => ({ a: 0, k }),
  curve = (values) => ({
    a: 1,
    k: values.map((s, i) =>
      i === values.length - 1
        ? { t: i, s }
        : {
            t: i,
            s,
            e: values[i + 1],
            i: { x: s.map(() => 0.667), y: s.map(() => 0.667) },
            o: { x: s.map(() => 0.333), y: s.map(() => 0.333) },
          },
    ),
  })
function layer(
  index,
  name,
  shapes,
  positions,
  rotations,
  anchor = [0, 0, 0],
  color = [0.2, 0.24, 0.34, 1],
) {
  return {
    ddd: 0,
    ind: index,
    ty: 4,
    nm: name,
    sr: 1,
    ks: {
      o: fixed(100),
      r: rotations ? curve(rotations.map((r) => [r])) : fixed(0),
      p: positions ? curve(positions) : fixed([0, 0, 0]),
      a: fixed(anchor),
      s: fixed([100, 100, 100]),
    },
    ao: 0,
    shapes: [
      {
        ty: 'gr',
        nm: 'Independent shape group',
        it: [
          ...shapes,
          { ty: 'fl', c: fixed(color), o: fixed(100), r: 1, bm: 0, nm: 'Independent fill' },
          {
            ty: 'tr',
            p: fixed([0, 0]),
            a: fixed([0, 0]),
            s: fixed([100, 100]),
            r: fixed(0),
            o: fixed(100),
            sk: fixed(0),
            sa: fixed(0),
          },
        ],
      },
    ],
    ip: 0,
    op: 180,
    st: 0,
    bm: 0,
  }
}
function glyphRects(letter) {
  if (!glyphs[letter]) throw Error('UNSUPPORTED_AUTHORED_GLYPH')
  return glyphs[letter].flatMap((row, y) =>
    [...row].flatMap((v, x) =>
      v === '1'
        ? [
            {
              ty: 'rc',
              d: 1,
              s: fixed([9, 9]),
              p: fixed([x * 10 + 5, y * 10 + 5]),
              r: fixed(0.8),
              nm: 'Independent cell ' + x + ',' + y,
            },
          ]
        : [],
    ),
  )
}
export function authoredTextMotionCompositionV1(kind) {
  if (!['interactive-text', 'balance-drop'].includes(kind))
    throw Error('UNSUPPORTED_AUTHORED_COMPOSITION')
  const balance = kind === 'balance-drop',
    word = balance ? 'BALANCE' : 'MOTION',
    frames = 180,
    dt = 1 / 30,
    letters = [...word].map((letter, i) => ({
      letter,
      x: balance ? 90 + i * 70 : 125 + i * 70,
      y: -90 - i * 9,
      v: 0,
      active: false,
      contact: false,
      positions: [],
      rotations: [],
    })),
    beamRotations = [],
    beamPositions = [],
    layers = []
  let angle = 0
  for (let f = 0; f < frames; f++) {
    const time = f / 30
    if (balance) {
      const support = letters.filter((l) => l.contact),
        target = support.length
          ? Math.max(
              -7,
              Math.min(7, (support.reduce((s, l) => s + l.x - 300, 0) / support.length) * 0.04),
            )
          : 0
      angle += (target - angle) * 0.12
      beamRotations.push(angle)
      beamPositions.push([300, 300, 0])
    }
    for (let i = 0; i < letters.length; i++) {
      const l = letters[i],
        start = i * (balance ? 0.14 : 0.12),
        floor = balance ? 293 + (l.x - 300) * Math.tan((angle * Math.PI) / 180) : 215
      if (time >= start) {
        l.active = true
        l.v += 1500 * dt
        l.y += l.v * dt
        if (l.y + 35 > floor) {
          l.y = floor - 35
          l.v = -Math.abs(l.v) * 0.42
          if (Math.abs(l.v) < 30) l.v = 0
          l.contact = true
        }
      }
      l.positions.push([l.x, l.y, 0])
      l.rotations.push(
        balance
          ? l.contact
            ? angle
            : Math.sin(time * 4 + i) * 10
          : Math.sin(Math.max(0, time - start) * 5) * 8 * Math.exp(-Math.max(0, time - start) * 2),
      )
    }
  }
  for (let i = 0; i < letters.length; i++) {
    const l = letters[i]
    layers.push(
      layer(
        i + 1,
        'Independently authored glyph ' + l.letter,
        glyphRects(l.letter),
        l.positions,
        l.rotations,
        [25, 35, 0],
        balance
          ? i % 2
            ? [0.28, 0.25, 0.4, 1]
            : [0.78, 0.29, 0.4, 1]
          : [0.8627, 0.2353, 0.3373, 1],
      ),
    )
  }
  if (balance) {
    layers.push(
      layer(
        20,
        'Authored balancing beam',
        [{ ty: 'rc', d: 1, s: fixed([520, 14]), p: fixed([0, 0]), r: fixed(3) }],
        beamPositions,
        beamRotations,
      ),
    )
    const triangle = {
      ty: 'sh',
      ks: fixed({
        i: [
          [0, 0],
          [0, 0],
          [0, 0],
        ],
        o: [
          [0, 0],
          [0, 0],
          [0, 0],
        ],
        v: [
          [270, 350],
          [330, 350],
          [300, 306],
        ],
        c: true,
      }),
      nm: 'Independent support triangle',
    }
    layers.push(layer(21, 'Authored support', [triangle]))
  }
  return {
    v: '4.6.10',
    fr: 30,
    ip: 0,
    op: frames,
    w: 600,
    h: balance ? 400 : 360,
    nm: balance ? 'Independent balance-drop text sample' : 'Independent interactive text sample',
    ddd: 0,
    assets: [],
    layers,
    markers: [],
    meta: {
      author: 'Kwak Motion Lab',
      license: 'CC0-1.0',
      originalAnimationJsonRecovered: false,
      originalNewtonSolverRecovered: false,
      method:
        'independent 5x7 vector glyphs,1500px/s2 gravity,0.42 restitution,30Hz authored integration',
    },
  }
}
