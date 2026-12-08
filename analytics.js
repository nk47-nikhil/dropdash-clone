// Analytics page: store picker, date range, product search drawer, CSV download.
// Header, sidebar, popovers and drawers come from layout.js.
(() => {
  const { $, $$, closePops, closeDrawers, datePicker, downloadCsv } = DD;

  /* ---------- Store & Turso Analytics ---------- */
  const statCards = $$(".stats .stat");
  function applyAnalyticsStats(item) {
    if (!item || statCards.length < 5) return;
    const total = Number(item.syncedOrders) || 0;
    const delCount = Math.round((total * (Number(item.deliveredPct) || 0)) / 100);
    const rtoCount = Math.round((total * (Number(item.rtoPct) || 0)) / 100);
    const ndrCount = Math.round((total * (Number(item.ndrPct) || 0)) / 100);

    // 1. Synced Orders
    $("strong", statCards[0]).textContent = total.toLocaleString("en-IN");
    $("p", statCards[0]).innerHTML = `0 - <em>Failed To Sync</em>`;
    // 2. Margin
    $("strong", statCards[1]).textContent = `₹ ${Number(item.margin || 0).toLocaleString("en-IN")}`;
    $("p", statCards[1]).textContent = `${item.margin || 0} ₹ Avg Margin`;
    // 3. Delivered %
    $("strong", statCards[2]).textContent = `${item.deliveredPct}%`;
    $("p", statCards[2]).textContent = `${delCount.toLocaleString("en-IN")} Orders Delivered`;
    // 4. RTO %
    $("strong", statCards[3]).textContent = `${item.rtoPct}%`;
    $("p", statCards[3]).textContent = `${rtoCount.toLocaleString("en-IN")} Order RTO`;
    // 5. NDR %
    $("strong", statCards[4]).textContent = `${item.ndrPct}%`;
    $("p", statCards[4]).textContent = `${ndrCount.toLocaleString("en-IN")} Order NDR`;
  }

  function bindStoreMenu(list) {
    const menu = $("#store-menu");
    if (!menu) return;
    if (list && list.length) {
      menu.innerHTML = list.map((a, idx) => `<button type="button" data-idx="${idx}">${a.storeName}</button>`).join("");
    }
    $$("#store-menu button").forEach(btn => btn.addEventListener("click", () => {
      const label = $("#store-label");
      label.textContent = btn.textContent;
      label.classList.remove("placeholder");
      const idx = parseInt(btn.dataset.idx, 10);
      if (list && list[idx]) applyAnalyticsStats(list[idx]);
      closePops();
    }));
  }

  bindStoreMenu(null);
  Promise.resolve(window._dropdashDBReady).catch(() => {}).then(() => {
    const list = window._dropdashAnalytics;
    if (Array.isArray(list) && list.length) {
      bindStoreMenu(list);
      const label = $("#store-label");
      label.textContent = list[0].storeName;
      label.classList.remove("placeholder");
      applyAnalyticsStats(list[0]);
    }
  });

  datePicker({ popup: $("#calendar"), label: $("#date-label"), clear: $("#date-clear"), range: [-8, -1] });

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
    downloadCsv(btn.dataset.name, [$$("th", btn.closest(".table-card")).map(th => th.textContent)]);
  }));
})();
