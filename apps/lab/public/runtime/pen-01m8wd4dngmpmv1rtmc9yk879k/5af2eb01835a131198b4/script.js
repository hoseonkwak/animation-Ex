const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const SCENE_WIDTH = 1000;
const SCENE_HEIGHT = 600;
const SAMPLE_STEP = 4;
const river = (x) => 302 + 26 * Math.sin(x / 96 - 0.7) + 11 * Math.sin(x / 44);
const gates = [
  { x: 155, rose: 0.23, sage: 0.70 },
  { x: 295, ink: 0.74, lilac: 0.30 },
  { x: 435, rose: 0.78, lilac: 0.60 },
  { x: 575, ink: 0.36, sage: 0.25 },
  { x: 715, rose: 0.38, sage: 0.83 },
  { x: 855, ink: 0.82, lilac: 0.22 },
];
const order = ["ink", "sage", "lilac", "rose"];
const isTop = (name) => name === "ink" || name === "rose";
const boat = document.querySelector(".skiff");
const sceneContainer = document.querySelector(".scene-container");
const stateText = document.querySelector("#state");
const hintText = document.querySelector("#hint");
const inputs = [...document.querySelectorAll("input[data-layer]")];
const defaults = Object.fromEntries(
  inputs.map((input) => [input.dataset.layer, Number(input.defaultValue) / 100])
);
const state = { ...defaults };
const target = { ...defaults };
const samples = Array.from(
  { length: SCENE_WIDTH / SAMPLE_STEP + 1 },
  (_, index) => index * SAMPLE_STEP
);
const hue = {
  ink: "#b1bfef",
  sage: "#dfeddc",
  lilac: "#efcdec",
  rose: "#ffded8",
};
const paths = {};
for (const name of order) {
  const path = document.createElementNS(SVG_NAMESPACE, "path");
  path.setAttribute("fill", "url(#" + name + "Glow)");
  path.setAttribute("stroke", hue[name]);
  path.setAttribute("stroke-opacity", "0.55");
  path.setAttribute("stroke-width", "1.3");
  document.querySelector("#banks").append(path);
  paths[name] = path;
}
document.querySelector("#current").setAttribute(
  "d",
  samples.map((x, index) => (index ? "L" : "M") + x + " " + river(x)).join(" ")
);
function profile(name, x) {
  const offset = { ink: 167, sage: 164, lilac: 198, rose: 202 }[name];
  const phase = { ink: 0.5, sage: 3, lilac: 0.9, rose: 2.7 }[name];
  const base = offset + 23 * Math.sin(x / 112 + phase) + 14 * Math.cos(x / 59 - phase);
  const lobes = gates.filter((gate) => name in gate).map((gate) => ({
    weight: Math.exp(-((x - gate.x) ** 2) / (2 * 38 ** 2)),
    ideal: gate[name],
  }));
  return { base, lobes };
}

const profiles = Object.fromEntries(
  order.map((name) => [name, samples.map((x) => profile(name, x))])
);
const edges = Object.fromEntries(
  order.map((name) => [name, new Float64Array(samples.length)])
);
const launch = 24;
const finish = 976;
let position = launch;
let lastTime;
let lastStatus = "";
let blockingLayer = null;
function paintBanks() {
  for (const name of order) {
    const top = isTop(name);
    const outer = top ? -5 : SCENE_HEIGHT + 5;
    let outline = "M-2 " + outer;

    for (let index = 0; index < samples.length; index++) {
      const x = samples[index];
      const { base, lobes } = profiles[name][index];
      let distance = base;

      for (const { weight, ideal } of lobes) {
        const error = state[name] - ideal;
        const clearance = 41 - 91 * (1 - Math.exp(-12 * error * error));
        distance -= weight * (base - clearance);
      }

      const raw = river(x) + (top ? -distance : distance);
      edges[name][index] = raw;
      const dx = (x - position) / 22;
      const shelter = Math.abs(dx) < 1 ? (1 - dx * dx) ** 2 : 0;
      const limit = river(x) + (top ? -10 : 10);
      const edge = raw + shelter * ((top ? Math.min(raw, limit) : Math.max(raw, limit)) - raw);
      outline += " L" + x + " " + edge.toFixed(2);
    }
    paths[name].setAttribute("d", outline + " L1002 " + outer + " Z");
  }
}
function obstruction(next) {
  for (let x = next - 13; x <= next + 17; x += 3) {
    const index = Math.floor(x / SAMPLE_STEP);
    const fraction = x / SAMPLE_STEP - index;
    for (const name of [...order].reverse()) {
      const edge = edges[name][index] * (1 - fraction) + edges[name][index + 1] * fraction;
      if (isTop(name) ? edge > river(x) - 9 : edge < river(x) + 9) {
        return name;
      }
    }
  }
  return "";
}
function drawBoat() {
  const slope = (river(position + 1) - river(position - 1)) / 2;
  const angle = Math.atan(
    slope * (sceneContainer.clientHeight / SCENE_HEIGHT) /
    (sceneContainer.clientWidth / SCENE_WIDTH)
  );
  boat.style.left = (position / SCENE_WIDTH) * 100 + "%";
  boat.style.top = (river(position) / SCENE_HEIGHT) * 100 + "%";
  boat.style.transform = "translate(-50%,-50%) rotate(" + angle + "rad)";
}
function setStatus(message, layer) {
  if (message !== lastStatus) {
    stateText.textContent = message;
    lastStatus = message;
  }
  const hint = layer ? ". Move the " + layer + " slider." : "";
  if (hintText.textContent !== hint) hintText.textContent = hint;
}
function tick(time) {
  const dt = Math.min((time - (lastTime ?? time)) / 1000, 0.05);
  lastTime = time;
  let changed = false;

  for (const name of order) {
    const delta = target[name] - state[name];
    if (delta !== 0) {
      state[name] += Math.abs(delta) < 0.00015 ? delta : delta * (-Math.expm1(-8 * dt));
      changed = true;
    }
  }

  if (changed || blockingLayer === null) paintBanks();
  const next = Math.min(position + dt * 49, finish);
  const layer = obstruction(next);
  if (!layer) position = next;

  if (layer !== blockingLayer) {
    for (const name of order) {
      paths[name].style.setProperty("--waiting", name === layer ? "yes" : "no");
    }
    for (const input of inputs) {
      input.closest("label").classList.toggle("is-blocked", input.dataset.layer === layer);
    }
    paintBanks();
  }

  blockingLayer = layer;
  drawBoat();
  setStatus(
    position >= finish ? "Passage complete" : layer ? "Waiting" : "Under way",
    layer
  );
  requestAnimationFrame(tick);
}
for (const input of inputs) {
  input.addEventListener("input", () => {
    target[input.dataset.layer] = Number(input.value) / 100;
  });
}
document.querySelector("#reset").addEventListener("click", () => {
  position = launch;
  blockingLayer = null;
  lastTime = undefined;
  Object.assign(state, defaults);
  Object.assign(target, defaults);
  for (const input of inputs) input.value = defaults[input.dataset.layer] * 100;
});

requestAnimationFrame(tick);
