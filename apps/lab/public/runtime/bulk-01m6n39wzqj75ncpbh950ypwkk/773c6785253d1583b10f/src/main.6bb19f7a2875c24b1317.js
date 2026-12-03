import {
  Obj,
  Renderer,
  Program,
  Mesh,
  Uniform,
  DollyCamera,
  Triangle,
  Geometry,
  GeometryAttribute,
  Vec2,
  Vec3,
} from "wtc-gl";

import ringVert from "/runtime/bulk-01m6n39wzqj75ncpbh950ypwkk/773c6785253d1583b10f/src/shaders/ring.vert.d65d62b136a7d306983b.js";
import ringFrag from "/runtime/bulk-01m6n39wzqj75ncpbh950ypwkk/773c6785253d1583b10f/src/shaders/ring.frag.52ab5c5650a01d62a866.js";
import postFrag from "/runtime/bulk-01m6n39wzqj75ncpbh950ypwkk/773c6785253d1583b10f/src/shaders/post.frag.6a20c703ee39ba2c326a.js";
import { createSceneTarget } from "/runtime/bulk-01m6n39wzqj75ncpbh950ypwkk/773c6785253d1583b10f/src/sceneTarget.452dd0ed0df22514bf0e.js";
import { SHAPES, buildModule, rand, randInt, pick, chance } from "/runtime/bulk-01m6n39wzqj75ncpbh950ypwkk/773c6785253d1583b10f/src/shapes.7a255ce23c77587755d3.js";
import { createControls } from "/runtime/bulk-01m6n39wzqj75ncpbh950ypwkk/773c6785253d1583b10f/src/controls.9c01a7b9c06a84b7ab92.js";

const TAU = Math.PI * 2;

// --- worlds (palettes). New rings adopt the current world, so a change
// sweeps through the tunnel from the far end.
const WORLDS = [
  {
    // the reference: yellow core, green body, pink lattice
    inner: [0.98, 0.9, 0.32],
    outer: [0.6, 0.78, 0.32],
    accent: [0.93, 0.4, 0.47],
    accent2: [0.86, 0.6, 0.2],
    bg: [[1.0, 0.97, 0.88], [0.98, 0.8, 0.7], [0.82, 0.93, 0.9]],
  },
  {
    inner: [0.4, 0.88, 0.86],
    outer: [0.22, 0.46, 0.78],
    accent: [1.0, 0.55, 0.28],
    accent2: [0.96, 0.86, 0.52],
    bg: [[0.93, 0.97, 1.0], [0.8, 0.88, 0.98], [0.99, 0.9, 0.84]],
  },
  {
    inner: [0.8, 0.64, 0.96],
    outer: [0.46, 0.36, 0.76],
    accent: [0.45, 0.9, 0.7],
    accent2: [0.98, 0.76, 0.86],
    bg: [[0.97, 0.94, 1.0], [0.92, 0.84, 0.98], [0.87, 0.97, 0.93]],
  },
  {
    inner: [0.99, 0.6, 0.32],
    outer: [0.82, 0.22, 0.28],
    accent: [0.32, 0.34, 0.5],
    accent2: [0.99, 0.86, 0.56],
    bg: [[1.0, 0.95, 0.9], [0.99, 0.82, 0.74], [0.95, 0.9, 0.8]],
  },
    {
    // sorbet: mint core, sea-green body, coral lattice
    inner: [0.72, 0.96, 0.78],
    outer: [0.3, 0.7, 0.55],
    accent: [0.98, 0.45, 0.42],
    accent2: [0.99, 0.82, 0.45],
    bg: [[0.95, 1.0, 0.95], [0.86, 0.96, 0.9], [1.0, 0.9, 0.86]],
  },
  {
    // deep teal body, gold core, magenta lattice
    inner: [0.98, 0.82, 0.4],
    outer: [0.12, 0.42, 0.48],
    accent: [0.95, 0.35, 0.55],
    accent2: [0.55, 0.85, 0.92],
    bg: [[0.94, 0.98, 0.97], [0.84, 0.93, 0.93], [0.99, 0.93, 0.82]],
  },
  {
    // rose body, blush core, olive lattice
    inner: [1.0, 0.78, 0.82],
    outer: [0.86, 0.38, 0.52],
    accent: [0.36, 0.55, 0.32],
    accent2: [0.98, 0.9, 0.7],
    bg: [[1.0, 0.95, 0.95], [0.98, 0.86, 0.88], [0.9, 0.95, 0.86]],
  },
  {
    // sky body, lemon core, red lattice
    inner: [0.98, 0.96, 0.6],
    outer: [0.36, 0.62, 0.92],
    accent: [0.92, 0.3, 0.36],
    accent2: [0.7, 0.9, 0.98],
    bg: [[0.96, 0.98, 1.0], [0.86, 0.93, 1.0], [1.0, 0.98, 0.86]],
  },
  {
    // moss body, chartreuse core, lavender lattice
    inner: [0.82, 0.92, 0.5],
    outer: [0.34, 0.52, 0.28],
    accent: [0.7, 0.52, 0.92],
    accent2: [0.96, 0.72, 0.5],
    bg: [[0.97, 0.98, 0.92], [0.9, 0.94, 0.82], [0.93, 0.9, 0.98]],
  },
  {
    // muted: slate body, peach core, teal lattice
    inner: [0.98, 0.8, 0.66],
    outer: [0.42, 0.46, 0.56],
    accent: [0.2, 0.68, 0.66],
    accent2: [0.96, 0.6, 0.5],
    bg: [[0.97, 0.96, 0.95], [0.9, 0.9, 0.92], [0.98, 0.9, 0.84]],
  },
];
const WORLD_NAMES = [
  "reference",
  "lagoon",
  "lilac",
  "ember",
  "sorbet",
  "teal & gold",
  "rose",
  "sky",
  "moss",
  "muted",
];
let worldIndex = Math.floor(Math.random()*WORLDS.length);
let world = WORLDS[worldIndex];

