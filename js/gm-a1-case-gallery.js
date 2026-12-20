/* A1 · галерея кейсов: один большой проезд + сферы + ссылка на картинку-макет */
(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const galleries = Array.from(document.querySelectorAll("[data-gallery]"));
  if (!galleries.length) return;

  const crawling = new Set();

  /* внутри iframe 100dvh = высота iframe → без фикса герой раздувается в чёрное */
  const CRAWL_VIEWPORTS = 1.8;
  /* рисуем макет как на широком экране и уменьшаем — иначе на телефоне узкая вёрстка и пустое окно */
  const LAYOUT_W = 1024;
  const IFRAME_H_CAP = 3600;

  function freezeIframeViewport(doc, vh) {
    if (!doc) return;
    const hero = doc.querySelector(".hero");
    const viewH = Math.max(320, Math.round(vh || 640));
    let lockHero = false;
    if (hero) {
      const ih = doc.documentElement.clientHeight || viewH;
      lockHero = hero.offsetHeight >= ih * 0.72;
    }
    let style = doc.querySelector("style[data-gallery-vh]");
    if (!style) {
      style = doc.createElement("style");
      style.setAttribute("data-gallery-vh", "1");
      (doc.head || doc.documentElement).appendChild(style);
    }
    style.textContent =
      "html,body{height:auto!important;min-height:0!important;}" +
      ".grain,.spine{position:absolute!important;}" +
      (lockHero
        ? ".hero,.hero__bg,.hero__veil{" +
          "min-height:" + viewH + "px!important;" +
          "height:" + viewH + "px!important;" +
          "max-height:" + viewH + "px!important;" +
          "}"
        : "") +
      ".hero__bg{animation:none!important;filter:grayscale(1) contrast(1.15) brightness(0.55)!important;}";
    doc.documentElement.dataset.galleryVh = "1";
  }

  function fitStage(stage) {
    const iframe = stage.querySelector(".g-stage__iframe");
    const port = stage.querySelector(".g-stage__port");
    const mover = stage.querySelector(".g-stage__mover");
    if (!iframe || !port || !mover) return 1;
    const portW = port.clientWidth || 1;
    const layoutW = Math.max(portW, LAYOUT_W);
    const scale = portW / layoutW;
    stage._scale = scale;
    stage._layoutW = layoutW;
    iframe.style.width = layoutW + "px";
    mover.style.width = layoutW + "px";
    mover.style.transformOrigin = "0 0";
    return scale;
  }

  function visibleIframeH(stage) {
    const port = stage.querySelector(".g-stage__port");
    const portH = (port && port.clientHeight) || 1;
    const scale = stage._scale || 1;
    return Math.max(1, portH / scale);
  }

  function measure(stage) {
    const iframe = stage.querySelector(".g-stage__iframe");
    const port = stage.querySelector(".g-stage__port");
    if (!iframe || !port) return 0;
    const scale = fitStage(stage);
    const viewH = visibleIframeH(stage);
    try {
      const doc = iframe.contentDocument;
      if (!doc) return stage._max || 0;

      const probe = Math.max(viewH, 640);
      iframe.style.height = probe + "px";
      void (doc.body && doc.body.offsetHeight);
      freezeIframeViewport(doc, viewH);

      const sh = Math.max(
        doc.documentElement ? doc.documentElement.scrollHeight : 0,
        doc.body ? doc.body.scrollHeight : 0
      );
      const needed = Math.round(viewH * (1 + CRAWL_VIEWPORTS) + 80);
      const capped = Math.min(Math.max(sh, viewH + 80), needed, IFRAME_H_CAP);
      iframe.style.height = capped + "px";

      const full = Math.max(0, capped - viewH);
      stage._max = Math.min(full, Math.round(viewH * CRAWL_VIEWPORTS));
      if ((stage._y || 0) > stage._max) stage._y = stage._max;
      applyY(stage);
      return stage._max;
    } catch (_) {
      return stage._max || 0;
    }
  }

  function applyY(stage) {
    const el = stage.querySelector(".g-stage__mover");
    if (!el) return;
    const s = stage._scale || 1;
    el.style.transform =
      "scale(" + s + ") translate3d(0," + (-(stage._y || 0)) + "px,0)";
  }

  function resetY(stage) {
    stage._y = 0;
    stage._dir = 1;
    applyY(stage);
  }

  function prepIframeDoc(iframe, viewH) {
    try {
      const doc = iframe.contentDocument;
      if (!doc) return;
      if (doc.documentElement) {
        doc.documentElement.style.scrollBehavior = "auto";
        doc.documentElement.style.overflow = "hidden";
      }
      if (doc.body) {
        doc.body.style.overflow = "hidden";
        doc.body.style.height = "auto";
        doc.body.style.minHeight = "0";
      }
      freezeIframeViewport(doc, viewH);
      doc.querySelectorAll("[data-reveal]").forEach((el) => {
        el.classList.add("is-in");
      });
    } catch (_) {}
  }

  function armStage(stage, iframe) {
    if (stage._armToken !== iframe.dataset.armToken) return;
    fitStage(stage);
    prepIframeDoc(iframe, visibleIframeH(stage));
    stage.classList.add("is-live");
    resetY(stage);
    measure(stage);
    setTimeout(() => {
      if (stage._armToken === iframe.dataset.armToken) measure(stage);
    }, 400);
    setTimeout(() => {
      if (stage._armToken === iframe.dataset.armToken) measure(stage);
    }, 1100);
    if (stage._inView !== false) startCrawl(stage);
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

  function wireIframe(stage, iframe, src) {
    const token = String(Date.now()) + "-" + Math.random().toString(36).slice(2, 7);
    stage._armToken = token;
    iframe.dataset.armToken = token;
    const onLoad = () => armStage(stage, iframe);
    iframe.addEventListener("load", onLoad, { once: true });
    fitStage(stage);
    iframe.src = src;
    stage.dataset.loaded = "1";
    try {
      if (
        iframe.contentDocument &&
        iframe.contentDocument.readyState === "complete" &&
        iframe.contentWindow &&
        iframe.contentWindow.location &&
        iframe.contentWindow.location.href.indexOf("about:blank") === -1
      ) {
        setTimeout(() => armStage(stage, iframe), 0);
      }
    } catch (_) {}
  }

  function loadStage(stage) {
    if (stage.dataset.loaded === "1") return;
    const src = stage.getAttribute("data-src");
    const iframe = stage.querySelector(".g-stage__iframe");
    if (!src || !iframe) return;
    wireIframe(stage, iframe, src);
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
    wireIframe(stage, iframe, src);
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
