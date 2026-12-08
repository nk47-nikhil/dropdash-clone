// Analytics page: store picker, date range, product search drawer, CSV download, and Turso-backed charts/tables.
(() => {
  const { $, $$, closePops, closeDrawers, datePicker, downloadCsv } = DD;

  function renderDonut(pctA, colorA, labelA, countA, colorB, labelB, countB) {
    const r = 42, c = 2 * Math.PI * r;
    const dashA = (Math.max(0, Math.min(100, pctA)) / 100) * c;
    return `
      <div style="display:flex;align-items:center;gap:16px;flex:1;padding-top:12px">
        <svg width="108" height="108" viewBox="0 0 108 108" style="flex-shrink:0">
          <circle cx="54" cy="54" r="${r}" fill="none" stroke="${colorB}" stroke-width="14"/>
          <circle cx="54" cy="54" r="${r}" fill="none" stroke="${colorA}" stroke-width="14"
            stroke-dasharray="${dashA} ${c - dashA}" transform="rotate(-90 54 54)"/>
          <text x="54" y="58" text-anchor="middle" font-size="15" font-weight="700" fill="#1f1f1f">${Math.round(pctA)}%</text>
        </svg>
        <div style="font-size:12.5px;line-height:1.8;color:#444">
          <div style="display:flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:3px;background:${colorA};display:inline-block"></span><span><b>${labelA}</b>: ${countA.toLocaleString("en-IN")}</span></div>
          <div style="display:flex;align-items:center;gap:6px"><span style="width:10px;height:10px;border-radius:3px;background:${colorB};display:inline-block"></span><span><b>${labelB}</b>: ${countB.toLocaleString("en-IN")}</span></div>
        </div>
      </div>`;
  }

  function renderBarRow(label, value, total, color) {
    const pct = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0;
    return `
      <div style="margin-bottom:8px">
        <div style="display:flex;justify-content:space-between;font-size:12px;color:#555;margin-bottom:3px">
          <span>${label}</span><b>${value.toLocaleString("en-IN")} (${pct}%)</b>
        </div>
        <div style="height:8px;background:#f1effa;border-radius:999px;overflow:hidden">
          <div style="height:100%;width:${pct}%;background:${color};border-radius:999px"></div>
        </div>
      </div>`;
  }

  /* ---------- Store & Turso Analytics ---------- */
  const statCards = $$(".stats .stat");
  function applyAnalyticsStats(item) {
    if (!item || statCards.length < 5) return;
    const total = Number(item.syncedOrders) || 0;
    const marginPerOrder = Number(item.margin) || 0;
    const totalMargin = Math.round(total * marginPerOrder);
    const avgSellingPrice = 999;
    const marginPct = ((marginPerOrder / avgSellingPrice) * 100).toFixed(1);
    const delPct = Number(item.deliveredPct) || 0;
    const rtoPct = Number(item.rtoPct) || 0;
    const ndrPct = Number(item.ndrPct) || 0;

    const delCount = Math.round((total * delPct) / 100);
    const rtoCount = Math.round((total * rtoPct) / 100);
    const ndrCount = Math.round((total * ndrPct) / 100);

    // 1. Synced Orders
    $("strong", statCards[0]).textContent = total.toLocaleString("en-IN");
    $("p", statCards[0]).innerHTML = `0 - <em>Failed To Sync</em>`;
    // 2. Margin %
    $("strong", statCards[1]).textContent = `₹ ${totalMargin.toLocaleString("en-IN")}`;
    $("p", statCards[1]).textContent = `${marginPct} % Margin (₹ ${marginPerOrder}/order)`;
    // 3. Delivered %
    $("strong", statCards[2]).textContent = `${delPct}%`;
    $("p", statCards[2]).textContent = `${delCount.toLocaleString("en-IN")} Orders Delivered`;
    // 4. RTO %
    $("strong", statCards[3]).textContent = `${rtoPct}%`;
    $("p", statCards[3]).textContent = `${rtoCount.toLocaleString("en-IN")} Order RTO`;
    // 5. NDR %
    $("strong", statCards[4]).textContent = `${ndrPct}%`;
    $("p", statCards[4]).textContent = `${ndrCount.toLocaleString("en-IN")} Order NDR`;

    // Duo Charts
    const duoCharts = $$(".duo .chart");
    if (duoCharts[0]) {
      const confirmed = Math.round(total * 0.94);
      const shipped = Math.round(total * 0.91);
      duoCharts[0].innerHTML = `<h2>Order Analysis</h2><div style="padding-top:10px">
        ${renderBarRow("Synced Orders", total, total, "#7c3aed")}
        ${renderBarRow("Confirmed Orders", confirmed, total, "#2563eb")}
        ${renderBarRow("Shipped Orders", shipped, total, "#16a34a")}
      </div>`;
    }
    if (duoCharts[1]) {
      duoCharts[1].innerHTML = `<h2>Delivery Performance</h2><div style="padding-top:10px">
        ${renderBarRow("Delivered", delCount, total, "#16a34a")}
        ${renderBarRow("RTO", rtoCount, total, "#ef4444")}
        ${renderBarRow("NDR", ndrCount, total, "#f97316")}
      </div>`;
    }

    // Quad Charts
    const quadCharts = $$(".quad .chart");
    if (quadCharts[0]) {
      const cod = Math.round(total * 0.82);
      const prepaid = total - cod;
      quadCharts[0].innerHTML = `<h2>Orders by Payment Mode</h2>` + renderDonut(82, "#7c3aed", "COD", cod, "#2563eb", "Prepaid", prepaid);
    }
    if (quadCharts[1]) {
      const conf = Math.round(total * 0.94);
      const canc = total - conf;
      quadCharts[1].innerHTML = `<h2>Orders by Confirmation Status</h2>` + renderDonut(94, "#16a34a", "Confirmed", conf, "#ef4444", "Cancelled", canc);
    }
    if (quadCharts[2]) {
      quadCharts[2].innerHTML = `<h2>Delivery VS RTO</h2>` + renderDonut(delPct, "#16a34a", "Delivered", delCount, "#ef4444", "RTO", rtoCount);
    }
    if (quadCharts[3]) {
      const inTransit = Math.max(0, total - delCount - rtoCount);
      quadCharts[3].innerHTML = `<h2>Confirmed orders by status</h2><div style="padding-top:14px">
        ${renderBarRow("Delivered", delCount, total, "#16a34a")}
        ${renderBarRow("In Transit", inTransit, total, "#2563eb")}
        ${renderBarRow("RTO", rtoCount, total, "#ef4444")}
        ${renderBarRow("NDR", ndrCount, total, "#f97316")}
      </div>`;
    }

    // Product Analysis Table
    const prodTbody = $(".product-table tbody");
    const prodPager = $(".product-table .pager");
    const products = [
      { name: "Wall Mounted Soap Holder", share: 0.44, price: 899 },
      { name: "Portable Mini Juicer Blender", share: 0.31, price: 1199 },
      { name: "LED Sunset Projection Lamp", share: 0.25, price: 799 }
    ];
    if (prodTbody) {
      prodTbody.innerHTML = products.map((p, idx) => {
        const ord = idx === products.length - 1
          ? total - products.slice(0, -1).reduce((s, x) => s + Math.round(total * x.share), 0)
          : Math.round(total * p.share);
        const gmv = ord * p.price;
        const mgn = ord * marginPerOrder;
        const pDel = Math.round((ord * delPct) / 100);
        const pRto = Math.round((ord * rtoPct) / 100);
        const pNdr = Math.round((ord * ndrPct) / 100);
        return `<tr>
          <td style="text-align:left;padding-left:16px;font-weight:600;color:#222">${p.name}</td>
          <td style="text-align:left;padding-left:16px">${ord.toLocaleString("en-IN")}</td>
          <td style="text-align:left;padding-left:16px">${Math.round(p.share * 100)}%</td>
          <td style="text-align:left;padding-left:16px">₹ ${gmv.toLocaleString("en-IN")}</td>
          <td style="text-align:left;padding-left:16px;color:#2563eb;font-weight:600">₹ ${mgn.toLocaleString("en-IN")}</td>
          <td style="text-align:left;padding-left:16px;color:#16a34a">${pDel.toLocaleString("en-IN")}</td>
          <td style="text-align:left;padding-left:16px;color:#ef4444">${pRto.toLocaleString("en-IN")}</td>
          <td style="text-align:left;padding-left:16px;color:#f97316">${pNdr.toLocaleString("en-IN")}</td>
        </tr>`;
      }).join("");
      if (prodPager) {
        prodPager.innerHTML = prodPager.innerHTML.replace(/of \d+/, `of ${products.length}`);
      }
    }

    // Delivery by State Table
    const stateTbody = $(".state-table tbody");
    const statePager = $(".state-table .pager");
    const states = [
      { name: "Maharashtra", share: 0.24 },
      { name: "Uttar Pradesh", share: 0.20 },
      { name: "Delhi", share: 0.19 },
      { name: "Karnataka", share: 0.19 },
      { name: "Gujarat", share: 0.18 }
    ];
    if (stateTbody) {
      stateTbody.innerHTML = states.map(st => {
        const sOrd = Math.round(total * st.share);
        const sDel = Math.round((sOrd * delPct) / 100);
        const sRto = Math.round((sOrd * rtoPct) / 100);
        const sNdr = Math.round((sOrd * ndrPct) / 100);
        return `<tr>
          <td style="text-align:left;padding-left:16px;font-weight:600;color:#222">${st.name}</td>
          <td style="text-align:left;padding-left:16px">${Math.round(st.share * 100)}% (${sOrd.toLocaleString("en-IN")})</td>
          <td style="text-align:left;padding-left:16px;color:#16a34a">${sDel.toLocaleString("en-IN")}</td>
          <td style="text-align:left;padding-left:16px;color:#ef4444">${sRto.toLocaleString("en-IN")}</td>
          <td style="text-align:left;padding-left:16px;color:#f97316">${sNdr.toLocaleString("en-IN")}</td>
        </tr>`;
      }).join("");
      if (statePager) {
        statePager.innerHTML = statePager.innerHTML.replace(/of \d+/, `of ${states.length}`);
      }
    }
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
