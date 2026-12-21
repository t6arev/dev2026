(() => {
  const ICO_MAP = {
    python: "gm-i-python",
    go: "gm-i-go",
    typescript: "gm-i-typescript",
    fastapi: "gm-i-fastapi",
    react: "gm-i-react",
    postgres: "gm-i-postgres",
    redis: "gm-i-redis",
    celery: "gm-i-celery",
    docker: "gm-i-docker",
    api: "gm-i-api",
    rag: "gm-i-rag",
    ai: "gm-i-ai",
    cicd: "gm-i-cicd",
    telegram: "gm-i-telegram",
    web: "gm-i-web",
    bots: "gm-i-bots",
    seo: "gm-i-seo",
    arrow: "gm-i-arrow",
    check: "gm-i-check",
    help: "gm-i-help",
  };

  async function mountIcons() {
    const mount = document.getElementById("gmIconMount");
    try {
      const res = await fetch("assets/icons/gm-icons.svg");
      if (!res.ok) return;
      const svg = await res.text();
      if (mount) mount.innerHTML = svg;
      else {
        const box = document.createElement("div");
        box.hidden = true;
        box.innerHTML = svg;
        document.body.prepend(box);
      }
    } catch (_) {
      /* offline / file protocol — skip */
    }

    document.querySelectorAll("[data-ico]").forEach((el) => {
      const id = ICO_MAP[el.dataset.ico];
      if (!id || el.querySelector("svg")) return;
      el.innerHTML = `<svg aria-hidden="true"><use href="#${id}"></use></svg>`;
    });
  }

  mountIcons();

  /* lending (A1) первым; на главной только 4 — иначе мини уезжают ниже премьеры */
  const preferred = ["lending", "site3", "site2", "bot2"];
  const base = (window.caseOrder || []).filter((id) => {
    const p = window.caseData?.[id]?.page;
    return Boolean(p?.hasPage && p.url);
  });
  const orderFull = [
    ...preferred.filter((id) => base.includes(id)),
    ...base.filter((id) => !preferred.includes(id)),
  ];
  const order = orderFull.slice(0, 4);

  const feature = document.getElementById("gmFeature");
  const side = document.getElementById("gmSide");
  const countEl = document.getElementById("gmCount");
  const prevBtn = document.getElementById("gmPrev");
  const nextBtn = document.getElementById("gmNext");
  let index = 0;
  let busy = false;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const IMG_VER = "sharp3";
  /* спокойный проезд до конца (~70–80 сек в одну сторону на длинных макетах) */
  /* одна спокойная скорость для всех превью, чуть быстрее прежней медленной */
  /* ~30% медленнее прежней 0.45 */
  const CRAWL_SPEED = 0.315;

  const LAYOUT_W = 1024;
  const IFRAME_H_CAP = 3600;

  function freezeIframeViewport(doc, vh) {
    if (!doc) return;
    const viewH = Math.max(320, Math.round(vh || 640));
    const hero = doc.querySelector(".hero, .hx-hero, .screen, .frame-hero");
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
        ? ".hero,.hero__bg,.hero__veil,.hx-hero,.screen,.frame-hero{" +
          "min-height:" + viewH + "px!important;" +
          "height:" + viewH + "px!important;" +
          "max-height:" + viewH + "px!important;" +
          "}"
        : "");
    doc.documentElement.dataset.galleryVh = "1";
  }

  function fitHomeStage() {
    const port = feature?.querySelector("[data-stage-port]");
    const iframe = feature?.querySelector("[data-stage-iframe]");
    const mover = feature?.querySelector("[data-stage-mover]");
    if (!port || !mover) return 1;
    if (!iframe) {
      stageState.scale = 1;
      mover.style.width = "";
      mover.style.transformOrigin = "";
      return 1;
    }
    const portW = port.clientWidth || 1;
    const layoutW = Math.max(portW, LAYOUT_W);
    const scale = portW / layoutW;
    stageState.scale = scale;
    iframe.style.width = `${layoutW}px`;
    mover.style.width = `${layoutW}px`;
    mover.style.transformOrigin = "0 0";
    return scale;
  }

  function homeViewH() {
    const port = feature?.querySelector("[data-stage-port]");
    const portH = port?.clientHeight || 1;
    const scale = stageState.scale || 1;
    return Math.max(1, portH / scale);
  }

  const imgsOf = (d) => {
    const list = (d.images && d.images.length ? d.images : [d.img]).filter(Boolean);
    return list.slice(0, 3).map((src) => {
      const join = src.includes("?") ? "&" : "?";
      return `${src}${join}v=${IMG_VER}`;
    });
  };

  const stageState = {
    y: 0,
    dir: 1,
    max: 0,
    tick: 0,
    live: false,
    raf: 0,
    scale: 1,
    paused: false,
  };

  function stopStageCrawl() {
    stageState.live = false;
    if (stageState.raf) {
      cancelAnimationFrame(stageState.raf);
      stageState.raf = 0;
    }
  }

  function applyStageY() {
    const mover = feature?.querySelector("[data-stage-mover]");
    if (!mover) return;
    const s = stageState.scale || 1;
    mover.style.transform = `scale(${s}) translate3d(0, ${-stageState.y}px, 0)`;
  }

  function measureStage() {
    if (!feature) return 0;
    const port = feature.querySelector("[data-stage-port]");
    const iframe = feature.querySelector("[data-stage-iframe]");
    const img = feature.querySelector("[data-stage-img]");
    if (!port) return 0;
    const portH = port.clientHeight || 1;

    if (iframe) {
      try {
        const doc = iframe.contentDocument;
        if (!doc) return stageState.max;
        fitHomeStage();
        const viewH = homeViewH();
        const probe = Math.max(viewH, 640);
        iframe.style.height = `${probe}px`;
        void (doc.body && doc.body.offsetHeight);
        freezeIframeViewport(doc, viewH);
        const sh = Math.max(
          doc.documentElement?.scrollHeight || 0,
          doc.body?.scrollHeight || 0
        );
        const capped = Math.min(Math.max(sh, viewH + 80), IFRAME_H_CAP);
        iframe.style.height = `${capped}px`;
        stageState.max = Math.max(0, capped - viewH);
        if (stageState.y > stageState.max) stageState.y = stageState.max;
        applyStageY();
        return stageState.max;
      } catch (_) {
        return stageState.max;
      }
    }

    if (img) {
      fitHomeStage();
      const h = img.getBoundingClientRect().height || img.naturalHeight || 0;
      stageState.max = Math.max(0, h - portH);
      if (stageState.y > stageState.max) stageState.y = stageState.max;
      applyStageY();
      return stageState.max;
    }
    return 0;
  }

  function tickStage() {
    if (!stageState.live || reduceMotion) return;
    stageState.tick += 1;
    if (!stageState.max || stageState.tick % 90 === 0) measureStage();
    const max = stageState.max || 0;
    if (stageState.y > max) stageState.y = max;
    if (max < 40) {
      stageState.raf = requestAnimationFrame(tickStage);
      return;
    }
    if (!stageState.paused && !(feature && feature.matches(":hover"))) {
      stageState.y += CRAWL_SPEED * stageState.dir;
      if (stageState.y >= max) {
        stageState.y = max;
        stageState.dir = -1;
      } else if (stageState.y <= 0) {
        stageState.y = 0;
        stageState.dir = 1;
      }
    }
    applyStageY();
    stageState.raf = requestAnimationFrame(tickStage);
  }

  function startStageCrawl() {
    stopStageCrawl();
    if (reduceMotion) return;
    if (stageState.inView === false) return;
    stageState.live = true;
    stageState.raf = requestAnimationFrame(tickStage);
  }

  if (feature && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          stageState.inView = en.isIntersecting;
          if (en.isIntersecting) startStageCrawl();
          else stopStageCrawl();
        });
      },
      { threshold: 0.2, rootMargin: "40px 0px" }
    );
    io.observe(feature);
  } else {
    stageState.inView = true;
  }

  function bindStageMedia() {
    const iframe = feature?.querySelector("[data-stage-iframe]");
    const img = feature?.querySelector("[data-stage-img]");
    stageState.y = 0;
    stageState.dir = 1;
    stageState.max = 0;
    stageState.tick = 0;
    applyStageY();

    if (iframe) {
      const onReady = () => {
        try {
          const doc = iframe.contentDocument;
          if (doc?.documentElement) {
            doc.documentElement.style.scrollBehavior = "auto";
            doc.documentElement.style.overflow = "hidden";
          }
          if (doc?.body) {
            doc.body.style.overflow = "hidden";
            doc.body.style.height = "auto";
            doc.body.style.minHeight = "0";
          }
          fitHomeStage();
          freezeIframeViewport(doc, homeViewH());
          doc?.querySelectorAll("[data-reveal]").forEach((el) => {
            el.classList.add("is-in");
          });
        } catch (_) {}
        measureStage();
        setTimeout(measureStage, 400);
        setTimeout(measureStage, 1200);
        startStageCrawl();
      };
      iframe.addEventListener("load", onReady, { once: true });
      try {
        if (
          iframe.contentDocument &&
          iframe.contentDocument.readyState === "complete" &&
          iframe.src &&
          iframe.src.indexOf("about:blank") === -1
        ) {
          setTimeout(onReady, 0);
        }
      } catch (_) {}
      return;
    }

    if (img) {
      const go = () => {
        measureStage();
        startStageCrawl();
      };
      if (img.complete) go();
      else img.addEventListener("load", go, { once: true });
    }
  }

  function renderFeature(i, animate) {
    if (!feature || !order.length || !window.caseData) return;
    const d = window.caseData[order[i]];
    if (!d) return;

    const paint = () => {
      stopStageCrawl();
      const cat = d.category || "Кейс";
      const imgs = imgsOf(d);
      const pageUrl = d.page?.url || "#";
      const ctaLabel =
        d.page?.slug === "prodajushchiy-lending" ? "Смотреть кейс →" : "Открыть →";
      const mock = d.previewMock;
      const titleOnStage = d.previewLabel || d.title;
      const media = mock
        ? `<div class="gm-stage__mover" data-stage-mover>
             <iframe class="gm-stage__iframe" data-stage-iframe title="${titleOnStage}" src="${mock}" loading="eager" tabindex="-1"></iframe>
           </div>`
        : `<div class="gm-stage__mover" data-stage-mover>
             <img class="gm-stage__img" data-stage-img src="${imgs[0]}" alt="${d.title}" decoding="async" fetchpriority="high" />
           </div>`;

      feature.innerHTML = `
        <div class="gm-stage__port" data-stage-port>${media}</div>
        <div class="gm-stage__fade" aria-hidden="true"></div>
        <span class="gm-stage__niche">${cat}</span>
        <p class="gm-stage__name">${titleOnStage}</p>
        <a class="gm-stage__cta" href="${pageUrl}">${ctaLabel}</a>
      `;
      bindStageMedia();
      if (countEl) countEl.textContent = `${i + 1} / ${order.length}`;
      side?.querySelectorAll(".gm-mission-shot").forEach((btn, bi) => {
        btn.classList.toggle("is-active", bi === i);
        btn.setAttribute("aria-selected", bi === i ? "true" : "false");
      });
    };

    if (!animate) {
      paint();
      return;
    }
    if (busy) return;
    busy = true;
    paint();
    busy = false;
  }

  function renderSide() {
    if (!side || !order.length || !window.caseData) return;
    side.innerHTML = order
      .map((id, i) => {
        const d = window.caseData[id];
        const shot = imgsOf(d)[0];
        const label = d.category || "Кейс";
        return `<button type="button" class="gm-mission-shot${i === 0 ? " is-active" : ""}" data-i="${i}" role="tab" aria-selected="${i === 0 ? "true" : "false"}">
          <span class="gm-mission-shot__img"><img src="${shot}" alt="" loading="lazy" decoding="async" /></span>
          <strong>${label}</strong>
        </button>`;
      })
      .join("");
    side.querySelectorAll(".gm-mission-shot").forEach((btn) => {
      btn.addEventListener("click", () => {
        index = Number(btn.dataset.i) || 0;
        renderFeature(index, true);
      });
    });
  }

  function go(delta) {
    if (!order.length) return;
    index = (index + delta + order.length) % order.length;
    renderFeature(index, true);
  }

  const homePort = feature?.querySelector("[data-stage-port]") || feature;
  const pauseHomeOn = () => {
    stageState.paused = true;
  };
  const pauseHomeOff = () => {
    stageState.paused = false;
  };
  homePort?.addEventListener("pointerenter", pauseHomeOn);
  homePort?.addEventListener("pointerleave", pauseHomeOff);
  homePort?.addEventListener("mouseenter", pauseHomeOn);
  homePort?.addEventListener("mouseleave", pauseHomeOff);

  prevBtn?.addEventListener("click", () => go(-1));
  nextBtn?.addEventListener("click", () => go(1));
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === "ArrowRight") go(1);
  });

  renderSide();
  renderFeature(0, false);
  order.forEach((id) => {
    const src = imgsOf(window.caseData[id] || {})[0];
    if (!src) return;
    const img = new Image();
    img.src = src;
  });

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* мягкое появление секций — без вспышек */
  const nodes = document.querySelectorAll("[data-reveal]");
  if (reduce) nodes.forEach((n) => n.classList.add("is-in"));
  else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    nodes.forEach((n) => io.observe(n));
  }

  /* soft-path: выбор формата в brief */
  const picks = document.querySelectorAll(".gm-pick");
  const briefOut = document.getElementById("gmBriefOut");
  const briefCta = document.getElementById("gmBriefCta");
  const pickCopy = {
    bots: "Ок, смотрим ботов и Mini App — ниже кейсы, вилка от 10 000 ₽.",
    ai: "Ок, ИИ под задачу — кейсы по агентам и внедрению ниже.",
    web: "Ок, сайт или сервис — кейсы и сроки в блоке ниже.",
  };
  picks.forEach((btn) => {
    btn.addEventListener("click", () => {
      picks.forEach((b) => b.classList.toggle("is-on", b === btn));
      const key = btn.dataset.pick || "";
      if (briefOut) {
        briefOut.hidden = false;
        briefOut.textContent = pickCopy[key] || "Ок, покажу подходящие кейсы.";
      }
      if (briefCta) {
        briefCta.textContent =
          key === "bots"
            ? "Написать про бота →"
            : key === "ai"
              ? "Написать про ИИ →"
              : key === "web"
                ? "Написать про сайт →"
                : "Написать бесплатно →";
      }
      const go = btn.dataset.go;
      if (go) {
        const target = document.querySelector(go);
        target?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  /* process quest unlock + rail fill + current pulse */
  const steps = document.querySelectorAll("[data-step]");
  const railFill = document.getElementById("gmQuestFill");
  function setRail(n) {
    if (!railFill || !steps.length) return;
    const pct = Math.max(0, Math.min(1, n / Math.max(steps.length - 1, 1))) * 100;
    railFill.style.height = `${pct}%`;
  }
  function setCurrent(idx) {
    steps.forEach((s, i) => s.classList.toggle("is-current", i === idx));
  }
  if (steps.length) {
    if (reduce) {
      steps.forEach((s) => s.classList.add("is-on"));
      setRail(steps.length - 1);
      setCurrent(steps.length - 1);
    } else {
      let unlocked = -1;
      const pio = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (!en.isIntersecting) return;
            const list = [...steps];
            const idx = list.indexOf(en.target);
            list.slice(0, idx + 1).forEach((s, i) => {
              window.setTimeout(() => {
                s.classList.add("is-on");
                unlocked = Math.max(unlocked, i);
                setRail(unlocked);
                setCurrent(unlocked);
              }, i * 160);
            });
          });
        },
        { threshold: 0.45, rootMargin: "0px 0px -10% 0px" }
      );
      steps.forEach((s) => pio.observe(s));
    }
  }

  /* exit-intent / dwell informer: >10s and leaving */
  const exit = document.getElementById("gmExit");
  const exitClose = document.getElementById("gmExitClose");
  const exitCta = document.getElementById("gmExitCta");
  const KEY = "gm_exit_shown_v4";
  let armed = false;
  let shown = false;

  window.setTimeout(() => {
    armed = true;
  }, 10000);

  function showExit() {
    if (shown || !armed || !exit) return;
    if (sessionStorage.getItem(KEY)) return;
    shown = true;
    sessionStorage.setItem(KEY, "1");
    exit.hidden = false;
  }

  function hideExit() {
    if (exit) exit.hidden = true;
  }

  document.addEventListener("mouseout", (e) => {
    if (e.clientY <= 0) showExit();
  });

  exitClose?.addEventListener("click", hideExit);
  exitCta?.addEventListener("click", hideExit);
  exit?.addEventListener("click", (e) => {
    if (e.target === exit) hideExit();
  });
})();
