/* A1 · галерея кейсов: один большой проезд + сферы + ссылка на картинку-макет */
(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const galleries = Array.from(document.querySelectorAll("[data-gallery]"));
  if (!galleries.length) return;

  const crawling = new Set();

  /* внутри iframe 100dvh = высота iframe → без фикса герой раздувается в чёрное */
  const LAYOUT_W = 1024;
  const IFRAME_H_CAP = 8000;
  /* одна спокойная скорость для всех макетов, чуть быстрее прежней медленной */
  /* ~30% медленнее прежней 0.45 */
  const CRAWL_SPEED = 0.315;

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

  function activeIframe(stage) {
    return (
      stage.querySelector(".g-stage__iframe.is-on") ||
      stage.querySelector(".g-stage__iframe")
    );
  }

  function fitStage(stage) {
    const port = stage.querySelector(".g-stage__port");
    const mover = stage.querySelector(".g-stage__mover");
    if (!port || !mover) return 1;
    const portW = port.clientWidth || 1;
    const layoutW = Math.max(portW, LAYOUT_W);
    const scale = portW / layoutW;
    stage._scale = scale;
    stage._layoutW = layoutW;
    mover.style.width = layoutW + "px";
    mover.style.transformOrigin = "0 0";
    stage.querySelectorAll(".g-stage__iframe").forEach((iframe) => {
      iframe.style.width = layoutW + "px";
    });
    return scale;
  }

  function visibleIframeH(stage) {
    const port = stage.querySelector(".g-stage__port");
    const portH = (port && port.clientHeight) || 1;
    const scale = stage._scale || 1;
    return Math.max(1, portH / scale);
  }

  function measure(stage) {
    const iframe = activeIframe(stage);
    const port = stage.querySelector(".g-stage__port");
    if (!iframe || !port) return 0;
    fitStage(stage);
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
      const capped = Math.min(Math.max(sh, viewH + 80), IFRAME_H_CAP);
      iframe.style.height = capped + "px";

      stage._max = Math.max(0, capped - viewH);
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

  function showIframe(stage, iframe) {
    stage.querySelectorAll(".g-stage__iframe").forEach((frame) => {
      frame.classList.toggle("is-on", frame === iframe);
    });
  }

  function armStage(stage, iframe) {
    iframe.dataset.ready = "1";
    const wanted = stage.getAttribute("data-src") || "";
    if (iframe.dataset.srcKey && wanted && iframe.dataset.srcKey !== wanted) return;
    if (stage._armToken !== iframe.dataset.armToken) return;
    showIframe(stage, iframe);
    fitStage(stage);
    prepIframeDoc(iframe, visibleIframeH(stage));
    stage.classList.add("is-live");
    resetY(stage);
    measure(stage);
    setTimeout(() => {
      if (stage._armToken === iframe.dataset.armToken) measure(stage);
    }, 280);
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

  function iframeReady(iframe) {
    try {
      return (
        iframe.dataset.ready === "1" ||
        (iframe.contentDocument &&
          iframe.contentDocument.readyState === "complete" &&
          iframe.contentWindow &&
          iframe.contentWindow.location &&
          iframe.contentWindow.location.href.indexOf("about:blank") === -1)
      );
    } catch (_) {
      return iframe.dataset.ready === "1";
    }
  }

  function wireIframe(stage, iframe, src) {
    const token = String(Date.now()) + "-" + Math.random().toString(36).slice(2, 7);
    iframe.dataset.armToken = token;
    iframe.dataset.srcKey = src;
    iframe.dataset.ready = "0";
    const onLoad = () => {
      iframe.dataset.ready = "1";
      if ((stage.getAttribute("data-src") || "") === src) {
        stage._armToken = token;
        armStage(stage, iframe);
      }
    };
    iframe.addEventListener("load", onLoad, { once: true });
    fitStage(stage);
    iframe.src = src;
    try {
      if (iframeReady(iframe)) setTimeout(onLoad, 0);
    } catch (_) {}
  }

  function findIframe(stage, src) {
    return Array.from(stage.querySelectorAll(".g-stage__iframe")).find(
      (frame) => frame.dataset.srcKey === src
    );
  }

  function ensureIframe(stage, src, name) {
    let iframe = findIframe(stage, src);
    if (iframe) return iframe;
    const mover = stage.querySelector(".g-stage__mover");
    iframe = document.createElement("iframe");
    iframe.className = "g-stage__iframe";
    iframe.title = name || "Кейс";
    iframe.tabIndex = -1;
    iframe.setAttribute("loading", "eager");
    mover.appendChild(iframe);
    wireIframe(stage, iframe, src);
    return iframe;
  }

  function prefetchOthers(stage, buttons) {
    if (stage.dataset.prefetched === "1") return;
    stage.dataset.prefetched = "1";
    const run = () => {
      buttons.forEach((btn) => {
        const src = btn.getAttribute("data-src");
        const name = btn.getAttribute("data-name") || "Кейс";
        if (src) ensureIframe(stage, src, name);
      });
    };
    if ("requestIdleCallback" in window) requestIdleCallback(run, { timeout: 900 });
    else setTimeout(run, 250);
  }

  function loadStage(stage, buttons) {
    if (stage.dataset.loaded === "1") return;
    const src = stage.getAttribute("data-src");
    const iframe = activeIframe(stage);
    if (!src || !iframe) return;
    iframe.classList.add("is-on");
    stage._armToken = iframe.dataset.armToken;
    stage.dataset.loaded = "1";
    wireIframe(stage, iframe, src);
    stage._armToken = iframe.dataset.armToken;
    prefetchOthers(stage, buttons || []);
  }

  function applyCaseChrome(stage, btn) {
    const name = btn.getAttribute("data-name") || "Кейс";
    const niche = btn.getAttribute("data-niche") || "";
    const preview = btn.getAttribute("data-preview") || "";
    const nameEl = stage.querySelector(".g-stage__name");
    const nicheEl = stage.querySelector(".g-stage__niche");
    const view = stage.querySelector("[data-preview-link]");
    if (nameEl) nameEl.textContent = name;
    if (nicheEl) nicheEl.textContent = niche;
    if (view && preview) {
      view.href = preview;
      view.setAttribute("aria-label", "Смотреть макет: " + name);
    }
    const gallery = stage.closest("[data-gallery]");
    const meta = gallery && gallery.parentElement
      ? gallery.parentElement.querySelector("[data-case-meta]")
      : document.querySelector("[data-case-meta]");
    if (meta) {
      const nicheOut = meta.querySelector("[data-meta-niche]");
      const taskOut = meta.querySelector("[data-meta-task]");
      const shownOut = meta.querySelector("[data-meta-shown]");
      if (nicheOut) nicheOut.textContent = niche;
      if (taskOut) taskOut.textContent = btn.getAttribute("data-task") || "";
      if (shownOut) shownOut.textContent = btn.getAttribute("data-shown") || "";
    }
    return name;
  }

  function setStaticCase(stage, btn) {
    applyCaseChrome(stage, btn);
    const img = stage.querySelector("[data-preview-img]");
    const src = btn.getAttribute("data-preview-img") || "";
    const alt = btn.getAttribute("data-preview-alt") || ("Макет «" + (btn.getAttribute("data-name") || "") + "»");
    if (img && src) {
      img.src = src;
      img.alt = alt;
    }
  }

  function setCase(stage, btn, buttons) {
    const src = btn.getAttribute("data-src");
    if (!src) return;
    const name = applyCaseChrome(stage, btn);
    const iframe = ensureIframe(stage, src, name);
    iframe.title = name;
    stage.dataset.src = src;
    stage.dataset.loaded = "1";

    if (iframeReady(iframe)) {
      stopCrawl(stage, true);
      stage._armToken = iframe.dataset.armToken;
      armStage(stage, iframe);
    } else {
      stopCrawl(stage, false);
      stage.classList.remove("is-live");
    }
    prefetchOthers(stage, buttons || []);
  }

  function tick() {
    crawling.forEach((stage) => {
      stage._tick = (stage._tick || 0) + 1;
      if (!stage._max || stage._tick % 90 === 0) measure(stage);
      const max = stage._max || 0;
      if (max < 40) return;
      /* :hover надёжнее pointerenter — iframe/оверлеи не сбивают паузу */
      if (stage._paused || stage.matches(":hover")) return;
      stage._y = (stage._y || 0) + CRAWL_SPEED * (stage._dir || 1);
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
    const staticMode = gallery.getAttribute("data-gallery-mode") === "static";
    const buttons = Array.from(
      gallery.querySelectorAll(staticMode ? ".g-side [data-preview-img]" : ".g-side [data-src]")
    );
    if (!stage) return;

    if (staticMode) {
      const view = stage.querySelector("[data-preview-link]");
      if (view) {
        view.addEventListener("click", (event) => {
          if (event.defaultPrevented || event.button !== 0) return;
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          const href = view.getAttribute("href");
          if (!href) return;
          const popup = window.open(href, "_blank");
          if (popup) event.preventDefault();
        });
      }
      buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
          if (btn.classList.contains("is-on")) return;
          buttons.forEach((b) => {
            b.classList.toggle("is-on", b === btn);
            b.setAttribute("aria-selected", b === btn ? "true" : "false");
          });
          setStaticCase(stage, btn);
        });
      });
      return;
    }

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          stage._inView = entry.isIntersecting;
          if (entry.isIntersecting) {
            loadStage(stage, buttons);
            startCrawl(stage);
          } else {
            stopCrawl(stage, false);
          }
        });
      }, { rootMargin: "80px 0px", threshold: 0.1 });
      io.observe(stage);
    } else {
      loadStage(stage, buttons);
      startCrawl(stage);
    }

    const view = stage.querySelector("[data-preview-link]");
    if (view) {
      view.addEventListener("click", (event) => {
        if (event.defaultPrevented || event.button !== 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const href = view.getAttribute("href");
        if (!href) return;
        const popup = window.open(href, "_blank");
        if (popup) event.preventDefault();
      });
    }

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.classList.contains("is-on")) return;
        buttons.forEach((b) => {
          b.classList.toggle("is-on", b === btn);
          b.setAttribute("aria-selected", b === btn ? "true" : "false");
        });
        setCase(stage, btn, buttons);
      });
    });

    const port = stage.querySelector(".g-stage__port") || stage;
    const pauseOn = () => {
      stage._paused = true;
    };
    const pauseOff = () => {
      stage._paused = false;
    };
    port.addEventListener("pointerenter", pauseOn);
    port.addEventListener("pointerleave", pauseOff);
    port.addEventListener("mouseenter", pauseOn);
    port.addEventListener("mouseleave", pauseOff);

    window.addEventListener("a1-timer-done", () => {
      fitStage(stage);
      if (stage.classList.contains("is-live")) measure(stage);
    });
    window.addEventListener("resize", () => {
      fitStage(stage);
      if (stage.classList.contains("is-live")) measure(stage);
    });
  });
})();
