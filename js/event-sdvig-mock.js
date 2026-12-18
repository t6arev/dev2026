(() => {
  const burger = document.getElementById("burger");
  const drawer = document.getElementById("drawer");

  if (burger && drawer) {
    burger.addEventListener("click", () => {
      const open = drawer.hasAttribute("hidden");
      if (open) drawer.removeAttribute("hidden");
      else drawer.setAttribute("hidden", "");
      burger.setAttribute("aria-expanded", String(open));
    });

    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        drawer.setAttribute("hidden", "");
        burger.setAttribute("aria-expanded", "false");
      });
    });
  }

  const wire = (formId, toastId) => {
    const form = document.getElementById(formId);
    const toast = document.getElementById(toastId);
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
  };

  wire("regForm", "regToast");
  wire("standForm", "standToast");
})();
