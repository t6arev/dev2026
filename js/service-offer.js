/* Service landings · micro conversions. lead_submit stays in leads.js. */
(function () {
  var counterId = Number(window.SITE_CONFIG && window.SITE_CONFIG.metrikaId) || 106920579;
  var started = false;

  function goal(name) {
    if (!name || typeof ym !== "function") return;
    try { ym(counterId, "reachGoal", name); } catch (_) { /* ignore */ }
  }

  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (!a) return;
    if (a.getAttribute("data-offer-cta")) goal("offer_cta");
  }, true);

  var form = document.querySelector("[data-lead-form]");
  if (form) {
    form.addEventListener("focusin", function () {
      if (started) return;
      started = true;
      goal("offer_form_start");
    });
  }
})();
