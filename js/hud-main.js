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

  /* lending (A1) первым; дальше витрина с hasPage */
  const preferred = ["lending", "site3", "site2"];
  const base = (window.caseOrder || []).filter((id) => {
    const p = window.caseData?.[id]?.page;
    return Boolean(p?.hasPage && p.url);
  });
  const order = [
    ...preferred.filter((id) => base.includes(id)),
    ...base.filter((id) => !preferred.includes(id)),
  ];

  const feature = document.getElementById("gmFeature");
  const side = document.getElementById("gmSide");
  const countEl = document.getElementById("gmCount");
  const prevBtn = document.getElementById("gmPrev");
  const nextBtn = document.getElementById("gmNext");
  let index = 0;
  let busy = false;

  const IMG_VER = "sharp3";
  const imgsOf = (d) => {
    const list = (d.images && d.images.length ? d.images : [d.img]).filter(Boolean);
    return list.slice(0, 3).map((src) => {
      const join = src.includes("?") ? "&" : "?";
      return `${src}${join}v=${IMG_VER}`;
    });
  };

  function renderFeature(i, animate) {
    if (!feature || !order.length || !window.caseData) return;
    const d = window.caseData[order[i]];
    if (!d) return;

    const paint = () => {
      const tags = (d.features || []).slice(0, 3);
      const cat = d.category || "Кейс";
      const imgs = imgsOf(d);
      /* одна крупная картинка целиком + мини снизу, без узких полосок */
      const thumbs =
        imgs.length > 1
          ? `<div class="media-thumbs" role="tablist" aria-label="Скрины кейса">${imgs
              .map(
                (src, si) =>
                  `<button type="button" class="media-thumb${si === 0 ? " is-on" : ""}" data-shot="${si}" aria-label="Скрин ${si + 1}"><img src="${src}" alt="" /></button>`
              )
              .join("")}</div>`
          : "";
      const pageUrl = d.page?.url || "#";
      const ctaLabel =
        d.page?.slug === "prodajushchiy-lending" ? "Смотреть кейс →" : "Открыть →";
      feature.innerHTML = `
        <div class="gm-feature__inner">
          <div class="media media--solo">
            <figure class="media-main">
              <img src="${imgs[0]}" alt="${d.title}" width="1600" height="750" decoding="async" fetchpriority="high" data-main />
            </figure>
            ${thumbs}
          </div>
          <div class="body">
            <div class="cat">${cat}</div>
            <h3>${d.title}</h3>
            <p>${d.desc || ""}</p>
            <div class="gm-tags">${tags.map((t) => `<span class="gm-tag">${t}</span>`).join("")}</div>
            <a class="gm-btn gm-btn--red gm-feature__cta" href="${pageUrl}">${ctaLabel}</a>
          </div>
        </div>
      `;
      const mainImg = feature.querySelector("[data-main]");
      feature.querySelectorAll(".media-thumb").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const si = Number(btn.dataset.shot) || 0;
          if (mainImg && imgs[si]) mainImg.src = imgs[si];
          feature.querySelectorAll(".media-thumb").forEach((b) => b.classList.toggle("is-on", b === btn));
        });
      });
      if (countEl) countEl.textContent = `${i + 1} / ${order.length}`;
      side?.querySelectorAll(".gm-mission-item").forEach((btn, bi) => {
        btn.classList.toggle("is-active", bi === i);
      });
    };

    if (!animate) {
      paint();
      return;
    }
    if (busy) return;
    busy = true;
    feature.classList.add("is-swap");
    window.setTimeout(() => {
      paint();
      feature.classList.remove("is-swap");
      busy = false;
    }, 200);
  }

  function renderSide() {
    if (!side || !order.length || !window.caseData) return;
    side.innerHTML = order
      .map((id, i) => {
        const d = window.caseData[id];
        const short = d.title.length > 52 ? d.title.slice(0, 50) + "…" : d.title;
        return `<button type="button" class="gm-mission-item${i === 0 ? " is-active" : ""}" data-i="${i}">${short}</button>`;
      })
      .join("");
    side.querySelectorAll(".gm-mission-item").forEach((btn) => {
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

  prevBtn?.addEventListener("click", () => go(-1));
  nextBtn?.addEventListener("click", () => go(1));
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === "ArrowRight") go(1);
  });

  renderSide();
  renderFeature(0, false);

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
