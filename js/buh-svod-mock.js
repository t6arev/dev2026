(function () {
  var form = document.getElementById("leadForm");
  var toast = document.getElementById("leadToast");
  var bot = document.getElementById("siteBot");
  var feed = document.getElementById("botFeed");
  var botForm = document.getElementById("botForm");
  var openers = document.querySelectorAll("[data-bot-open]");
  var closer = document.querySelector("[data-bot-close]");
  var fab = document.querySelector(".bot-fab");

  var replies = {
    tariff:
      "ИП на УСН 6% — от 3 500 ₽/мес (до 25 документов). ООО на УСН — от 8 400 ₽. ООО на ОСНО — от 19 500 ₽. Цена в договоре.",
    price:
      "ООО на УСН — от 8 400 ₽ в месяц при объёме до 60 документов. Если объём меняется — согласовываем заранее.",
    consult:
      "Первая консультация бесплатно. Обычно отвечаем в рабочий день. Форма на странице или Telegram / WhatsApp.",
    docs:
      "Первичные документы передаёте удобным способом — обрабатываем, отражаем в учёте и готовим отчётность.",
    default:
      "Записал. Для точного ответа лучше короткая консультация: форма ниже или Telegram / WhatsApp.",
  };

  function openBot() {
    if (!bot) return;
    bot.hidden = false;
    if (fab) fab.classList.add("is-open");
    var input = bot.querySelector('input[name="msg"]');
    if (input) input.focus();
  }

  function closeBot() {
    if (!bot) return;
    bot.hidden = true;
    if (fab) fab.classList.remove("is-open");
  }

  function addMsg(text, who) {
    if (!feed) return;
    var el = document.createElement("div");
    el.className = "bot-msg bot-msg--" + (who || "bot");
    if (who === "bot") {
      el.innerHTML = '<span class="bot-msg__meta">помощник</span><p></p>';
      el.querySelector("p").textContent = text;
    } else {
      el.textContent = text;
    }
    feed.appendChild(el);
    feed.scrollTop = feed.scrollHeight;
  }

  function answer(key, userText) {
    if (userText) addMsg(userText, "user");
    addMsg(replies[key] || replies.default, "bot");
  }

  openers.forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      openBot();
    });
  });

  if (closer) closer.addEventListener("click", closeBot);

  if (botForm) {
    botForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var input = botForm.querySelector('input[name="msg"]');
      if (!input || !input.value.trim()) return;
      var text = input.value.trim();
      input.value = "";
      var key = "default";
      var low = text.toLowerCase();
      if (low.indexOf("тариф") !== -1 || low.indexOf("подойд") !== -1) key = "tariff";
      else if (low.indexOf("стоим") !== -1 || low.indexOf("цена") !== -1 || low.indexOf("сколько") !== -1)
        key = "price";
      else if (low.indexOf("консульт") !== -1 || low.indexOf("заявк") !== -1) key = "consult";
      else if (low.indexOf("документ") !== -1 || low.indexOf("выписк") !== -1) key = "docs";
      answer(key, text);
    });
  }

  if (!form) return;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!toast) return;
    toast.hidden = false;
    window.setTimeout(function () {
      toast.hidden = true;
    }, 2200);
  });
})();
