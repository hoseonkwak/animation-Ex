const container3 = document.querySelector(".container-3");

let transitioning = false;

container3.addEventListener("mouseenter", async () => {
  if (transitioning || container3.classList.contains("hovered")) return;
  transitioning = true;
  const t = document.startViewTransition(() => {
    container3.classList.add("hovered");
  });
  await t.finished;
  transitioning = false;
});

container3.addEventListener("mouseleave", async () => {
  if (transitioning || !container3.classList.contains("hovered")) return;
  transitioning = true;
  const t = document.startViewTransition(() => {
    container3.classList.remove("hovered");
  });
  await t.finished;
  transitioning = false;
});