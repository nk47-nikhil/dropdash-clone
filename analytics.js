// Dropdash Analytics - header menus, store picker, date range picker, drawers, CSV download.
(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  /* ---------- Popovers ---------- */
  function closePops(except) {
    $$(".pop.show").forEach(pop => {
      if (pop === except) return;
      pop.classList.remove("show");
      pop.closest(".search, .control")?.classList.remove("open");
    });
  }

  $$("[data-pop]").forEach(btn => btn.addEventListener("click", () => {
    const pop = document.getElementById(btn.dataset.pop);
    closePops(pop);
    const open = pop.classList.toggle("show");
    btn.closest(".search, .control")?.classList.toggle("open", open);
  }));

  // composedPath() is captured at click time, so re-rendered calendar days still count as inside.
  document.addEventListener("click", e => {
    const inside = e.composedPath().some(el => el.classList?.contains("pop") || el.dataset?.pop);
    if (!inside) closePops();
  });

  /* ---------- Search type ---------- */
  $$("#search-menu button").forEach(btn => btn.addEventListener("click", () => {
    $("#search-type-label").textContent = btn.textContent;
    $("#search-input").placeholder = `Enter ${btn.textContent}`;
    closePops();
  }));

  /* ---------- Store ---------- */
  $$("#store-menu button").forEach(btn => btn.addEventListener("click", () => {
    const label = $("#store-label");
    label.textContent = btn.textContent;
    label.classList.remove("placeholder");
    closePops();
  }));

  /* ---------- Date range ---------- */
  const today = new Date();
  const day = (offset, base = today) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
  const fmt = d => d.toLocaleDateString("en-US", { month: "short", day: "2-digit" });

  let start = day(-8);
  let end = day(-1);
  let view = new Date(start.getFullYear(), start.getMonth(), 1);

  function renderDates() {
    $("#date-label").textContent = !start ? "Select Date" : `${fmt(start)} - ${end ? fmt(end) : ""}`;
    $("#date-clear").hidden = !start;
    $("#month-title").textContent = view.toLocaleDateString("en-US", { month: "long", year: "numeric" });

    const first = day(-view.getDay(), view);
    const monthEnd = new Date(view.getFullYear(), view.getMonth() + 1, 0);
    const cells = view.getDay() + monthEnd.getDate();
    const total = Math.ceil(cells / 7) * 7;

    const grid = $("#days");
    grid.replaceChildren();
    for (let i = 0; i < total; i++) {
      const d = day(i, first);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = d.getDate();
      // Leading days of the previous month show only when selected; trailing days always show.
      if (d.getMonth() !== view.getMonth()) btn.classList.add("outside", ...(d > monthEnd ? ["after"] : []));
      if (start && d >= start && d <= (end || start)) btn.classList.add("selected");
      btn.addEventListener("click", () => pick(d));
      grid.append(btn);
    }
  }

  function pick(d) {
    if (!start || end || d < start) {
      start = d;
      end = null;
      renderDates();
    } else {
      end = d;
      renderDates();
      closePops();
    }
  }

  const presets = {
    today: () => [day(0), day(0)],
    yesterday: () => [day(-1), day(-1)],
    lastWeek: () => { const monday = day(-((today.getDay() + 6) % 7) - 7); return [monday, day(6, monday)]; },
    last7: () => [day(-6), day(0)],
    thisMonth: () => [new Date(today.getFullYear(), today.getMonth(), 1), day(0)],
    lastMonth: () => [new Date(today.getFullYear(), today.getMonth() - 1, 1), new Date(today.getFullYear(), today.getMonth(), 0)]
  };

  $$("[data-preset]").forEach(btn => btn.addEventListener("click", () => {
    [start, end] = presets[btn.dataset.preset]();
    view = new Date(start.getFullYear(), start.getMonth(), 1);
    renderDates();
    closePops();
  }));

  $$("[data-step]").forEach(btn => btn.addEventListener("click", () => {
    view = new Date(view.getFullYear(), view.getMonth() + Number(btn.dataset.step), 1);
    renderDates();
  }));

  $("#date-clear").addEventListener("click", () => {
    start = end = null;
    renderDates();
  });

  renderDates();

  /* ---------- Drawers ---------- */
  const overlay = $("#overlay");

  function closeDrawers() {
    overlay.classList.remove("show");
    $$(".drawer").forEach(d => d.classList.remove("show"));
  }

  $$("[data-drawer]").forEach(btn => btn.addEventListener("click", e => {
    e.preventDefault();
    closePops();
    overlay.classList.add("show");
    document.getElementById(btn.dataset.drawer).classList.add("show");
  }));

  overlay.addEventListener("click", closeDrawers);
  $$(".drawer-close").forEach(btn => btn.addEventListener("click", closeDrawers));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") { closeDrawers(); closePops(); }
  });

  /* ---------- Product search ---------- */
  const rows = $$(".product-row");
  const query = $("#product-query");

  function filterProducts() {
    const q = query.value.trim().toLowerCase();
    let shown = 0;
    rows.forEach(row => {
      row.hidden = !row.dataset.name.toLowerCase().includes(q);
      if (!row.hidden) shown++;
    });
    $("#records-text").innerHTML = `Showing <b>${shown ? 1 : 0}</b> to <b>${shown}</b> of <b>${shown}</b> records`;
  }

  function applyProducts() {
    const names = rows.filter(r => $("input", r).checked).map(r => r.dataset.name);
    $("#product-label").textContent = names.join(", ") || "Select Product";
  }

  query.addEventListener("input", filterProducts);
  $("#product-apply").addEventListener("click", () => { applyProducts(); closeDrawers(); });
  $("#product-reset").addEventListener("click", () => {
    query.value = "";
    rows.forEach(r => { $("input", r).checked = false; });
    filterProducts();
    applyProducts();
  });

  /* ---------- CSV download ---------- */
  $$(".export").forEach(btn => btn.addEventListener("click", () => {
    const head = $$("th", btn.closest(".table-card")).map(th => th.textContent).join(",");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([head + "\n"], { type: "text/csv" }));
    link.download = `${btn.dataset.name}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }));
})();
