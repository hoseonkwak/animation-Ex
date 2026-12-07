const stage = document.querySelector("#stage");
const replay = document.querySelector("#replay");
const video = document.querySelector(".sky-video");

replay.addEventListener("click", () => {
  stage.classList.add("replaying");
  void stage.offsetWidth;
  stage.classList.remove("replaying");

  if (video && video.readyState >= 2) video.currentTime = 0;
});

if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) video?.pause();
