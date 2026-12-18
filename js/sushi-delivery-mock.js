(function () {
  var form = document.getElementById("orderForm");
  var toast = document.getElementById("orderToast");
  var setSelect = document.getElementById("setSelect");
  var hits = document.querySelectorAll(".hits__item[data-set]");
  var rooms = document.querySelectorAll(".book__room[data-room]");

  function pickRoom(value) {
    if (!setSelect) return;
    setSelect.value = value;
    rooms.forEach(function (btn) {
      var on = btn.getAttribute("data-room") === value;
      btn.classList.toggle("is-on", on);
      var mark = btn.querySelector(".book__room-mark");
      if (on && !mark) {
        var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("class", "book__room-mark");
        svg.setAttribute("viewBox", "0 0 88 44");
        svg.setAttribute("aria-hidden", "true");
        svg.innerHTML =
          '<path d="M8 24c3-16 30-20 52-12 16 6 28 2 26 12-2 12-26 16-50 12C18 33 5 34 8 24Z" />';
        btn.appendChild(svg);
      }
      if (!on && mark) mark.remove();
    });
  }

  rooms.forEach(function (btn) {
    btn.addEventListener("click", function () {
      pickRoom(btn.getAttribute("data-room"));
    });
  });

  hits.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var value = btn.getAttribute("data-set");
      hits.forEach(function (el) {
        el.classList.toggle("is-marked", el === btn);
      });
      if (setSelect && value) {
        // меню не зал — просто крутим к форме
      }
      var order = document.getElementById("order");
      if (order) order.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!toast) return;
      toast.classList.add("is-on");
      window.setTimeout(function () {
        toast.classList.remove("is-on");
      }, 2200);
    });
  }

})();
