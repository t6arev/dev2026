/* A1 · галерея кейсов: один большой проезд + сферы + ссылка на картинку-макет */
(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const galleries = Array.from(document.querySelectorAll("[data-gallery]"));
  if (!galleries.length) return;

  const crawling = new Set();

  function measure(stage) {
    const iframe = stage.querySelector(".g-stage__iframe");
    const port = stage.querySelector(".g-stage__port");
    if (!iframe || !port) return 0;
    try {
      const doc = iframe.contentDocument;
      if (!doc) return stage._max || 0;
      const sh = Math.max(
        doc.documentElement ? doc.documentElement.scrollHeight : 0,
        doc.body ? doc.body.scrollHeight : 0
      );
      if (sh > 200) iframe.style.height = sh + "px";
      stage._max = Math.max(0, (parseInt(iframe.style.height, 10) || sh) - port.clientHeight);
      return stage._max;
    } catch (_) {
      return stage._max || 0;
    }
  }

  function applyY(stage) {
    const el = stage.querySelector(".g-stage__mover");
    if (!el) return;
    el.style.transform = "translate3d(0," + (-(stage._y || 0)) + "px,0)";
  }

  function resetY(stage) {
    stage._y = 0;
    stage._dir = 1;
    applyY(stage);
  }

  function startCrawl(stage) {
    if (reduceMotion) return;
    if (!stage.classList.contains("is-live")) return;
    crawling.add(stage);
  }

  function stopCrawl(stage, reset) {
    crawling.delete(stage);
    if (reset) resetY(stage);
  }

  function loadStage(stage) {
    if (stage.dataset.loaded === "1") return;
    const src = stage.getAttribute("data-src");
    const iframe = stage.querySelector(".g-stage__iframe");
    if (!src || !iframe) return;
    iframe.src = src;
    stage.dataset.loaded = "1";
    iframe.addEventListener("load", () => {
      try {
        const doc = iframe.contentDocument;
        if (doc && doc.documentElement) {
          doc.documentElement.style.scrollBehavior = "auto";
          doc.documentElement.style.overflow = "hidden";
        }
        if (doc && doc.body) doc.body.style.overflow = "hidden";
      } catch (_) {}
      stage.classList.add("is-live");
      resetY(stage);
      measure(stage);
      setTimeout(() => measure(stage), 500);
      setTimeout(() => measure(stage), 1400);
      if (stage._inView !== false) startCrawl(stage);
    }, { once: true });
  }

  function setCase(stage, btn) {
    const src = btn.getAttribute("data-src");
    const name = btn.getAttribute("data-name") || "Кейс";
    const niche = btn.getAttribute("data-niche") || "";
    const preview = btn.getAttribute("data-preview") || "";
    const iframe = stage.querySelector(".g-stage__iframe");
    const nameEl = stage.querySelector(".g-stage__name");
    const nicheEl = stage.querySelector(".g-stage__niche");
    const view = stage.querySelector("[data-preview-link]");
    if (!src || !iframe) return;

    stopCrawl(stage, true);
    stage.classList.remove("is-live");
    stage.dataset.src = src;
    stage.dataset.loaded = "0";
    if (nameEl) nameEl.textContent = name;
    if (nicheEl) nicheEl.textContent = niche;
    iframe.title = name;
    if (view && preview) {
      view.href = preview;
      view.setAttribute("aria-label", "Смотреть макет: " + name);
    }
    iframe.src = src;
    stage.dataset.loaded = "1";
    iframe.addEventListener("load", () => {
      try {
        const doc = iframe.contentDocument;
        if (doc && doc.documentElement) {
          doc.documentElement.style.scrollBehavior = "auto";
          doc.documentElement.style.overflow = "hidden";
        }
        if (doc && doc.body) doc.body.style.overflow = "hidden";
      } catch (_) {}
      stage.classList.add("is-live");
      resetY(stage);
      measure(stage);
      setTimeout(() => measure(stage), 500);
      if (stage._inView !== false) startCrawl(stage);
    }, { once: true });
  }

  function tick() {
    crawling.forEach((stage) => {
      const speed = Number(stage.getAttribute("data-speed") || 0.65);
      stage._tick = (stage._tick || 0) + 1;
      if (!stage._max || stage._tick % 120 === 0) measure(stage);
      const max = stage._max || 0;
      if (max < 40) return;
      stage._y = (stage._y || 0) + speed * (stage._dir || 1);
      if (stage._y >= max) {
        stage._y = max;
        stage._dir = -1;
      } else if (stage._y <= 0) {
        stage._y = 0;
        stage._dir = 1;
      }
      applyY(stage);
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  galleries.forEach((gallery) => {
    const stage = gallery.querySelector("[data-gallery-stage]");
    /* только вкладки справа — не сам экран (у него тоже data-src) */
    const buttons = Array.from(gallery.querySelectorAll(".g-side [data-src]"));
    if (!stage) return;

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          stage._inView = entry.isIntersecting;
          if (entry.isIntersecting) {
            loadStage(stage);
            startCrawl(stage);
          } else {
            stopCrawl(stage, false);
          }
        });
      }, { rootMargin: "80px 0px", threshold: 0.1 });
      io.observe(stage);
    } else {
      loadStage(stage);
      startCrawl(stage);
    }

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.classList.contains("is-on")) return;
        buttons.forEach((b) => {
          b.classList.toggle("is-on", b === btn);
          b.setAttribute("aria-selected", b === btn ? "true" : "false");
        });
        setCase(stage, btn);
      });
    });
  });
})();
