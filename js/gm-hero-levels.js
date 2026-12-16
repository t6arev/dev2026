(() => {
  const rotEl = document.getElementById("gmHeroRot");
  const tiles = Array.from(document.querySelectorAll(".ls-tile"));
  if (!tiles.length) return;

  const TOPICS = [
    "Веб-проекты",
    "ИИ-решения",
    "Telegram-ботов",
    "Цифровые продукты",
  ];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STEP_MS = 3800;
  let topicI = 0;
  let timer = 0;

  function setTopic(i, animateWord) {
    topicI = ((i % TOPICS.length) + TOPICS.length) % TOPICS.length;

    tiles.forEach((tile, idx) => {
      tile.classList.toggle("is-play", idx === topicI);
    });

    if (!rotEl) return;
    if (!animateWord) {
      rotEl.textContent = TOPICS[topicI];
      rotEl.classList.remove("is-out");
      rotEl.classList.add("is-in");
      return;
    }

    rotEl.classList.remove("is-in");
    rotEl.classList.add("is-out");
    window.setTimeout(() => {
      rotEl.textContent = TOPICS[topicI];
      rotEl.classList.remove("is-out");
      rotEl.classList.add("is-in");
    }, 220);
  }

  setTopic(0, false);

  if (reduce) return;

  timer = window.setInterval(() => {
    setTopic(topicI + 1, true);
  }, STEP_MS);

  window.addEventListener("beforeunload", () => {
    window.clearInterval(timer);
  });
})();