// --- tweakables (bound to the pane)
const params = {
  world: worldIndex,
  dark: false,
  playing: true,
  speed: 1,
  spin: 1,
  swirl: 0.035,
  roll: 0.015,
  worldEvery: 45,
  regrowEvery: 2.2,
  fov: 85,
  autoOrbit: true,
  idleDelay: 5,
  orbitSpeed: 1,
  fog: 40,
  fogDist: 15,
  lines: .5,
  ao: 1,
};

// night skies are built from the world's own colours, so fog fades to a
// tinted dark rather than plain black
const skyFor = (w) =>
  params.dark
    ? [w.outer.map((v) => v * 0.2), w.accent.map((v) => v * 0.13), w.inner.map((v) => v * 0.1)]
    : w.bg;

// --- renderer
const dpr = 2;
const d = new Vec2(window.innerWidth, window.innerHeight);

const renderer = new Renderer({ dpr, width: d.width, height: d.height });
const { gl } = renderer;
gl.getExtension("EXT_color_buffer_float");
document.body.appendChild(gl.canvas);

// Orbit / zoom / pan around the mandala. Starts head-on so it reads as a mandala.
const camera = new DollyCamera(
  {
    element: gl.canvas,
    target: new Vec3(0, 0, 0),
    minDistance: 8,
    maxDistance: 180,
    ease: 0.12,
    inertia: 0.85,
  },
  { fov: params.fov, near: 0.3, far: 800, aspect: d.width / d.height },
);
camera.setPosition(-25, 20, 25);

