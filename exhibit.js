// Folder tabs + screenshot lightbox for exhibit pages.
document.documentElement.classList.add("js");

document.querySelectorAll(".tabs").forEach((root) => {
  const tabs = [...root.querySelectorAll('[role="tab"]')];
  const panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));

  function select(i, focus) {
    tabs.forEach((t, j) => {
      const on = i === j;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      panels[j].hidden = !on;
    });
    if (focus) tabs[i].focus();
    if (focus !== null) history.replaceState(null, "", "#" + panels[i].id);
  }

  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(i, false));
    t.addEventListener("keydown", (e) => {
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (k) { e.preventDefault(); select((i + k + tabs.length) % tabs.length, true); }
      if (e.key === "Home") { e.preventDefault(); select(0, true); }
      if (e.key === "End") { e.preventDefault(); select(tabs.length - 1, true); }
    });
  });

  const start = panels.findIndex((p) => "#" + p.id === location.hash);
  select(start >= 0 ? start : 0, null);
});

const box = document.querySelector("dialog.lightbox");
document.querySelectorAll("[data-zoom]").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!box || !box.showModal) { window.open(btn.dataset.zoom, "_blank"); return; }
    const img = box.querySelector("img");
    img.src = btn.dataset.zoom;
    img.alt = btn.querySelector("img").alt;
    box.showModal();
  });
});
if (box) box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
