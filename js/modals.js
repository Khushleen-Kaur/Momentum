window.MomentumModals = (() => {
  const root = () => document.getElementById("modalRoot");
  let previousFocus = null;

  function iconButton(label) {
    return `<button class="icon-button modal-close" type="button" aria-label="${label}">
      <svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>
    </button>`;
  }

  function open(html, options = {}) {
    previousFocus = document.activeElement;
    root().innerHTML = html;
    root().classList.remove("closing");
    root().classList.add("open");
    const first = root().querySelector(options.focusSelector || "input, select, textarea, button");
    if (first) requestAnimationFrame(() => first.focus());
  }

  function close() {
    if (!root().classList.contains("open")) return;
    root().classList.add("closing");
    setTimeout(() => {
      root().classList.remove("open", "closing");
      root().innerHTML = "";
      if (previousFocus && document.contains(previousFocus)) previousFocus.focus();
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 180);
  }

  function confirm(title, message, confirmLabel = "Confirm", dangerous = false) {
    return new Promise(resolve => {
      open(`
        <div class="modal confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirmTitle">
          <div class="modal-header"><h2 id="confirmTitle">${MomentumUtils.escape(title)}</h2>${iconButton("Close dialog")}</div>
          <div class="modal-body"><p>${MomentumUtils.escape(message)}</p></div>
          <div class="modal-footer">
            <button class="secondary-button confirm-cancel" type="button">Cancel</button>
            <button class="${dangerous ? "danger-button" : "primary-button"} confirm-action" type="button">${MomentumUtils.escape(confirmLabel)}</button>
          </div>
        </div>`);
      root().querySelector(".confirm-cancel").addEventListener("click", () => { close(); resolve(false); });
      root().querySelector(".confirm-action").addEventListener("click", () => { close(); resolve(true); });
    });
  }

  root().addEventListener("click", event => {
    if (event.target === root() || event.target.closest(".modal-close")) close();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && root().classList.contains("open")) close();
    if (event.key === "Tab" && root().classList.contains("open")) {
      const focusable = [...root().querySelectorAll("button, input, textarea, select, [tabindex]:not([tabindex='-1'])")]
        .filter(element => !element.disabled);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

  return { open, close, confirm };
})();
