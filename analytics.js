// Analytics page: store picker, date range, product search drawer, CSV download.
// Header, sidebar, popovers and drawers come from layout.js.
(() => {
  const { $, $$, closePops, closeDrawers, datePicker, downloadCsv } = DD;

  /* ---------- Store ---------- */
  $$("#store-menu button").forEach(btn => btn.addEventListener("click", () => {
    const label = $("#store-label");
    label.textContent = btn.textContent;
    label.classList.remove("placeholder");
    closePops();
  }));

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
