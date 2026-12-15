
const cv = document.getElementById('c'),
  ctx = cv.getContext('2d'),
  hint = document.getElementById('hint');
const INK = '#15121a',
  TAU = Math.PI * 2;
let CAP = 8000;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let S = 1,
  WW = 1080,
  WH = 1440,
  segs = [],
  perches = [],
  birds = [],
  clouds = [],
  occ = [],
  R,
  nextDep = 5,
  t = 0,
  last = 0;

function mulberry(a) {
  return () => {
    a |= 0;
    a = a + 0x6D2B79F5 | 0;
    let x = Math.imul(a ^ a >>> 15, 1 | a);
    x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
  };
}
const rnd = (a, b) => a + R() * (b - a);
const rand = (a, b) => a + Math.random() * (b - a);

// soft cloud sprite
const spr = document.createElement('canvas');
spr.width = spr.height = 256;
{
  const s = spr.getContext('2d'),
    g = s.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(84,80,94,.5)');
  g.addColorStop(.5, 'rgba(84,80,94,.24)');
  g.addColorStop(1, 'rgba(84,80,94,0)');
  s.fillStyle = g;
  s.fillRect(0, 0, 256, 256);
}

// a branch grows as a leader chain that throws alternating side shoots
function chain(p, x, y, ang, w, len, reach, lvl) {
  let parent = p,
    cx = x,
    cy = y,
    a = ang,
    ww = w,
    used = 0,
    side = R() < .5 ? 1 : -1;
  while (ww >= .7 && used < reach && segs.length < CAP) {
    a += rnd(-.13, .13) + (-Math.PI / 2 - a) * (lvl === 0 ? .07 : .025);
    const L = ww < 2.2 ? len * rnd(.45, .7) : len * rnd(.85, 1.1);
    const ex = cx + Math.cos(a) * L,
      ey = cy + Math.sin(a) * L,
      i = segs.length;
    segs.push({
      p: parent,
      rx: cx,
      ry: cy,
      a,
      len: L,
      w: ww,
      bend: rnd(-.08, .08),
      ph: rnd(0, TAU),
      amp: ww > 6 ? .0004 : .0015 + .012 / (1 + ww),
      kids: 0,
      bx: ex,
      by: ey,
      sx: 0,
      sy: 0,
      ex: 0,
      ey: 0,
      cum: 0
    });
    if (parent >= 0) segs[parent].kids++;
    const pl = ww > 8 ? .72 : ww > 3 ? .72 : ww > 1.4 ? .6 : .3;
    if (ww > 1.1 && R() < pl) {
      side = -side;
      let la = a + side * rnd(.45, .95);
      la = Math.max(-Math.PI * .94, Math.min(-Math.PI * .05, la));
      const lw = Math.min(ww * rnd(.4, .62), 9);
      chain(i, ex, ey, la, lw, Math.max(26, len * .82), lw * rnd(55, 85) + 60, lvl + 1);
    }
    parent = i;
    cx = ex;
    cy = ey;
    used += L;
    ww *= lvl === 0 ? .968 : .87;
    if (cy < -80 || cx < -220 || cx > WW + 220) break;
  }
}

function build() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(innerWidth * dpr);
  cv.height = Math.round(innerHeight * dpr);
  // keep the photo's framing: 1440 tall; narrow screens crop the sides, wide ones extend the grove
  S = Math.max(cv.height / 1440, cv.width / 1700);
  WW = cv.width / S;
  WH = cv.height / S;
  const ox = WW < 1080 ? (1080 - WW) * .42 : 0;
  R = mulberry(11);
  segs = [];
  const trunks = [[205, -89, 26], [372, -87, 21], [560, -63, 18], [-30, -52, 13], [760, -71, 14], [1010, -80, 12]];
  for (let x = 1200; x < WW + 120; x += rnd(260, 380)) trunks.push([x, rnd(-96, -62), rnd(14, 22)]);
  for (const [x, a, w] of trunks) {
    CAP = segs.length + 950;
    chain(-1, x - ox, WH + 30, a * Math.PI / 180, w, 72, 1e9, 0);
  }
  // perches spread across the whole frame
  const c = segs.map((s, i) => i).filter(i => {
    const s = segs[i];
    return s.w > 1.1 && s.w < 9 && s.by > 20 && s.by < WH - 30 && s.bx > -10 && s.bx < WW + 10;
  });
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  perches = [];
  for (const i of c) {
    const s = segs[i];
    if (perches.every(j => (segs[j].bx - s.bx) ** 2 + (segs[j].by - s.by) ** 2 > 66 * 66)) perches.push(i);
  }
  occ = perches.map(() => false);
  const count = Math.min(perches.length, Math.round(WW * WH / (1080 * 1440) * 56));
  birds = [];
  for (let k = 0; k < count; k++) {
    occ[k] = true;
    birds.push(newBird(k));
  }
  clouds = [[.75, .04, .5, .07], [.95, .12, .3, .05], [.25, .02, .4, .05], [.6, .17, .35, .04], [.9, .3, .25, .04],
    [1, .52, .2, .05], [.1, .78, .22, .04], [.8, .88, .3, .05], [.3, .97, .45, .06], [.95, .97, .3, .05]]
    .map(([x, y, rx, ry]) => ({ x: x * WW, y: y * WH, rx: rx * Math.max(WW, 1080), ry: ry * WH, v: rnd(5, 12) }));
  t = 0;
}
function newBird(pi) {
  const lean = R() < .22 ? (R() < .5 ? -1 : 1) * rnd(22, 40) : rnd(-12, 12);
  return { pi, s: rnd(1.05, 1.5), flip: R() < .5, rot: lean, back: R() < .3, state: 'perch', x: 0, y: 0, vx: 0, vy: 0, flap: 0, wait: 0, tw: 0 };
}

