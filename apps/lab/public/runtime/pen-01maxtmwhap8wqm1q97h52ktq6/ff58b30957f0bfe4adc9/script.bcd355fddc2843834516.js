const dog = document.getElementById("dog");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let pos = 0;

function trot() {
  // Pick a new random spot that's a real walk away
  let target;
  do {
    target = Math.random() * 100;
  } while (Math.abs(target - pos) < 10);

  const goingBack = target < pos;
  const needsTurn = goingBack !== dog.classList.contains("flip");
  dog.classList.toggle("flip", goingBack);

  // Wait for the turn-around before setting off
  setTimeout(
    () => {
      dog.style.transitionDuration = Math.abs(target - pos) * 0.09 + "s";
      dog.classList.add("walking");
      dog.style.offsetDistance = target + "%";
      pos = target;
    },
    needsTurn ? 320 : 0
  );
}

dog.addEventListener("transitionend", (e) => {
  if (e.propertyName !== "offset-distance") return;
  dog.classList.remove("walking");
  setTimeout(trot, 500 + Math.random() * 1500); // sniff around, then go again
});

if (!reduced) setTimeout(trot, 600);
