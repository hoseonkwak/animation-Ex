import { Pane } from "tweakpane";

// Tweakpane bound straight onto the params object in main.js. Most values are
// read every frame; the callbacks cover the ones that need work on change.
export function createControls(params, worldNames, cb) {
  const pane = new Pane({ title: "manifold mandala", expanded: false });

  pane
    .addBinding(params, "world", {
      options: Object.fromEntries(worldNames.map((n, i) => [n, i])),
    })
    .on("change", (ev) => cb.onWorld(ev.value));
  pane
    .addBinding(params, "dark", { label: "dark mode" })
    .on("change", () => cb.onDark());
  pane.addBinding(params, "playing");
  pane.addButton({ title: "next world" }).on("click", () => cb.onNextWorld());
  pane.addButton({ title: "regrow" }).on("click", () => cb.onRegrow());

  const motion = pane.addFolder({ title: "motion", expanded: false });
  motion.addBinding(params, "speed", { min: 0, max: 3 });
  motion.addBinding(params, "spin", { label: "ring spin", min: 0, max: 4 });
  motion.addBinding(params, "swirl", { min: 0, max: 0.12 });
  motion.addBinding(params, "roll", { min: -0.1, max: 0.1 });
  motion.addBinding(params, "worldEvery", {
    label: "world every (s)",
    min: 0,
    max: 120,
    step: 1,
  });
  motion.addBinding(params, "regrowEvery", {
    label: "re-roll every (s)",
    min: 0.2,
    max: 10,
  });

  const camera = pane.addFolder({ title: "camera", expanded: false });
  camera
    .addBinding(params, "fov", { min: 30, max: 120, step: 1 })
    .on("change", () => cb.onFov());
  camera.addBinding(params, "autoOrbit", { label: "auto orbit" });
  camera.addBinding(params, "idleDelay", {
    label: "idle delay (s)",
    min: 0,
    max: 30,
  });
  camera.addBinding(params, "orbitSpeed", {
    label: "orbit speed",
    min: 0,
    max: 4,
  });

  const look = pane.addFolder({ title: "look", expanded: false });
  look.addBinding(params, "fog", { label: "fog distance", min: 5, max: 150 });
  look.addBinding(params, "fogDist", { label: "fog start", min: 0, max: 60 });
  look.addBinding(params, "lines", { label: "outlines", min: 0, max: 1 });
  look.addBinding(params, "ao", { label: "occlusion", min: 0, max: 1 });

  return pane;
}