// --- uniforms (keys are the GLSL names)
const uniforms = {
  u_time: new Uniform({ name: "time", value: 0, kind: "float" }),
  u_roll: new Uniform({ name: "roll", value: 0, kind: "float" }),
  u_swirl: new Uniform({ name: "swirl", value: 0.02, kind: "float" }),
  u_resolution: new Uniform({ name: "resolution", value: d.scaleNew(dpr).array, kind: "float_vec2" }),
  u_dpr: new Uniform({ name: "dpr", value: dpr, kind: "float" }),
  u_fog: new Uniform({ name: "fog", value: params.fog, kind: "float" }),
  u_fogStart: new Uniform({ name: "fogStart", value: 0, kind: "float" }),
  u_tA: new Uniform({ name: "tA", value: [0, 0, 0, 1], kind: "float_vec4" }),
  u_tB: new Uniform({ name: "tB", value: [1, 0, 0, 0], kind: "float_vec4" }),
  u_tC: new Uniform({ name: "tC", value: [0, 0, 0, 0], kind: "float_vec4" }),
  u_tD: new Uniform({ name: "tD", value: [0, 0, 0, 0], kind: "float_vec4" }),
  u_tCol: new Uniform({ name: "tCol", value: [1, 1, 1], kind: "float_vec3" }),
  u_bgA: new Uniform({ name: "bgA", value: [...skyFor(world)[0]], kind: "float_vec3" }),
  u_bgB: new Uniform({ name: "bgB", value: [...skyFor(world)[1]], kind: "float_vec3" }),
  u_bgC: new Uniform({ name: "bgC", value: [...skyFor(world)[2]], kind: "float_vec3" }),
  b_scene: new Uniform({ name: "scene", value: null, kind: "texture" }),
  b_normal: new Uniform({ name: "normal", value: null, kind: "texture" }),
  u_lines: new Uniform({ name: "lines", value: params.lines, kind: "float" }),
  u_ao: new Uniform({ name: "ao", value: params.ao, kind: "float" }),
  u_dark: new Uniform({ name: "dark", value: params.dark ? 1 : 0, kind: "float" }),
  // near-camera fade is off here; the behind samplers just reuse the scene
  b_behind: new Uniform({ name: "behind", value: null, kind: "texture" }),
  b_behindNormal: new Uniform({ name: "behindNormal", value: null, kind: "texture" }),
  u_nearFade: new Uniform({ name: "nearFade", value: [0, 0], kind: "float_vec2" }),
  u_clipRadius: new Uniform({ name: "clipRadius", value: 0, kind: "float" }),
  u_tanFov: new Uniform({ name: "tanFov", value: 1, kind: "float" }),
};

const ringProgram = new Program(gl, {
  vertex: ringVert,
  fragment: ringFrag,
  uniforms,
  cullFace: null, // mirrored modules flip winding
});

// --- rings
// A compact funnel: ring i sits at a fixed radius slot, small rings deep at
// the back, wide rings near the front. Head-on it reads as a mandala.
const RING_COUNT = 30;
const RING_STEP = 1.15; // radius step between slots
const R_MIN = 2.5;
const DEPTH = 26; // front-to-back extent of the funnel

const scene = new Obj();
const rings = [];

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const jitter = (c, j) => c.map((v) => Math.min(1, Math.max(0, v + rand(-j, j))));

