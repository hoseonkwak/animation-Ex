
// brand-new random() values, and the bloom-in animation replays.
document.querySelector(".again").addEventListener("click", () => {
  for (const sel of [".field", ".spirits"]) {
    const el = document.querySelector(sel);
    el.replaceWith(el.cloneNode(true));
  }
});