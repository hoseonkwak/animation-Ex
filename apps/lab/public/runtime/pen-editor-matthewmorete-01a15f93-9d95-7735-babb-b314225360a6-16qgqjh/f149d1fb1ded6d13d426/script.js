// JS just sets the start time + tweakpane

import { Pane } from "https://cdn.jsdelivr.net/npm/tweakpane@4.0.5/dist/tweakpane.min.js";

// Start time
const now = new Date();
document.body.style.setProperty(
  "--start",
  (now / 1000 - now.getTimezoneOffset() * 60) % 86400
);
document.body.getAnimations()[0].currentTime = 0;




// Tweakpane
const clock = document.querySelector(".clock");
const style = getComputedStyle(clock);
const css = new Proxy(
  {},
  {
    get: (target, name) => parseFloat(style.getPropertyValue(`--${name}`)),
    set: (target, name, value) => (
      document.querySelector(".clock").style.setProperty(`--${name}`, `${value}px`),
      true
    )
  }
);

const pane = new Pane({ title: "Display" });
pane.addBinding(css, "width", { min: 10, max: 150, step: 1 });
pane.addBinding(css, "height", { min: 20, max: 300, step: 1 });
pane.addBinding(css, "thickness", { min: 2, max: 30, step: 1 });
pane.addBinding(css, "gap", { min: 0, max: 30, step: 0.5 });
pane.addBinding(css, 'spacing', { min: 0, max: 60, step: 1 });