function configureRing(ring) {
  const name = pick(Object.keys(SHAPES));
  const shape = SHAPES[name];

  const R = R_MIN + ring.index * RING_STEP + rand(-0.35, 0.35);
  const z = (ring.index / (RING_COUNT - 1) - 0.5) * DEPTH + rand(-0.6, 0.6);
  const wTarget = rand(1.5, 3.4);
  let N = Math.max(8, Math.round((TAU * R) / wTarget / 4) * 4);
  const w = (TAU * R) / N;

  const B = buildModule(name, w);

  const t01 = ring.index / (RING_COUNT - 1);
  let col = mix(world.inner, world.outer, t01);
  // pink lattice lives on the outside; gold accents are occasional
  const outer = ring.index >= RING_COUNT - 4;
  if (outer && (shape.accent || chance(0.6))) col = world.accent;
  else if (shape.accent ? chance(0.4) : chance(0.12)) col = world.accent2;
  col = jitter(col, 0.04);

  const twistTurns = chance(0.25) ? pick([1, 2, 3, -1, -2, 10]) : 0;

  // a few "hero" rings at a time: bigger modules, big slow undulation
  const heroes = rings.filter((r) => r !== ring && r.cfg?.hero).length;
  const hero = heroes < 3 && chance(0.3);
  const size = hero ? rand(1.6, 4.3) : 1;

  // radial petals (in/out) and axial ripple (forward/back); frequencies are
  // integers so the wave closes seamlessly around the ring
  const waveF = hero ? pick([3, 4, 6]) : pick([0, 2, 3, 4, 5, 6, 8]);
  const waveA = waveF ? (hero ? rand(0.08, 1.16) : rand(0.03, 0.12)) : 0;
  const zWaveA = hero ? rand(1.5, 3.5) : chance(0.7) ? rand(0.3, 1.8) : 0;

  ring.cfg = {
    name,
    R,
    N,
    z,
    hero,
    size,
    spin: rand(0, TAU),
    spinSpeed: rand(0.02, 0.12) * (ring.index % 2 ? 1 : -1),
    tA: [R, z, 0, 0],
    tB: [N, waveA, waveF, rand(-1, 1) * shape.tilt],
    tC: [twistTurns, zWaveA, pick([2, 3, 4, 5, 6]), chance(0.5) ? 1 : 0],
    tD: [chance(0.6) ? rand(0.05, 0.25) : 0, rand(0, TAU), pick([1, 2, 3, 4, 6]), rand(0.6, 1.6)],
    col,
  };

  // geometry: module verts + per-instance slot/random
  const inst = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) inst.set([i, Math.random()], i * 2);
  const geometry = new Geometry(gl, {
    position: new GeometryAttribute({ size: 3, data: new Float32Array(B.positions) }),
    normal: new GeometryAttribute({ size: 3, data: new Float32Array(B.normals) }),
    inst: new GeometryAttribute({ size: 2, data: inst, instanced: 1 }),
  });

  if (ring.mesh) {
    disposeGeometry(ring.mesh.geometry);
    ring.mesh.geometry = geometry;
  } else {
    ring.mesh = new Mesh(gl, { geometry, program: ringProgram, frustumCulled: false });
    // per-ring uniforms are pushed into the shared program right before draw
    ring.mesh.addBeforeRender(() => {
      const c = ring.cfg;
      uniforms.u_tA.value = c.tA;
      uniforms.u_tB.value = c.tB;
      uniforms.u_tC.value = c.tC;
      uniforms.u_tD.value = c.tD;
      uniforms.u_tCol.value = c.col;
    });
    ring.mesh.setParent(scene);
  }
}

function disposeGeometry(geometry) {
  for (const key in geometry.attributes) {
    const buf = geometry.attributes[key].buffer;
    if (buf) gl.deleteBuffer(buf);
  }
}

// Rings regrow: shrink to nothing, re-roll their module, unfold again.
for (let i = 0; i < RING_COUNT; i++) {
  const ring = { index: i, scale: 0, target: 1, regrowAt: null };
  configureRing(ring);
  rings.push(ring);
}

// --- post
// colour+depth and normals, read by the post pass
let sceneTarget = createSceneTarget(gl, d.width * dpr, d.height * dpr);

const postMesh = new Mesh(gl, {
  geometry: new Triangle(gl),
  program: new Program(gl, {
    vertex: `#version 300 es
in vec3 position;
void main() { gl_Position = vec4(position, 1.0); }`,
    fragment: postFrag,
    uniforms,
    depthTest: false,
  }),
});

// --- resize
function resize() {
  d.reset(window.innerWidth, window.innerHeight);
  renderer.dimensions = d;
  uniforms.u_resolution.value = d.scaleNew(dpr).array;
  camera.perspective({ aspect: d.width / d.height });
  sceneTarget = createSceneTarget(gl, d.width * dpr, d.height * dpr, sceneTarget);
}
window.addEventListener("resize", resize);

