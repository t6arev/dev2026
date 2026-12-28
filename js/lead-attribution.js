/* First-touch ad marks for the visit. Empty later pages do not overwrite. */
(function () {
  var KEY = "dev2026_ad_marks";
  var FIELDS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "yclid"];

  function readStore() {
    try {
      var raw = sessionStorage.getItem(KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function writeStore(obj) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(obj));
    } catch (_) { /* ignore quota / private mode */ }
  }

  function capture() {
    var stored = readStore();
    var params = new URLSearchParams(window.location.search || "");
    var changed = false;

    FIELDS.forEach(function (field) {
      var value = String(params.get(field) || "").trim();
      if (!value) return;
      if (!stored[field]) {
        stored[field] = value.slice(0, 200);
        changed = true;
      }
    });

    if (!stored.landing) {
      stored.landing = String(window.location.pathname || "/").slice(0, 200);
      changed = true;
    }

    if (changed) writeStore(stored);
    return stored;
  }

  window.getLeadAttribution = function () {
    var stored = capture();
    return {
      utm_source: stored.utm_source || "",
      utm_medium: stored.utm_medium || "",
      utm_campaign: stored.utm_campaign || "",
      utm_content: stored.utm_content || "",
      utm_term: stored.utm_term || "",
      yclid: stored.yclid || "",
      landing: stored.landing || String(window.location.pathname || "/")
    };
  };

  capture();
})();
