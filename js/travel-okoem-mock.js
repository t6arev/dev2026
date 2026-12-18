(function () {
  var form = document.getElementById("leadForm");
  var toast = document.getElementById("leadToast");
  var win = document.getElementById("assist");
  var toggle = document.getElementById("assistToggle");
  var body = document.getElementById("assistBody");
  var stepEl = document.getElementById("assistStep");
  var leadEl = document.getElementById("assistLead");
  var nextBtn = document.getElementById("assistNext");
  var backBtn = document.getElementById("assistBack");
  var openers = document.querySelectorAll("[data-open-assist]");

  var answers = {};
  var step = 0;
  var hint = "";

  var questions = [
    {
      key: "when",
      q: "Когда удобнее?",
      opts: ["выходные", "новый год", "весна / лето", "гибко"],
    },
    {
      key: "who",
      q: "С кем едете?",
      opts: ["один", "вдвоём", "семья", "друзья"],
    },
    {
      key: "vibe",
      q: "Какой ритм?",
      opts: ["тихо", "экскурсии", "природа", "города"],
    },
    {
      key: "move",
      q: "Как ехать?",
      opts: ["автобус", "поезд", "самолёт", "любой"],
    },
    {
      key: "budget",
      q: "Бюджет на человека?",
      opts: ["до 30 тыс.", "30–50", "от 50", "не знаю"],
    },
    {
      key: "zone",
      q: "Куда тянет?",
      opts: ["северо-запад", "города РФ", "горы / юг", "дальше"],
    },
  ];

  function openWin(preset) {
    if (preset) hint = preset;
    if (hint) answers.hint = hint;
    win.classList.add("is-open");
    body.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    if (step === 0 && !stepEl.innerHTML) renderStep();
  }

  function closeWin() {
    win.classList.remove("is-open");
    body.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
  }

  function toggleWin() {
    if (body.hidden) openWin("");
    else closeWin();
  }

  function renderStep() {
    if (step >= questions.length) {
      renderResult();
      return;
    }
    var item = questions[step];
    leadEl.textContent = step + 1 + " / " + questions.length;
    var html =
      '<p style="margin:0 0 8px;font-family:var(--font-display);font-size:1.15rem">' +
      item.q +
      '</p><div class="assist__opts">';
    item.opts.forEach(function (opt) {
      var on = answers[item.key] === opt ? " is-on" : "";
      html +=
        '<button type="button" class="' +
        on.trim() +
        '" data-opt="' +
        opt.replace(/"/g, "&quot;") +
        '">' +
        opt +
        "</button>";
    });
    html += "</div>";
    stepEl.innerHTML = html;
    backBtn.hidden = step === 0;
    nextBtn.textContent = step === questions.length - 1 ? "собрать" : "дальше";
    nextBtn.hidden = false;

    stepEl.querySelectorAll("[data-opt]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        answers[item.key] = btn.getAttribute("data-opt");
        stepEl.querySelectorAll("[data-opt]").forEach(function (b) {
          b.classList.toggle("is-on", b === btn);
        });
      });
    });
  }

  function renderResult() {
    var lines = [
      answers.hint ? "Интерес: " + answers.hint : null,
      answers.when ? "Срок: " + answers.when : null,
      answers.who ? "Состав: " + answers.who : null,
      answers.vibe ? "Ритм: " + answers.vibe : null,
      answers.move ? "Дорога: " + answers.move : null,
      answers.budget ? "Бюджет: " + answers.budget : null,
      answers.zone ? "Зона: " + answers.zone : null,
    ].filter(Boolean);

    leadEl.textContent = "Черновик";
    stepEl.innerHTML =
      '<div class="assist__result"><strong>Готово.</strong><br>' +
      lines.join("<br>") +
      "<br><br>Дальше — заявка ниже.</div>";
    nextBtn.textContent = "к заявке";
    backBtn.hidden = false;
  }

  if (toggle) toggle.addEventListener("click", toggleWin);

  openers.forEach(function (el) {
    el.addEventListener("click", function () {
      step = 0;
      answers = {};
      openWin(el.getAttribute("data-hint") || "");
      renderStep();
    });
  });

  nextBtn.addEventListener("click", function () {
    if (step >= questions.length) {
      closeWin();
      var lead = document.getElementById("lead");
      if (lead) lead.scrollIntoView({ behavior: "smooth" });
      return;
    }
    var key = questions[step].key;
    if (!answers[key]) return;
    step += 1;
    renderStep();
  });

  backBtn.addEventListener("click", function () {
    if (step > 0) {
      step -= 1;
      renderStep();
    }
  });

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!toast) return;
      toast.hidden = false;
      window.setTimeout(function () {
        toast.hidden = true;
        form.reset();
      }, 2200);
    });
  }

  /* для витрины кейса: ?open=1 — форма подбора сразу открыта */
  try {
    var q = new URLSearchParams(window.location.search);
    if (q.get("open") === "1" || q.get("embed") === "1") {
      openWin("");
      renderStep();
    }
  } catch (err) {}
})();
