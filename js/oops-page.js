(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const track = document.getElementById("oopsTrack");
  const dotsBox = document.getElementById("oopsDots");
  const pac = document.getElementById("oopsPac");
  if (!track || !dotsBox || !pac) return;

  const STACK = [
    ["python", "Py"],
    ["go", "Go"],
    ["typescript", "TS"],
    ["fastapi", "API"],
    ["react", "RX"],
    ["postgres", "PG"],
    ["redis", "RD"],
    ["docker", "DK"],
    ["rag", "RAG"],
    ["ai", "LLM"],
    ["telegram", "TG"],
    ["seo", "SEO"],
    ["cicd", "CI"],
  ];
  const fxLayer = document.createElement("div");
  fxLayer.className = "oops-eat-fx";
  track.appendChild(fxLayer);

  const ICO_MAP = {
    python: "gm-i-python",
    go: "gm-i-go",
    typescript: "gm-i-typescript",
    fastapi: "gm-i-fastapi",
    react: "gm-i-react",
    postgres: "gm-i-postgres",
    redis: "gm-i-redis",
    docker: "gm-i-docker",
    rag: "gm-i-rag",
    ai: "gm-i-ai",
    telegram: "gm-i-telegram",
    seo: "gm-i-seo",
    cicd: "gm-i-cicd",
  };

  let dots = [];
  let lastCx = null;
  let dir = 0;
  let iconsReady = false;

  async function mountIcons() {
    try {
      const res = await fetch("/assets/icons/gm-icons.svg");
      if (!res.ok) return;
      const box = document.createElement("div");
      box.hidden = true;
      box.innerHTML = await res.text();
      document.body.prepend(box);
      iconsReady = true;
    } catch (_) {
      /* offline */
    }
  }

  function paintIcon(el, key) {
    const id = ICO_MAP[key];
    if (!id || !iconsReady) return;
    el.innerHTML = `<svg aria-hidden="true"><use href="#${id}"></use></svg>`;
  }

  function burst(atEl) {
    const r = atEl.getBoundingClientRect();
    const tr = track.getBoundingClientRect();
    const x = r.left + r.width / 2 - tr.left;
    const y = r.top + r.height / 2 - tr.top;
    const pop = document.createElement("span");
    pop.className = "oops-pop";
    pop.style.left = `${x}px`;
    pop.style.top = `${y}px`;
    for (let i = 0; i < 5; i++) {
      const c = document.createElement("i");
      c.style.setProperty("--a", `${-40 + i * 20}deg`);
      c.style.setProperty("--d", `${18 + i * 4}px`);
      pop.appendChild(c);
    }
    fxLayer.appendChild(pop);
    window.setTimeout(() => pop.remove(), 420);
  }

  function buildDots() {
    dotsBox.innerHTML = "";
    dots = [];
    const w = track.clientWidth || 320;
    const pad = 48;
    const chipW = 78;
    const gap = Math.max(110, Math.min(160, Math.floor(w / 7)));
    const usable = Math.max(0, w - pad * 2);
    const n = Math.max(4, Math.min(STACK.length, Math.floor((usable - chipW) / gap) + 1));
    for (let i = 0; i < n; i++) {
      const [key, short] = STACK[i % STACK.length];
      const d = document.createElement("span");
      d.className = "oops-dot oops-chip";
      d.style.left = `${pad + i * gap + gap / 2}px`;
      d.dataset.key = key;
      const ico = document.createElement("span");
      ico.className = "oops-chip__ico";
      ico.dataset.ico = key;
      paintIcon(ico, key);
      if (!ico.innerHTML) ico.textContent = short.slice(0, 2);
      const lab = document.createElement("b");
      lab.textContent = short;
      d.append(ico, lab);
      dotsBox.appendChild(d);
      dots.push(d);
    }
  }

  function reviveAll() {
    dots.forEach((d) => d.classList.remove("is-eaten"));
  }

  function eat() {
    const pr = pac.getBoundingClientRect();
    const tr = track.getBoundingClientRect();
    const cx = pr.left + pr.width / 2;
    const reach = Math.max(44, pr.width * 0.36);

    if (lastCx != null) {
      const delta = cx - lastCx;
      if (Math.abs(delta) > 1.2) {
        const next = delta < 0 ? -1 : 1;
        if (dir && next !== dir) reviveAll();
        dir = next;
      }
    }
    lastCx = cx;

    const nearLeft = cx - tr.left < 36;
    const nearRight = tr.right - cx < 36;

    dots.forEach((d) => {
      if (d.classList.contains("is-eaten")) return;
      const r = d.getBoundingClientRect();
      const mid = r.left + r.width / 2;
      const hit = Math.abs(mid - cx) < reach;
      const edge = (nearLeft && mid < tr.left + 70) || (nearRight && mid > tr.right - 70);
      if (hit || edge) {
        d.classList.add("is-eaten");
        burst(d);
      }
    });
  }

  mountIcons().then(() => {
    buildDots();
    dots.forEach((d) => {
      const ico = d.querySelector(".oops-chip__ico");
      if (ico) paintIcon(ico, d.dataset.key);
    });
  });

  buildDots();
  window.addEventListener("resize", () => {
    lastCx = null;
    dir = 0;
    buildDots();
    dots.forEach((d) => {
      const ico = d.querySelector(".oops-chip__ico");
      if (ico) paintIcon(ico, d.dataset.key);
    });
  });

  if (!reduce) window.setInterval(eat, 40);
})();
