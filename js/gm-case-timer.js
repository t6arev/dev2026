(() => {
  const canvas = document.getElementById("gTimerRing");
  const numEl = document.getElementById("gTimerNum");
  const aside = document.getElementById("timerAside");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TOTAL = 60;
  const TICKS = 48;
  const RED = "#e10600";
  const PAPER = "#d8d4cb";
  const INK = "#0a0a0a";

  let left = TOTAL;
  let running = !reduce;
  let pausedByHide = false;
  let last = performance.now();
  let doneFired = false;
  let raf = 0;

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const host = canvas.parentElement;
    const css = Math.min(280, Math.floor(host.clientWidth), Math.floor(host.clientHeight || 280));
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
    draw(size);
  });

  function fireDone() {
    if (doneFired) return;
    doneFired = true;
    window.dispatchEvent(new CustomEvent("a1-timer-done"));
  }

  function draw(S) {
    ctx.clearRect(0, 0, S, S);
    const cx = S / 2;
    const cy = S / 2;
    const inner = S * 0.28;
    const outer = S * 0.44;
    const remain = left / TOTAL;

    ctx.beginPath();
    ctx.arc(cx, cy, outer + S * 0.02, 0, Math.PI * 2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();

    for (let i = 0; i < TICKS; i++) {
      const a = -Math.PI / 2 + (i / TICKS) * Math.PI * 2;
      const lit = i / TICKS < remain;
      const len = lit ? outer : inner + (outer - inner) * 0.55;

      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.lineWidth = Math.max(2.5, S * 0.012);
      ctx.strokeStyle = lit ? RED : PAPER;
      ctx.globalAlpha = lit ? 1 : 0.55;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    if (numEl) {
      const sec = Math.max(0, Math.ceil(left));
      numEl.textContent = String(sec).padStart(2, "0");
      numEl.classList.toggle("is-low", sec <= 10 && sec > 0);
      numEl.classList.toggle("is-done", sec <= 0);
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const alive = aside ? !aside.hidden : true;
    if (alive && running && left > 0) {
      left = Math.max(0, left - dt);
      if (left <= 0) {
        running = false;
        fireDone();
      }
    }
    if (alive) draw(size);
    raf = requestAnimationFrame(loop);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (running) {
        running = false;
        pausedByHide = true;
      }
    } else if (pausedByHide && left > 0 && !(aside && aside.hidden)) {
      running = true;
      pausedByHide = false;
      last = performance.now();
    }
  });

  canvas.addEventListener("click", () => {
    if (aside?.hidden) return;
    left = TOTAL;
    running = true;
    pausedByHide = false;
    doneFired = false;
    last = performance.now();
  });

  draw(size);
  raf = requestAnimationFrame(loop);
})();
