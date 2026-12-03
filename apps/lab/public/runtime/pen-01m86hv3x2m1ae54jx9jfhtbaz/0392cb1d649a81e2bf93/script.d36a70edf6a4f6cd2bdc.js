const TRAVEL_LEFT = 6.5;
const TRAVEL_RIGHT = 4.5;
const TRAVEL_UP = 2;
const TRAVEL_DOWN = 6.5;
const REACH_X = 0.3;
const REACH_Y = 0.1;
const LAG = 0.12;
const RETURN_LAG = 0.6;
const IDLE_MS = 3500;
const SQUASH = 0.12;

const poster = document.querySelector(".poster");
const cutout = poster.querySelector(".cutout");

const mouse = { x: 0, y: 0, time: -Infinity };
const look = { x: 0, y: 0 };
let last = performance.now();

function onMove(e) {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.time = performance.now();
}

addEventListener("pointermove", onMove);
addEventListener("pointerdown", onMove);

addEventListener("scroll", () => {
  if (mouse.time > -Infinity) mouse.time = performance.now();
});

if (cutout.complete) poster.classList.add("loaded");
else cutout.addEventListener("load", () => poster.classList.add("loaded"));

function aim() {
  const box = poster.getBoundingClientRect();
  const dx = mouse.x - (box.left + box.width * 0.372);
  const dy = mouse.y - (box.top + box.height * 0.21);
  let x = dx / (Math.abs(dx) + box.width * REACH_X);
  let y = dy / (Math.abs(dy) + box.width * REACH_Y);
  const length = Math.hypot(x, y);
  if (length > 1) {
    x /= length;
    y /= length;
  }
  return { x, y };
}

function frame(now) {
  const idle = now - mouse.time > IDLE_MS;
  const goal = idle ? { x: 0, y: 0 } : aim();
  const ease = 1 - Math.exp(-(now - last) / 1000 / (idle ? RETURN_LAG : LAG));
  last = now;

  look.x += (goal.x - look.x) * ease;
  look.y += (goal.y - look.y) * ease;

  poster.style.setProperty(
    "--x",
    look.x * (look.x > 0 ? TRAVEL_RIGHT : TRAVEL_LEFT),
  );
  poster.style.setProperty(
    "--y",
    look.y * (look.y > 0 ? TRAVEL_DOWN : TRAVEL_UP),
  );
  poster.style.setProperty("--squash", 1 - Math.abs(look.x) * SQUASH);

  requestAnimationFrame(frame);
}

if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  requestAnimationFrame(frame);
}