// --- interaction
let time = 0;
let worldTimer = 0; // time since the world last changed
let regrowTimer = 0; // time since a single ring last re-rolled
let skyRate = 0.25; // sky easing rate; spikes briefly on a dark mode toggle

// regrow every ring in a wave from the centre outward
function regrowWave(stagger = 0.08) {
  rings.forEach((r) => (r.regrowAt = time + r.index * stagger));
}
function setWorld(i) {
  if (i === worldIndex) return;
  worldIndex = i;
  world = WORLDS[worldIndex];
  params.world = worldIndex;
  worldTimer = 0;
  regrowWave();
  pane.refresh();
}
const nextWorld = () => setWorld((worldIndex + 1) % WORLDS.length);

let appliedDark = null;
function applyDark() {
  if (params.dark === appliedDark) return;
  const first = appliedDark === null;
  appliedDark = params.dark;
  document.documentElement.classList.toggle("dark", params.dark);
  if (!first) skyRate = 2;
  pane.refresh();
}

const pane = createControls(params, WORLD_NAMES, {
  onWorld: setWorld,
  onNextWorld: nextWorld,
  onRegrow: () => regrowWave(0.04),
  onDark: applyDark,
  onFov: () => camera.perspective({ fov: params.fov }),
});
applyDark();

// a click (not a drag-to-orbit) switches world
const down = new Vec2();
gl.canvas.addEventListener("pointerdown", (e) => down.reset(e.clientX, e.clientY));
gl.canvas.addEventListener("pointerup", (e) => {
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) nextWorld();
});
window.addEventListener("keydown", (e) => {
  if (e.target instanceof HTMLInputElement) return; // typing into the pane
  if (e.code === "Space") {
    params.playing = !params.playing;
    pane.refresh();
  }
  if (e.code === "KeyR") regrowWave(0.04);
  if (e.code === "KeyD") {
    params.dark = !params.dark;
    applyDark();
  }
});

// --- auto orbit
// After params.idleDelay seconds without input the camera drifts along a
// Lissajous path in front of the mandala. It starts idle, so it orbits from
// the first frame. Any pointer or wheel input hands control straight back.
const ORBIT = {
  azAmp: 0.955, // radians either side of head-on (left/right)
  elAmp: 0.602, // radians above/below (up/down)
  azRate: 0.09, // rad/s of the sine argument; 0.09 : 0.13 gives a slow-closing figure
  elRate: 0.13,
  elPhase: 10.7,
  follow: 2.6, // how quickly the camera chases the path point (1/s)
  ramp: 0.4, // how quickly the orbit takes hold once idle (1/s)
};
let idleFor = params.idleDelay; // start idle
let pointerHeld = false;
let autoBlend = 0; // 0 = user owns the camera, 1 = orbit fully in charge
let orbitT = 0; // only advances while orbiting, so the path never jumps

const markActive = () => {
  idleFor = 0;
  autoBlend = 0; // drop out immediately so we never fight a drag
};
gl.canvas.addEventListener("pointerdown", () => {
  pointerHeld = true;
  markActive();
});
gl.canvas.addEventListener("pointermove", (e) => {
  if (e.buttons) markActive();
});
window.addEventListener("pointerup", () => {
  pointerHeld = false;
  markActive();
});
gl.canvas.addEventListener("wheel", markActive, { passive: true });

