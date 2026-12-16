(() => {
  const canvas = document.getElementById("gmHeroRing");
  const rotEl = document.getElementById("gmHeroRot");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const TOPICS = ["Сайты", "Внедрение ИИ", "ТГ боты", "SEO"];
  const TICKS = 42;
  const RED = "#e10600";
  const PAPER = "#efefef";
  const PANEL = "#121212";

  let progress = 0;
  let topicI = 0;
  let last = performance.now();

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const host = canvas.parentElement;
    const css = Math.min(
      420,
      Math.floor(host.clientWidth * 0.72),
      Math.floor(host.clientHeight * 0.64)
    );
    canvas.style.width = `${css}px`;
    canvas.style.height = `${css}px`;
    canvas.width = Math.floor(css * dpr);
    canvas.height = Math.floor(css * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return css;
  }
  let size = fit();
  window.addEventListener("resize", () => {
    size = fit();
  });

  function setTopic(i) {
    if (i === topicI) return;
    topicI = i;
    if (!rotEl) return;
    rotEl.classList.remove("is-in");
    rotEl.classList.add("is-out");
    window.setTimeout(() => {
      rotEl.textContent = TOPICS[topicI];
      rotEl.classList.remove("is-out");
      rotEl.classList.add("is-in");
    }, 180);
  }

  function smoothstep(a, b, x) {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  function draw(S) {
    ctx.clearRect(0, 0, S, S);
    ctx.fillStyle = PANEL;
    ctx.fillRect(0, 0, S, S);

    const cx = S / 2;
    const cy = S / 2;
    const inner = S * 0.22;
    const outer = S * 0.4;
    const fill = progress * TICKS;
    const bright = 0.3 + progress * 0.55;

    for (let i = 0; i < TICKS; i++) {
      const a = -Math.PI / 2 + (i / TICKS) * Math.PI * 2;
      const how = smoothstep(i - 0.7, i + 0.2, fill);
      const len = inner + (outer - inner) * (0.8 + how * 0.2);

      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.lineCap = "butt";
      ctx.lineWidth = Math.max(2.5, S * 0.009);

      if (how > 0.05) {
        ctx.strokeStyle = RED;
        ctx.globalAlpha = 0.45 + how * 0.55 * bright;
      } else {
        ctx.strokeStyle = PAPER;
        ctx.globalAlpha = 0.14 + bright * 0.16;
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (!reduce) {
      progress += dt * 0.05;
      if (progress >= 1) progress = 0;
      setTopic(Math.min(TOPICS.length - 1, Math.floor(progress * TOPICS.length)));
    }

    draw(size);
    requestAnimationFrame(loop);
  }

  if (rotEl) {
    rotEl.textContent = TOPICS[0];
    rotEl.classList.add("is-in");
  }
  requestAnimationFrame(loop);
})();
