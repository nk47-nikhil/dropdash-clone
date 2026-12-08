// Shared engine for the list pages (Orders, Shipment): filter panel, tabs, table, paging, export.
// A page calls DD.listPage(config) with its own filters, columns and tabs. See orders.js and shipment.js.
//
// config:
//   name         used for the CSV file name and the "<name>:action" event
//   stores       options for the searchable Store box
//   filters      { id: { label, placeholder, options?, test(row, value) } }
//                  date filter: { label, type: "date", field, placeholder?, range?: [fromOffset, toOffset] }
//                  store box:   { label, type: "store", placeholder, test }
//   columns      { key: { label, sort?, field?, type?: "expand" | "check" | "action", format?(value) } }
//   tabs         [{ id, label, columns, match(row), filters?, actions?, bar?, hideEmptyTotal? }]
//   actions      { key: label }   buttons that act on the selected rows
//   showSelected show the "Selected : n" pill
//   extraButtons HTML placed before Export CSV
//
// Returns { setData(rows) }. Dates in rows are YYYY-MM-DD.
DD.listPage = config => {
  const { $, $$, icon, closePops, datePicker, downloadCsv } = DD;
  const { name, filters: FILTERS, columns: COLUMNS, tabs: TABS, actions: ACTIONS = {}, stores = [] } = config;
  const SEARCH_FIELDS = { "DD Id": "ddId", "Order Id": "orderId", "Phone No": "mobile", "AWB No": "awbNo" };

  const escape = v => String(v ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const has = (text, q) => String(text ?? "").toLowerCase().includes(q.toLowerCase());
  const field = key => COLUMNS[key].field || key;
  const tabFilters = tab => tab.filters || Object.keys(FILTERS);

  const state = {
    rows: [],
    tab: TABS.find(t => `#${t.id}` === location.hash) || TABS[0],
    applied: {},          // filter values in force (set by Apply)
    ranges: {},           // date ranges in force, by filter id
    search: null,         // header search: { type, text }
    sort: { key: "orderDate", asc: false, chosen: false }, // chosen: highlight the arrow only after a click
    page: 1,
    size: 50,
    selected: new Set()
  };

  /* ---------- Page markup ---------- */
  $("main").innerHTML = `
    <section class="panel filters" id="filters">
      <button type="button" class="filters-toggle" id="filters-toggle" aria-expanded="false"><span>Filters</span>${icon("filter")}</button>
      <div class="filters-body">
        <form id="filter-form" autocomplete="off">
          <div class="filter-grid" id="filter-grid"></div>
          <div class="filter-actions">
            <button type="button" class="btn-reset" id="filter-reset">Reset</button>
            <button type="submit" class="btn-apply">Apply</button>
          </div>
        </form>
      </div>
    </section>
    <section class="panel list">
      <div class="toolbar">
        <span class="pill">Total : <b id="total"></b></span>
        ${config.showSelected ? '<span class="pill">Selected : <b id="selected">0</b></span>' : ""}
        <div class="toolbar-actions">
          <div class="toolbar-actions" id="bulk-actions"></div>
          ${config.extraButtons || ""}
          <button type="button" class="action export" id="export">${icon("excel")}Export CSV</button>
        </div>
      </div>
      <div class="tabs" id="tabs" role="tablist"></div>
      <div class="table-scroll" id="table-scroll">
        <table>
          <thead><tr id="head-row"></tr></thead>
          <tbody id="body"></tbody>
        </table>
        <div class="table-foot">
          <div class="page-size">
            <button type="button" class="page-size-btn" data-pop="page-size-menu"><span id="page-size">50</span></button>
            <div class="pop page-size-menu" id="page-size-menu">
              <button type="button">25</button><button type="button">50</button><button type="button">100</button>
            </div>
          </div>
          <span class="showing" id="showing"></span>
          <div class="page-nav" id="page-nav">
            <button type="button" data-page-step="-1">Previous</button>
            <button type="button" data-page-step="1">Next</button>
          </div>
        </div>
      </div>
    </section>`;

  /* ---------- Filter form ---------- */
  const grid = $("#filter-grid");

  grid.innerHTML = Object.entries(FILTERS).map(([id, f]) => {
    if (f.type === "date") return `
      <div class="field date-field control" data-filter="${id}">
        <span>${f.label}</span>
        <div class="box">
          <button type="button" class="date-open" data-pop="calendar-${id}">${icon("date")}<span id="date-label-${id}"></span></button>
          <button type="button" class="date-clear" id="date-clear-${id}" aria-label="Clear ${f.label}">${icon("trash-fill")}</button>
        </div>
        <div class="pop calendar" id="calendar-${id}"></div>
      </div>`;
    if (f.type === "store") return `
      <label class="field store-field" data-filter="${id}">
        <span>${f.label}</span>
        <input type="text" name="${id}" placeholder="${f.placeholder}">
        ${icon("down")}
        <div class="store-options" hidden></div>
      </label>`;
    const control = f.options
      ? `<select name="${id}"><option value="">${f.placeholder}</option>${f.options.map(o => `<option>${o}</option>`).join("")}</select>`
      : `<input type="text" name="${id}" placeholder="${f.placeholder}">`;
    return `<label class="field" data-filter="${id}"><span>${f.label}</span>${control}</label>`;
  }).join("");

  const dates = Object.fromEntries(Object.entries(FILTERS).filter(([, f]) => f.type === "date").map(([id, f]) => [id, datePicker({
    popup: $(`#calendar-${id}`),
    label: $(`#date-label-${id}`),
    clear: $(`#date-clear-${id}`),
    range: f.range,
    emptyText: f.placeholder
  })]));

  // Store: searchable dropdown
  const storeInput = $(".store-field input");
  if (storeInput) {
    const menu = $(".store-options");
    const show = query => {
      const found = stores.filter(s => has(s, query));
      menu.innerHTML = found.map(s => `<button type="button">${escape(s)}</button>`).join("") || "<p>No options</p>";
      menu.hidden = false;
    };
    storeInput.addEventListener("focus", () => show(""));
    storeInput.addEventListener("input", () => show(storeInput.value));
    storeInput.addEventListener("blur", () => { menu.hidden = true; });
    menu.addEventListener("mousedown", e => e.preventDefault()); // keep focus until the click lands
    menu.addEventListener("click", e => {
      e.preventDefault();
      const option = e.target.closest("button");
      if (!option) return;
      storeInput.value = option.textContent;
      storeInput.blur();
    });
  }

  /* ---------- Filters open / close ---------- */
  const panel = $("#filters");
  const panelBody = $(".filters-body");

  $("#filters-toggle").addEventListener("click", () => {
    closePops();
    panel.classList.remove("settled");
    const open = panel.classList.toggle("open");
    $("#filters-toggle").setAttribute("aria-expanded", open);
  });
  panelBody.addEventListener("transitionend", e => {
    if (e.target === panelBody && panel.classList.contains("open")) panel.classList.add("settled");
  });

  function restart() {
    state.page = 1;
    state.selected.clear();
    render();
  }

  $("#filter-form").addEventListener("submit", e => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target));
    const shown = tabFilters(state.tab);
    state.applied = Object.fromEntries(shown.filter(id => values[id]?.trim()).map(id => [id, values[id].trim()]));
    state.ranges = Object.fromEntries(shown.filter(id => dates[id]?.range).map(id => [id, dates[id].range]));
    restart();
  });

  $("#filter-reset").addEventListener("click", () => {
    $("#filter-form").reset();
    Object.values(dates).forEach(d => d.reset());
    state.applied = {};
    state.ranges = {};
    restart();
  });

  /* ---------- Header search ---------- */
  function runSearch() {
    const text = $("#search-input").value.trim();
    state.search = text ? { type: $("#search-type-label").textContent, text } : null;
    restart();
  }
  $("#search-input").addEventListener("keydown", e => { if (e.key === "Enter") runSearch(); });
  $(".search-btn").addEventListener("click", runSearch);

  /* ---------- Rows ---------- */
  const isoDay = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  function visibleRows() {
    const shown = tabFilters(state.tab);
    const ranges = Object.entries(state.ranges)
      .filter(([id]) => shown.includes(id))
      .map(([id, range]) => [FILTERS[id].field, ...range.map(isoDay)]);

    const rows = state.rows.filter(o =>
      state.tab.match(o) &&
      ranges.every(([key, from, to]) => o[key] >= from && o[key] <= to) &&
      (!state.search || has(o[SEARCH_FIELDS[state.search.type]], state.search.text)) &&
      Object.entries(state.applied).every(([id, v]) => !shown.includes(id) || !FILTERS[id].test || FILTERS[id].test(o, v)));

    const key = COLUMNS[state.sort.key] ? field(state.sort.key) : state.sort.key;
    const dir = state.sort.asc ? 1 : -1;
    return rows.sort((a, b) => dir * String(a[key] ?? "").localeCompare(String(b[key] ?? ""), undefined, { numeric: true }));
  }

  const value = (key, row) => {
    const raw = row[field(key)];
    return COLUMNS[key].format ? COLUMNS[key].format(raw) : raw;
  };

  function headCell(key) {
    const c = COLUMNS[key];
    if (c.type === "expand") return `<th class="narrow"><button type="button" class="row-btn" data-expand-all aria-expanded="false" aria-label="Expand all">${icon("down")}</button></th>`;
    if (c.type === "check") return `<th class="narrow"><input type="checkbox" data-check-all aria-label="Select all"></th>`;
    if (!c.sort) return `<th>${c.label}</th>`;
    const dir = state.sort.chosen && state.sort.key === key ? (state.sort.asc ? "asc" : "desc") : "";
    return `<th data-sort="${key}" class="${dir}">${c.label}<span class="sort"><i>↑</i><i>↓</i></span></th>`;
  }

  function bodyCell(key, row) {
    const c = COLUMNS[key];
    if (c.type === "expand") return `<td class="narrow"><button type="button" class="row-btn" data-expand aria-expanded="false" aria-label="Expand">${icon("down")}</button></td>`;
    if (c.type === "check") return `<td class="narrow"><input type="checkbox" data-check${state.selected.has(String(row.id)) ? " checked" : ""} aria-label="Select row"></td>`;
    if (c.type === "action") return `<td><button type="button" class="view-btn" data-view>View</button></td>`;
    return `<td>${escape(value(key, row))}</td>`;
  }

  /* ---------- Render ---------- */
  let pageRows = [];

  function render() {
    const { tab } = state;
    const rows = visibleRows();
    const pages = Math.max(1, Math.ceil(rows.length / state.size));
    state.page = Math.min(state.page, pages);
    const first = (state.page - 1) * state.size;
    pageRows = rows.slice(first, first + state.size);

    $$("[data-filter]", grid).forEach(el => { el.hidden = !tabFilters(tab).includes(el.dataset.filter); });
    $$("#tabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === tab.id));
    $("#table-scroll").classList.toggle("bar", Boolean(tab.bar));

    $("#head-row").innerHTML = tab.columns.map(headCell).join("");
    $("#body").innerHTML = pageRows.length
      ? pageRows.map(o => `<tr data-id="${escape(o.id)}">${tab.columns.map(k => bodyCell(k, o)).join("")}</tr>`).join("")
      : `<tr><td class="empty" colspan="${tab.columns.length}">No Data</td></tr>`;

    $("#total").textContent = tab.hideEmptyTotal && !rows.length ? "" : rows.length;
    $("#showing").textContent = `Showing : ${rows.length ? first + 1 : 0} to ${first + pageRows.length} of ${rows.length}`;

    const nav = $("#page-nav");
    nav.hidden = pages < 2;
    $('[data-page-step="-1"]', nav).disabled = state.page === 1;
    $('[data-page-step="1"]', nav).disabled = state.page === pages;

    $("#bulk-actions").innerHTML = (tab.actions || []).map(a =>
      `<button type="button" class="action ${a}" data-action="${a}">${a === "bulkPay" ? icon("coins") : ""}${ACTIONS[a]}</button>`).join("");
    updateSelection();
  }

  function updateSelection() {
    if ($("#selected")) $("#selected").textContent = state.selected.size;
    $$("[data-action]").forEach(b => { b.disabled = !state.selected.size; });
    const all = $("[data-check-all]");
    if (!all) return;
    const picked = pageRows.filter(o => state.selected.has(String(o.id))).length;
    all.checked = picked > 0 && picked === pageRows.length;
    all.indeterminate = picked > 0 && picked < pageRows.length;
  }

  const emit = (action, ids) => document.dispatchEvent(new CustomEvent(`${name}:action`, { detail: { action, ids } }));

  /* ---------- Tabs, table, toolbar ---------- */
  $("#tabs").innerHTML = TABS.map(t => `<button type="button" role="tab" data-tab="${t.id}">${t.label}</button>`).join("");
  $("#tabs").addEventListener("click", e => {
    const button = e.target.closest("[data-tab]");
    if (!button) return;
    state.tab = TABS.find(t => t.id === button.dataset.tab);
    history.replaceState(null, "", `#${state.tab.id}`);
    $("#table-scroll").scrollLeft = 0;
    restart();
  });

  $("#head-row").addEventListener("click", e => {
    const expandAll = e.target.closest("[data-expand-all]");
    if (expandAll) {
      const open = expandAll.getAttribute("aria-expanded") !== "true";
      expandAll.setAttribute("aria-expanded", open);
      $$("#body [data-expand]").forEach(b => { if ((b.getAttribute("aria-expanded") === "true") !== open) b.click(); });
      return;
    }
    const th = e.target.closest("[data-sort]");
    if (!th) return;
    const key = th.dataset.sort;
    state.sort = { key, asc: state.sort.chosen && state.sort.key === key ? !state.sort.asc : true, chosen: true };
    render();
  });

  $("#head-row").addEventListener("change", e => {
    if (!e.target.matches("[data-check-all]")) return;
    pageRows.forEach(o => state.selected[e.target.checked ? "add" : "delete"](String(o.id)));
    $$("#body [data-check]").forEach(box => { box.checked = e.target.checked; });
    updateSelection();
  });

  $("#body").addEventListener("change", e => {
    if (!e.target.matches("[data-check]")) return;
    state.selected[e.target.checked ? "add" : "delete"](e.target.closest("tr").dataset.id);
    updateSelection();
  });

  $("#body").addEventListener("click", e => {
    const row = e.target.closest("tr[data-id]");
    if (!row) return;
    if (e.target.closest("[data-view]")) return emit("view", [row.dataset.id]);
    const toggle = e.target.closest("[data-expand]");
    if (!toggle) return;
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", open);
    if (!open) return row.nextElementSibling.remove();
    // Placeholder detail row: the original's expanded layout is not in the screenshots.
    const o = pageRows.find(r => String(r.id) === row.dataset.id);
    row.insertAdjacentHTML("afterend", `<tr class="detail"><td colspan="${state.tab.columns.length}">
      Product: ${escape(o.productName || "-")} &nbsp;|&nbsp; Address: ${escape(o.address || "-")} &nbsp;|&nbsp; AWB: ${escape(o.awbNo || "-")}</td></tr>`);
  });

  $("#bulk-actions").addEventListener("click", e => {
    const button = e.target.closest("[data-action]");
    if (button) emit(button.dataset.action, [...state.selected]);
  });

  $("#export").addEventListener("click", () => {
    const columns = state.tab.columns.filter(k => !COLUMNS[k].type);
    const rows = visibleRows().filter(o => !state.selected.size || state.selected.has(String(o.id)));
    downloadCsv(`${name}-${state.tab.id}`, [columns.map(k => COLUMNS[k].label), ...rows.map(o => columns.map(k => value(k, o)))]);
  });

  /* ---------- Pagination ---------- */
  $$("#page-size-menu button").forEach(b => b.addEventListener("click", () => {
    state.size = Number(b.textContent);
    $("#page-size").textContent = b.textContent;
    state.page = 1;
    closePops();
    render();
  }));
  $$("[data-page-step]").forEach(b => b.addEventListener("click", () => {
    state.page += Number(b.dataset.pageStep);
    render();
  }));

  render();

  return {
    setData(rows) {
      state.rows = rows;
      restart();
    }
  };
};
