(() => {
  const items = document.querySelectorAll(".biz__item");
  const preview = document.getElementById("bizPreview");

  items.forEach((item) => {
    const activate = () => {
      items.forEach((el) => el.classList.remove("is-on"));
      item.classList.add("is-on");
      const src = item.getAttribute("data-img");
      if (preview && src) preview.src = src;
    };
    item.addEventListener("mouseenter", activate);
    item.addEventListener("focus", activate);
    item.addEventListener("click", activate);
  });

  const form = document.getElementById("leadForm");
  const toast = document.getElementById("leadToast");
  if (!form || !toast) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    toast.hidden = false;
    form.reset();
    window.clearTimeout(toast._t);
    toast._t = window.setTimeout(() => {
      toast.hidden = true;
    }, 4000);
  });
})();
