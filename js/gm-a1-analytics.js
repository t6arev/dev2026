/* A1 landing · extra Metrika signals. Does not replace lead_submit or Direct goal 514816070. */
(function () {
  var counterId = Number(window.SITE_CONFIG && window.SITE_CONFIG.metrikaId) || 106920579;
  var sent = {};

  function reachGoal(goal) {
    if (!goal || sent[goal] && goal === "a1_price_view") return;
    if (typeof ym !== "function") return;
    try {
      ym(counterId, "reachGoal", goal);
    } catch (_) { /* ignore */ }
    sent[goal] = true;
  }

  function isT6arevTelegramLink(href) {
    var raw = String(href || "").trim();
    if (!raw) return false;
    if (/^tg:/i.test(raw)) return /t6arev/i.test(raw);
    try {
      var u = new URL(raw, window.location.origin);
      var host = (u.hostname || "").replace(/^www\./i, "").toLowerCase();
      if (host !== "t.me") return false;
      var path = (u.pathname || "").replace(/\/+$/, "").toLowerCase();
      return path === "/t6arev";
    } catch (_) {
      return /(?:^|\/\/)(?:www\.)?t\.me\/t6arev(?:[/?#]|$)/i.test(raw);
    }
  }

  var priceSeen = false;
  function watchPrice() {
    if (priceSeen) return;
    var target = document.querySelector("#hero .g-hero__price") || document.querySelector("#hero .g-h1--offer span") || document.getElementById("price");
    if (!target) return;
    var mark = function () {
      if (priceSeen) return;
      priceSeen = true;
      if (typeof ym === "function") {
        try { ym(counterId, "reachGoal", "a1_price_view"); } catch (_) { /* ignore */ }
      }
    };
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            mark();
            io.disconnect();
          }
        });
      }, { threshold: 0.4 });
      io.observe(target);
    } else {
      mark();
    }
  }

  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (!a) return;
    if (a.getAttribute("data-a1-cta") === "primary" || a.getAttribute("data-a1-cta") === "header") {
      if (typeof ym === "function") {
        try { ym(counterId, "reachGoal", "a1_cta_primary"); } catch (_) { /* ignore */ }
      }
    }
    if (isT6arevTelegramLink(a.getAttribute("href"))) {
      if (typeof ym === "function") {
        try { ym(counterId, "reachGoal", "a1_telegram_click"); } catch (_) { /* ignore */ }
      }
    }
  }, true);

  var form = document.getElementById("a1LeadForm");
  var formStarted = false;
  if (form) {
    form.addEventListener("focusin", function () {
      if (formStarted) return;
      formStarted = true;
      if (typeof ym === "function") {
        try { ym(counterId, "reachGoal", "a1_form_start"); } catch (_) { /* ignore */ }
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", watchPrice);
  } else {
    watchPrice();
  }
})();