function wind(s, sx) {
  return Math.sin(t * 1.1 + s.ph) * .35 + Math.sin(t * .45 - sx * .004) * .9 + Math.sin(t * .13) * .5;
}
function pose() {
  for (const s of segs) {
    let sx, sy, base = 0;
    if (s.p < 0) {
      sx = s.rx;
      sy = s.ry;
    } else {
      const p = segs[s.p];
      sx = p.ex;
      sy = p.ey;
      base = p.cum;
    }
    s.cum = base + s.amp * wind(s, sx);
    const a = s.a + s.cum;
    s.sx = sx;
    s.sy = sy;
    s.ex = sx + Math.cos(a) * s.len;
    s.ey = sy + Math.sin(a) * s.len;
  }
}

function perchBird(b) {
  const s = segs[perches[b.pi]];
  ctx.save();
  ctx.translate(s.ex, s.ey);
  ctx.rotate((b.rot + b.tw) * Math.PI / 180 + s.cum * .6);
  ctx.scale(b.flip ? -b.s : b.s, b.s);
  ctx.beginPath();
  ctx.moveTo(-9, -16);
  ctx.quadraticCurveTo(-20, 20, -24, 56);
  ctx.quadraticCurveTo(-18, 62, -12, 57);
  ctx.quadraticCurveTo(-4, 22, 7, -8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, -48);
  ctx.bezierCurveTo(26, -36, 20, -6, 2, -4);
  ctx.bezierCurveTo(-18, -2, -20, -30, -8, -44);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(4, -46, 12, 10, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(9, -56, 11, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(16, -62);
  ctx.lineTo(35, -56.5);
  ctx.lineTo(16, -51);
  ctx.fill();
  ctx.fillRect(-4, -5, 2.5, 6);
  ctx.fillRect(3, -6, 2.5, 7);
  ctx.restore();
}
// flying bird: two jointed wings in a light 3D projection (seen a little from below)
const WP = [[0, -.2], [.25, -.4], [.45, -.48], [.62, -.45], [.8, -.32], [.93, -.12], [1, .08], [.98, .25], [.9, .32], [.92, .45], [.82, .48], [.82, .62], [.7, .62], [.66, .78], [.52, .85], [.35, .95], [.15, .95], [0, .8]];
const ease = k => .5 - .5 * Math.cos(Math.PI * k);
// wingbeat keyframes: [phase, far-wing angle, far length, near-wing angle, near length] (degrees, 0 = forward, -90 = up)
const KEYS = [[0, -128, 1, -62, 1], [.2, -150, .8, 50, .5], [.38, -172, .6, 95, .85], [.7, -140, .55, 210, .6], [1, -128, 1, 298, 1]];
function wingPose(b, near) {
  if (b.state === 'in' && near) {
    const j = 6 * Math.sin(b.flap * 1.6);
    return { fa: -100 + j, fl: 1, na: -65 + j, nl: 1 };
  } // flare to land
  if (b.glide > 0) return { fa: -112, fl: 1, na: 112, nl: .75 };
  const p = ((b.flap % TAU) + TAU) % TAU / TAU;
  let i = 0;
  while (p > KEYS[i + 1][0]) i++;
  const A = KEYS[i],
    B = KEYS[i + 1],
    k = ease((p - A[0]) / (B[0] - A[0])),
    m = (x, y) => x + (y - x) * k;
  return { fa: m(A[1], B[1]), fl: m(A[2], B[2]), na: m(A[3], B[3]), nl: m(A[4], B[4]) };
}
function drawWing(deg, len) {
  const a = deg * Math.PI / 180,
    ux = Math.cos(a),
    uy = Math.sin(a),
    L = 68 * len,
    C = 25 * (.6 + .4 * len);
  let cx = uy,
    cy = -ux;
  if (cx > 0) {
    cx = -cx;
    cy = -cy;
  } // chord points toward the tail
  ctx.beginPath();
  WP.forEach(([u, v], i) => {
    const x = 4 + ux * u * L + cx * v * C,
      y = -1 + uy * u * L + cy * v * C;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  });
  ctx.closePath();
  ctx.fill();
}
function flyBird(b) {
  const dir = b.vx < 0 ? -1 : 1,
    ang = Math.max(-.6, Math.min(.6, Math.atan2(b.vy, Math.abs(b.vx) + 1)));
  let near = false;
  if (b.state === 'in') {
    const s = segs[perches[b.pi]];
    near = Math.hypot(s.ex - b.x, s.ey - b.y) < 110;
  }
  const w = wingPose(b, near);
  ctx.save();
  ctx.translate(b.x, b.y - Math.sin(w.na * Math.PI / 180) * 3 + Math.sin(b.flap * .45) * 6);
  ctx.scale(dir * b.s * .95, b.s * .95);
  ctx.rotate((near ? ang - .35 : ang) + Math.sin(b.flap * .45 + 1) * .09);
  drawWing(w.fa, w.fl); // far wing
  ctx.beginPath();
  ctx.ellipse(0, 1, 19, 11.5, -.08, 0, TAU);
  ctx.fill(); // plump body
  ctx.beginPath();
  ctx.arc(16, -5, 9, 0, TAU);
  ctx.fill(); // round head
  ctx.beginPath();
  ctx.moveTo(22, -8);
  ctx.lineTo(32, -4);
  ctx.lineTo(22, -1);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12, -3);
  ctx.quadraticCurveTo(-30, -6, -44, -8);
  ctx.quadraticCurveTo(-52, 1, -44, 11);
  ctx.quadraticCurveTo(-30, 10, -12, 7);
  ctx.fill(); // long rounded keel tail
  if (near) {
    ctx.fillRect(-2, 6, 2.5, 13);
    ctx.fillRect(4, 6, 2.5, 12);
  } // legs down for landing
  drawWing(w.na, w.nl); // near wing
  ctx.restore();
}
function flapStep(b, dt, rate) {
  if (b.glide > 0) {
    b.glide -= dt;
    return;
  }
  const before = ((b.flap % TAU) + TAU) % TAU;
  b.flap += dt * rate;
  if (((b.flap % TAU) + TAU) % TAU < before && Math.random() < .3) b.glide = rand(.3, .8);
}

function depart(b, awayX) {
  const s = segs[perches[b.pi]];
  occ[b.pi] = false;
  b.state = 'out';
  b.x = s.ex;
  b.y = s.ey - 30 * b.s;
  const dir = awayX !== undefined ? (b.x < awayX ? -1 : 1) : (b.flip ? -1 : 1);
  b.vx = dir * rand(150, 240);
  b.vy = -rand(90, 170);
  b.flap = rand(0, TAU);
  b.glide = 0;
}
function update(dt) {
  for (const c of clouds) {
    c.x += c.v * dt;
    if (c.x - c.rx > WW) c.x = -c.rx;
  }
  nextDep -= dt;
  if (nextDep <= 0) {
    const perched = birds.filter(b => b.state === 'perch');
    if (perched.length > 4) {
      const lead = perched[Math.floor(Math.random() * perched.length)],
        ls = segs[perches[lead.pi]];
      const group = Math.random() < .35 ? perched.filter(b => {
        const s = segs[perches[b.pi]];
        return Math.hypot(s.ex - ls.ex, s.ey - ls.ey) < 200;
      }).slice(0, 6) : [lead];
      group.forEach((b, i) => setTimeout(() => b.state === 'perch' && depart(b), i * rand(60, 220)));
    }
    nextDep = rand(3, 8);
  }
  for (const b of birds) {
    if (b.state === 'perch') {
      if (Math.random() < dt * .15) b.tw = rand(-6, 6);
      b.tw *= 1 - Math.min(1, dt * 3);
    } else if (b.state === 'out') {
      b.vy -= 40 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      flapStep(b, dt, 19);
      if (b.x < -120 || b.x > WW + 120 || b.y < -120) {
        b.state = 'away';
        b.wait = rand(1.5, 6);
      }
    } else if (b.state === 'away') {
      b.wait -= dt;
      if (b.wait <= 0) {
        const free = occ.map((o, i) => o ? -1 : i).filter(i => i >= 0);
        if (free.length) {
          b.pi = free[Math.floor(Math.random() * free.length)];
          occ[b.pi] = true;
          const left = Math.random() < .5;
          b.x = left ? -80 : WW + 80;
          b.y = rand(-40, WH * .4);
          b.vx = left ? 200 : -200;
          b.vy = 40;
          b.state = 'in';
        } else b.wait = 2;
      }
    } else {
      const s = segs[perches[b.pi]],
        dx = s.ex - b.x,
        dy = s.ey - b.y,
        d = Math.hypot(dx, dy) || 1;
      const sp = Math.min(260, d * 2.2 + 30),
        k = 1 - Math.exp(-3 * dt);
      b.vx += (dx / d * sp - b.vx) * k;
      b.vy += (dy / d * sp - b.vy) * k;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      flapStep(b, dt, d > 110 ? 19 : 24);
      if (d < 8) {
        b.state = 'perch';
        b.flip = b.vx < 0;
        b.tw = b.flip ? 6 : -6;
      }
    }
  }
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, cv.height);
  g.addColorStop(0, '#8a8692');
  g.addColorStop(.28, '#a69fa8');
  g.addColorStop(.55, '#cdbdbd');
  g.addColorStop(.8, '#ead0c0');
  g.addColorStop(1, '#f1d8c6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, cv.width, cv.height);
  // first light breathing low on the horizon
  const glow = .18 + .08 * Math.sin(t * .25);
  const r = ctx.createRadialGradient(cv.width * .35, cv.height * 1.05, 0, cv.width * .35, cv.height * 1.05, cv.height * .75);
  r.addColorStop(0, `rgba(255,214,182,${glow})`);
  r.addColorStop(1, 'rgba(255,214,182,0)');
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(S, 0, 0, S, 0, 0);
  for (const c of clouds) ctx.drawImage(spr, c.x - c.rx, c.y - c.ry, c.rx * 2, c.ry * 2);
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  for (const b of birds) if (b.state === 'perch' && b.back) perchBird(b);
  for (const s of segs) {
    const mx = (s.sx + s.ex) / 2,
      my = (s.sy + s.ey) / 2,
      a = s.a + s.cum + Math.PI / 2;
    ctx.lineWidth = s.w;
    ctx.beginPath();
    ctx.moveTo(s.sx, s.sy);
    ctx.quadraticCurveTo(mx + Math.cos(a) * s.bend * s.len, my + Math.sin(a) * s.bend * s.len, s.ex, s.ey);
    ctx.stroke();
  }
  ctx.beginPath();
  for (const s of segs) if (s.w < 1.8) {
    const r = s.kids ? 1.3 : 1.8;
    ctx.moveTo(s.ex + r, s.ey);
    ctx.arc(s.ex, s.ey, r, 0, TAU);
  }
  ctx.fill();
  for (const b of birds) if (b.state === 'perch') {
    if (!b.back) perchBird(b);
  } else if (b.state !== 'away') flyBird(b);
}

function frame(now) {
  const dt = Math.min(.05, (now - (last || now)) / 1000);
  last = now;
  if (!reduce) {
    t += dt;
    update(dt);
  }
  pose();
  draw();
  requestAnimationFrame(frame);
}

cv.addEventListener('pointerdown', e => {
  const x = e.clientX * (cv.width / innerWidth) / S,
    y = e.clientY * (cv.height / innerHeight) / S;
  for (const b of birds) {
    if (b.state !== 'perch') continue;
    const s = segs[perches[b.pi]];
    if (Math.hypot(s.ex - x, s.ey - y) < 260) setTimeout(() => b.state === 'perch' && depart(b, x), Math.random() * 250);
  }
  hint.classList.add('off');
});
setTimeout(() => hint.classList.add('off'), 6000);
let rt;
addEventListener('resize', () => {
  clearTimeout(rt);
  rt = setTimeout(build, 200);
});
build();
requestAnimationFrame(frame);
