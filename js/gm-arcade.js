(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const chomp = document.getElementById("gmChomp");
  if (!chomp || reduce) {
    chomp?.classList.add("is-off");
    return;
  }

  /* первый укус через 2–3 с, дальше рандом 5–15 с */
  const BITE_GAP_MIN = 5000;
  const BITE_GAP_MAX = 15000;
  const BITE_START_MIN = 2000;
  const BITE_START_MAX = 3000;

  const SIZE = 44;
  const RAIL_PAD = 14;
  const MOUTH_MS = 480;
  const HUNT_MOUTH_MS = 220;
  const HUNT_MS = 1800;
  const HUNT_OFFSET = 42;
  const HUNT_ENABLED = false; /* L06: без хаотичной охоты за курсором */
  const PREY =
    ".gm-btn, .gm-chip, .gm-dir, .gm-level, .gm-quest__step .copy, .gm-mission-item, .gm-tag, .gm-faq details summary, .gm-pick, .gm-seo__col a";

  let running = true;
  let x = 0;
  let y = 0;
  let tx = 0;
  let ty = 0;
  let angle = 90;
  let railFacing = 1; /* 1 вниз, -1 вверх — держим, пока едет */
  let mode = "rail"; /* rail | hunt | bite */
  let biteEl = null;
  let biteDone = false;
  let busyUntil = 0;
  let pointerX = window.innerWidth - 80;
  let pointerY = window.innerHeight * 0.4;
  let huntUntil = 0;
  let nextBiteAt = 0;
  let nextHuntAt = 0;
  let mouthTimer = 0;
  let firstBiteDone = false;
  const cooled = new WeakMap();

  const navOrder = ["directions", "cases", "process", "about", "prices", "stack", "contact"];
  const levels = [
    "hero",
    "directions",
    "cases",
    "process",
    "about",
    "prices",
    "dirs",
    "stack",
    "faq",
    "seo-grid",
    "contact",
  ];

  const navNodes = [...document.querySelectorAll(".gm-nav-map__node[data-nav]")];
  const navProgress = document.getElementById("gmNavProgress");

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function scheduleBite(fromNow) {
    nextBiteAt = performance.now() + (fromNow ?? rand(BITE_GAP_MIN, BITE_GAP_MAX));
  }

  function scheduleHunt(fromNow) {
    nextHuntAt = performance.now() + (fromNow ?? rand(22000, 34000));
  }

  function railX() {
    return Math.max(6, window.innerWidth - SIZE - RAIL_PAD);
  }

  function scrollYOnRail() {
    const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    const top = 100;
    const bottom = window.innerHeight - SIZE - 24;
    return top + p * (bottom - top);
  }

  function setMouthPace(fast) {
    window.clearInterval(mouthTimer);
    const ms = fast ? HUNT_MOUTH_MS : MOUTH_MS;
    mouthTimer = window.setInterval(() => chomp.classList.toggle("is-mouth-open"), ms);
  }

  function goRail() {
    mode = "rail";
    biteEl = null;
    chomp.classList.remove("is-hunt", "is-bite");
    setMouthPace(false);
    tx = railX();
    ty = scrollYOnRail();
  }

  function cooledEl(el) {
    const t = cooled.get(el);
    return t && performance.now() - t < 7000;
  }

  function firstBiteTarget() {
    return (
      document.getElementById("gmPacFirstBite") ||
      document.querySelector('.gm-hero a.gm-btn--red[href="#contact"]') ||
      document.querySelector('a.gm-btn--red[href="#contact"]')
    );
  }

  function visiblePrey(root) {
    const scope = root || document;
    return [...scope.querySelectorAll(PREY)].filter((el) => {
      if (cooledEl(el)) return false;
      const r = el.getBoundingClientRect();
      return (
        r.width > 18 &&
        r.height > 14 &&
        r.bottom > 90 &&
        r.top < window.innerHeight - 48 &&
        r.left < window.innerWidth - 20 &&
        r.right > 20
      );
    });
  }

  function pickRandomPrey(root) {
    const list = visiblePrey(root);
    if (!list.length) return null;
    return list[Math.floor(Math.random() * list.length)];
  }

  function startBite(el) {
    if (!el || performance.now() < busyUntil) return false;
    if (mode === "bite" || mode === "hunt") return false;
    biteEl = el;
    biteDone = false;
    mode = "bite";
    chomp.classList.remove("is-hunt");
    setMouthPace(true);
    const r = el.getBoundingClientRect();
    tx = Math.min(window.innerWidth - SIZE - 8, Math.max(8, r.left + r.width / 2 - SIZE / 2));
    ty = Math.min(window.innerHeight - SIZE - 8, Math.max(72, r.top + r.height / 2 - SIZE / 2));
    return true;
  }

  function startHunt() {
    if (performance.now() < busyUntil) return false;
    if (mode !== "rail") return false;
    mode = "hunt";
    huntUntil = performance.now() + HUNT_MS;
    chomp.classList.add("is-hunt");
    setMouthPace(true);
    return true;
  }

  function spawnCrumbs(el) {
    const r = el.getBoundingClientRect();
    for (let i = 0; i < 3; i += 1) {
      const c = document.createElement("span");
      c.className = "gm-crumb";
      c.style.left = `${r.left + 8 + i * 5}px`;
      c.style.top = `${r.top + 6 + i * 3}px`;
      c.style.setProperty("--cx", `${12 + i * 8}px`);
      c.style.setProperty("--cy", `${-10 - i * 6}px`);
      document.body.appendChild(c);
      window.setTimeout(() => c.remove(), 560);
    }
  }

  function spawnCursorNibble() {
    for (let i = 0; i < 2; i += 1) {
      const c = document.createElement("span");
      c.className = "gm-crumb";
      c.style.left = `${pointerX + i * 6 - 4}px`;
      c.style.top = `${pointerY + i * 4 - 8}px`;
      c.style.setProperty("--cx", `${8 + i * 10}px`);
      c.style.setProperty("--cy", `${-12 - i * 5}px`);
      document.body.appendChild(c);
      window.setTimeout(() => c.remove(), 500);
    }
  }

  function swallow(el) {
    cooled.set(el, performance.now());
    el.classList.remove("is-swallowed");
    void el.offsetWidth;
    el.classList.add("is-swallowed");
    spawnCrumbs(el);
    chomp.classList.add("is-bite");
    window.setTimeout(() => chomp.classList.remove("is-bite"), 280);
    window.setTimeout(() => el.classList.remove("is-swallowed"), 1100);
    scheduleBite(rand(BITE_GAP_MIN, BITE_GAP_MAX));
    busyUntil = performance.now() + rand(BITE_GAP_MIN, BITE_GAP_MAX);
  }

  function updateTargets() {
    const now = performance.now();

    if (mode === "bite" && biteEl) {
      const r = biteEl.getBoundingClientRect();
      if (r.width < 4) {
        goRail();
        scheduleBite();
        return;
      }
      tx = Math.min(window.innerWidth - SIZE - 8, Math.max(8, r.left + r.width / 2 - SIZE / 2));
      ty = Math.min(window.innerHeight - SIZE - 8, Math.max(72, r.top + r.height / 2 - SIZE / 2));
      return;
    }

    if (mode === "hunt") {
      if (now >= huntUntil) {
        spawnCursorNibble();
        chomp.classList.add("is-bite");
        window.setTimeout(() => chomp.classList.remove("is-bite"), 280);
        busyUntil = now + 900;
        goRail();
        scheduleHunt();
        return;
      }
      /* догоняет курсор с отступом — не садится на клик */
      const dx = pointerX - (x + SIZE / 2);
      const dy = pointerY - (y + SIZE / 2);
      const len = Math.hypot(dx, dy) || 1;
      const ox = (dx / len) * HUNT_OFFSET;
      const oy = (dy / len) * HUNT_OFFSET;
      tx = Math.min(
        window.innerWidth - SIZE - 8,
        Math.max(8, pointerX - SIZE / 2 - ox)
      );
      ty = Math.min(
        window.innerHeight - SIZE - 8,
        Math.max(72, pointerY - SIZE / 2 - oy)
      );
      return;
    }

    /* rail + расписание */
    tx = railX();
    ty = scrollYOnRail();

    if (now < busyUntil) return;

    if (now >= nextBiteAt) {
      let prey = null;
      if (!firstBiteDone) {
        firstBiteDone = true;
        prey = firstBiteTarget();
      }
      if (!prey) prey = pickRandomPrey();
      if (prey && startBite(prey)) {
        scheduleBite();
        return;
      }
      scheduleBite(4000);
    }

    if (HUNT_ENABLED && now >= nextHuntAt) {
      if (startHunt()) {
        scheduleHunt();
        return;
      }
      scheduleHunt(8000);
    }
  }

  function step() {
    if (!running) return;

    updateTargets();

    const dx = tx - x;
    const dy = ty - y;
    const dist = Math.hypot(dx, dy) || 1;
    /* rail — плавнее; bite — чуть бодрее */
    const speed = mode === "bite" ? 0.14 : mode === "hunt" ? 0.1 : 0.08;
    x += dx * speed;
    y += dy * speed;

    let face = 1;
    if (dist > 1.5) {
      if (mode === "bite" || mode === "hunt") {
        /* к цели: пасть по вектору, без зеркала — иначе «сам разворачивается» */
        angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        face = 1;
      } else {
        /* рельс: смотрит туда, куда едет (вверх/вниз), не дёргается от скролла */
        if (Math.abs(dy) > 0.6) {
          railFacing = dy > 0 ? 1 : -1;
        }
        angle = railFacing > 0 ? 90 : -90;
        face = 1;
      }
    }

    chomp.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${angle}deg) scaleX(${face})`;

    if (mode === "bite" && biteEl && dist < 28 && !biteDone) {
      biteDone = true;
      swallow(biteEl);
      window.setTimeout(() => {
        goRail();
      }, 480);
    }

    requestAnimationFrame(step);
  }

  let activeNavId = "";
  let lastSectionId = "";

  function mapSectionToNav(id) {
    if (navOrder.includes(id)) return id;
    if (id === "hero") return "directions";
    if (id === "dirs") return "cases";
    if (id === "faq" || id === "seo-grid") return "stack";
    return null;
  }

  function setActiveNav(id) {
    const navId = mapSectionToNav(id);
    if (!navId || navId === activeNavId) return;
    activeNavId = navId;
    const idx = navOrder.indexOf(navId);
    navNodes.forEach((n) => {
      const key = n.getAttribute("data-nav");
      const i = navOrder.indexOf(key);
      n.classList.toggle("is-active", key === navId);
      n.classList.toggle("is-done", i >= 0 && i < idx);
    });
    if (navProgress && idx >= 0) {
      const pct = navOrder.length <= 1 ? 0 : (idx / (navOrder.length - 1)) * 84;
      navProgress.style.width = `${pct}%`;
    }
  }

  function updateActiveFromScroll() {
    const mid = window.innerHeight * 0.32;
    let best = null;
    let bestDist = Infinity;
    levels.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 90 || r.top > window.innerHeight) return;
      const d = Math.abs(r.top - mid);
      if (d < bestDist) {
        bestDist = d;
        best = { id, el };
      }
    });
    if (!best) return;
    setActiveNav(best.id);
    const sectionChanged = best.id !== lastSectionId;
    lastSectionId = best.id;
    /* смена секции — редкий укус, не хаос */
    if (
      sectionChanged &&
      mode === "rail" &&
      performance.now() > busyUntil &&
      performance.now() >= nextBiteAt &&
      Math.random() < 0.22
    ) {
      const prey = pickRandomPrey(best.el);
      if (prey) startBite(prey);
    }
  }

  goRail();
  x = tx;
  y = ty;
  chomp.classList.add("is-on");
  /* не перехватывает клики по кнопкам */
  chomp.style.pointerEvents = "none";
  /* сразу после открытия — «Обсудить проект», дальше рандом 5–15 с */
  scheduleBite(rand(BITE_START_MIN, BITE_START_MAX));
  scheduleHunt(rand(14000, 20000));
  setMouthPace(false);
  requestAnimationFrame(step);
  updateActiveFromScroll();

  window.addEventListener(
    "pointermove",
    (e) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    },
    { passive: true }
  );

  window.addEventListener(
    "scroll",
    () => {
      if (mode === "rail") {
        tx = railX();
        ty = scrollYOnRail();
      }
      updateActiveFromScroll();
    },
    { passive: true }
  );
  window.addEventListener("resize", () => {
    if (mode === "rail") goRail();
    updateActiveFromScroll();
  });

  document.addEventListener("visibilitychange", () => {
    running = document.visibilityState === "visible";
    if (running) requestAnimationFrame(step);
  });
})();