function updateAutoOrbit(dt) {
  idleFor = pointerHeld ? 0 : idleFor + dt;
  if (!params.autoOrbit) {
    autoBlend = 0;
    return;
  }
  if (idleFor < params.idleDelay) return;

  autoBlend += (1 - autoBlend) * (1 - Math.exp(-dt * ORBIT.ramp));
  orbitT += dt * autoBlend * params.orbitSpeed;

  const p = camera.position;
  const t = camera.target;
  const ox = p.x - t.x;
  const oy = p.y - t.y;
  const oz = p.z - t.z;
  // keep whatever zoom the user left us at
  const dist = Math.hypot(ox, oy, oz) || 1;

  // +z is "in front": azimuth swings around y, elevation tips up/down
  const az = ORBIT.azAmp * Math.sin(orbitT * ORBIT.azRate);
  const el = ORBIT.elAmp * Math.sin(orbitT * ORBIT.elRate + ORBIT.elPhase);
  const gx = dist * Math.sin(az) * Math.cos(el);
  const gy = dist * Math.sin(el);
  const gz = dist * Math.cos(az) * Math.cos(el);

  // chase the path point, then push back out to the same radius so the
  // linear step doesn't slowly dolly us inward
  const k = 1 - Math.exp(-dt * ORBIT.follow * autoBlend);
  let nx = ox + (gx - ox) * k;
  let ny = oy + (gy - oy) * k;
  let nz = oz + (gz - oz) * k;
  const s = dist / (Math.hypot(nx, ny, nz) || 1);
  camera.setPosition(t.x + nx * s, t.y + ny * s, t.z + nz * s);
}

// --- loop
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  // paused freezes the mandala, but the camera, sky and pane stay live
  const tdt = params.playing ? dt * params.speed : 0;
  time += tdt;

  worldTimer += tdt;
  if (params.worldEvery > 0 && worldTimer >= params.worldEvery) nextWorld();
  // and every so often a single ring re-rolls
  regrowTimer += tdt;
  if (regrowTimer >= params.regrowEvery) {
    regrowTimer = 0;
    pick(rings).regrowAt = time;
  }

  uniforms.u_time.value = time;
  uniforms.u_roll.value = time * params.roll;

  // the vortex slowly winds and unwinds
  uniforms.u_swirl.value = params.swirl * Math.sin(time * 0.07);

  const ke = 1 - Math.exp(-tdt * 5);
  for (const ring of rings) {
    if (ring.regrowAt !== null && time >= ring.regrowAt) {
      ring.target = 0;
      ring.regrowAt = null;
    }
    ring.scale += (ring.target - ring.scale) * ke;
    if (ring.target === 0 && ring.scale < 0.02) {
      configureRing(ring);
      ring.target = 1;
    }
    ring.cfg.spin += ring.cfg.spinSpeed * params.spin * tdt;
    ring.cfg.tA = [ring.cfg.R, ring.cfg.z, ring.cfg.spin, ring.scale * ring.cfg.size];
  }

  // ease the sky toward the current world (quickly after a dark mode toggle)
  skyRate += (0.25 - skyRate) * (1 - Math.exp(-dt * 0.8));
  const k = 1 - Math.exp(-dt * skyRate);
  const sky = skyFor(world);
  ["u_bgA", "u_bgB", "u_bgC"].forEach((key, i) => {
    uniforms[key].value = mix(uniforms[key].value, sky[i], k);
  });
  uniforms.u_dark.value += ((params.dark ? 1 : 0) - uniforms.u_dark.value) * (1 - Math.exp(-dt * 2));

  uniforms.u_fog.value = params.fog;
  uniforms.u_lines.value = params.lines;
  uniforms.u_ao.value = params.ao;

  updateAutoOrbit(dt);
  camera.update();
  // fog starts just in front of the mandala, wherever the camera is
  uniforms.u_fogStart.value = Math.max(0, camera.position.distance(camera.target) - params.fogDist);

  gl.clearColor(0, 0, 0, 0);
  uniforms.u_tanFov.value = Math.tan((camera.fov * Math.PI) / 360);
  renderer.render({ scene, camera, target: sceneTarget });
  uniforms.b_scene.value = sceneTarget.textures[0];
  uniforms.b_normal.value = sceneTarget.textures[1];
  uniforms.b_behind.value = sceneTarget.textures[0];
  uniforms.b_behindNormal.value = sceneTarget.textures[1];
  renderer.render({ scene: postMesh, clear: false });
}
requestAnimationFrame(frame);