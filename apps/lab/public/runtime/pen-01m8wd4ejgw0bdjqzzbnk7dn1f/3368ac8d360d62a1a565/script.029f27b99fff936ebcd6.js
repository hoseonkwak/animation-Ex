const WORD_CENTER = 117.06;

const WORDS = {
  "game-boy": {
    label: "GAME BOY",
    left: 33.33,
    right: 200.79,
    sweep: 1.82,
    glare: [16, 223.4, 1.15],
    subtitle: "#nintendo",
    subtitleGlare: [55.7, 191.3, 0.58],
  },
  "code-pen": {
    label: "CODE PEN",
    left: 37.57,
    right: 196.55,
    sweep: 1.8,
    glare: [20.3, 219.2, 1.11],
    subtitle: "#rbtnguyen",
    subtitleGlare: [47.7, 199.3, 0.65],
  },
};

let tl;

function letterTimeline(letter) {
  const center = Number(letter.dataset.x);
  const startX = center - WORD_CENTER;
  const clusterX = (WORD_CENTER + 8 - center) * 0.35;

  return gsap
    .timeline()
    .set(letter, {
      visibility: "visible",
      svgOrigin: "0 0",
      x: startX,
      y: 110,
      scale: 3.4,
      skewX: 0,
      "--amount": 0.25,
      "--hue": 300,
    })
    .to(letter, { scale: 1, duration: 1, ease: "power3.out" }, 0)
    .to(letter, { x: clusterX, duration: 0.4, ease: "power2.out" }, 0)
    .to(letter, { x: 0, duration: 0.36, ease: "sine.in" }, 0.43)
    .to(letter, { y: -24.5, duration: 0.3, ease: "power2.out" }, 0)
    .to(letter, { y: 0, duration: 0.23, ease: "power1.in" }, 0.3)
    .to(letter, { "--amount": 1, duration: 0.12, ease: "power1.in" }, 0)
    .to(letter, { skewX: -10.06, duration: 0.1, ease: "power1.inOut" }, 0.07)
    .to(letter, { "--hue": 600, duration: 0.64, ease: "none" }, 0.15)
    .to(letter, { y: -9.5, duration: 0.18, ease: "power2.out" }, 0.75)
    .to(letter, { y: 0, duration: 0.17, ease: "power2.in" }, 0.93)
    .to(letter, { y: -3, duration: 0.06, ease: "power2.out" }, 1.1)
    .to(letter, { y: 0, duration: 0.06, ease: "power2.in" }, 1.16);
}

function buildTimeline(word, key) {
  const timeline = gsap.timeline({ paused: true });

  gsap.utils.toArray(`.word[data-word="${key}"] .letter`).forEach((letter, i) => {
    timeline.add(letterTimeline(letter), 0.38 + i * 0.083);
  });

  timeline.fromTo(word.subtitle, { opacity: 0 }, { opacity: 1, duration: 0.22, ease: "none" }, 0.03);

  timeline.set("#sweep", { visibility: "visible" }, 1.8);
  timeline.fromTo(
    "#sweep-gradient",
    { attr: { x1: word.left - 380, x2: word.left } },
    { attr: { x1: word.right, x2: word.right + 380 }, duration: word.sweep, ease: "none" },
    1.8,
  );

  const [glareFrom, glareTo, glareDuration] = word.glare;
  const [subFrom, subTo, subDuration] = word.subtitleGlare;
  timeline.fromTo("#glare-word", { x: glareFrom }, { x: glareTo, duration: glareDuration, ease: "none" }, 2.0);
  timeline.fromTo("#glare-subtitle", { x: subFrom }, { x: subTo, duration: subDuration, ease: "none" }, 2.56);
  timeline.set("#glare-word", { visibility: "visible" }, 2.0);
  timeline.set("#glare-subtitle", { visibility: "visible" }, 2.56);

  return timeline;
}

const replayButton = document.querySelector("#replay");
const playButton = document.querySelector("#play");
const scrubber = document.querySelector("#scrubber");

const stage = document.querySelector(".stage");
const wordButtons = document.querySelectorAll(".words button");
const wordText = document.querySelector(".word-text");

function updateScrubber() {
  scrubber.value = tl.time();
  scrubber.style.setProperty("--progress", `${tl.progress() * 100}%`);
}

function showWord(key) {
  const word = WORDS[key];
  tl?.kill();
  gsap.set(".letter, .glare, #sweep", { clearProps: "all" });

  stage.querySelectorAll("[data-word]").forEach((el) => {
    el.setAttribute("display", el.dataset.word === key ? "inline" : "none");
  });
  wordButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.word === key));
  });
  stage.setAttribute("aria-label", `${word.label} boot animation`);
  wordText.textContent = word.label;
  wordText.style.setProperty("--left", word.left);
  wordText.style.setProperty("--right", word.right);

  tl = buildTimeline(word, key);
  tl.eventCallback("onUpdate", updateScrubber);
  tl.eventCallback("onComplete", () => (playButton.textContent = "Play"));
  scrubber.max = tl.duration();

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    tl.progress(1);
    playButton.textContent = "Play";
    updateScrubber();
  } else {
    play();
  }
}

wordButtons.forEach((button) => {
  button.addEventListener("click", () => showWord(button.dataset.word));
});

function play() {
  if (tl.progress() === 1) tl.restart();
  else tl.play();
  playButton.textContent = "Pause";
  syncSound();
}

function pause() {
  tl.pause();
  playButton.textContent = "Play";
  syncSound();
}

replayButton.addEventListener("click", () => {
  tl.restart();
  playButton.textContent = "Pause";
  syncSound();
});
playButton.addEventListener("click", () => (tl.isActive() ? pause() : play()));
scrubber.addEventListener("input", () => {
  pause();
  tl.seek(Number(scrubber.value));
  updateScrubber();
});

const canvas = document.querySelector("#pixels");
const ctx = canvas.getContext("2d");
const pixelToggle = document.querySelector("#pixelate");
const frame = new Image();
let drawing = false;

async function drawPixels() {
  if (drawing) return;
  drawing = true;
  try {
    const markup = new XMLSerializer().serializeToString(stage);
    frame.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(markup);
    await frame.decode();
    ctx.drawImage(frame, 0, 0);
  } finally {
    drawing = false;
  }
}

function updatePixelate() {
  canvas.hidden = !pixelToggle.checked;
  if (pixelToggle.checked) gsap.ticker.add(drawPixels);
  else gsap.ticker.remove(drawPixels);
}

pixelToggle.addEventListener("change", updatePixelate);
updatePixelate();

const sound = document.querySelector("#sound");
const soundToggle = document.querySelector("#sound-on");

function syncSound() {
  if (soundToggle.checked && !tl.paused() && tl.progress() < 1) {
    sound.currentTime = tl.time();
    sound.play().catch(() => {});
  } else if (tl.paused()) {
    sound.pause();
  }
}

soundToggle.addEventListener("change", () => {
  if (soundToggle.checked) syncSound();
  else sound.pause();
});

showWord("code-pen");
