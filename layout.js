// Shared shell for every page: header, sidebar, popovers, drawers, date picker, CSV download.
// A page sets <body data-page="..." data-search="..."> and loads this after assets/icons.js.
// To add a page to the sidebar, give its entry in NAV an href and a matching id.
window.DD = (() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const icon = (name, cls = "ic") => `<svg class="${cls}"><use href="#i-${name}"/></svg>`;

  const NAV = [
    { id: "home", label: "Home", icon: "home" },
    { id: "analytics", label: "Analytics", icon: "analytics", href: "analytics.html" },
    { id: "orders", label: "Orders", icon: "orders", activeIcon: "orders-fill", href: "orders.html" },
    { id: "shipment", label: "Shipment", icon: "shipment", href: "shipment.html" },
    { id: "external-orders", label: "External Orders", icon: "ext-orders" },
    { id: "external-shipment", label: "External Shipment", icon: "ext-shipment" },
    { id: "manage-product", label: "Manage Product", icon: "manage" },
    { id: "winning-ads", label: "Winning Ads", icon: "flame" },
    { id: "source-product", label: "Source A Product", icon: "source" },
    { id: "rto", label: "RTO Intelligence", icon: "rto", caret: true },
    { id: "ndr", label: "NDR", icon: "ndr" },
    // Labels below are placeholders: they are off-screen in the reference screenshots.
    { id: "billing", label: "Billing", icon: "billing" },
    { id: "store", label: "Store", icon: "storefront" },
    { id: "downloads", label: "Downloads", icon: "downloads" },
    { id: "settings", label: "Settings", icon: "settings" }
  ];

  const PROFILE = [["billing", "Billing Address"], ["rupee", "Payments"], ["database", "GST Details"], ["calculate", "Calculator"], ["lock", "Change Password"], ["logout", "Logout"]];

  const page = document.body.dataset.page;
  const searchType = document.body.dataset.search || "DD Id";

  /* ---------- Markup ---------- */
  const header = `
  <header class="header">
    <a href="analytics.html" class="logo"><img src="assets/dropdash_logo_dark.png" alt="dropdash"></a>
    <span class="logo-divider"></span>
    <span class="tagline">B2B Marketplace</span>
    <div class="search">
      <button type="button" class="search-type" data-pop="search-menu"><span id="search-type-label">${searchType}</span>${icon("down")}</button>
      <span class="search-sep"></span>
      <input type="text" id="search-input" placeholder="Enter ${searchType}" autocomplete="off">
      <button type="button" class="search-btn" aria-label="Search">${icon("search")}</button>
      <div class="pop search-menu" id="search-menu">
        ${["DD Id", "Order Id", "Phone No", "AWB No"].map(t => `<button type="button">${t}</button>`).join("")}
      </div>
    </div>
    <div class="header-right">
      <div class="welcome">Welcome, <b>Niishant</b></div>
      <button type="button" class="icon-btn" data-drawer="help-drawer" aria-label="Get Help">${icon("support")}</button>
      <button type="button" class="icon-btn" data-pop="profile-menu" aria-label="Profile">${icon("person")}</button>
    </div>
    <div class="pop profile-menu" id="profile-menu">
      <div class="profile-title">Profile</div>
      <ul class="profile-info">
        <li>ID : 7088</li>
        <li>User Name : Niishant Bhaskar</li>
        <li>Ph. No. : 9548833953</li>
        <li>Email : royalnishant934@gmail.com</li>
      </ul>
      ${PROFILE.map(([i, t]) => `<button type="button"${i === "logout" ? ' class="logout"' : ""}>${icon(i)}${t}</button>`).join("")}
    </div>
  </header>`;

  const sidebar = `
  <nav class="sidebar">
    ${NAV.map(n => {
      const active = n.id === page;
      return `<a href="${n.href || "#"}"${active ? ' class="active"' : ""}>${icon(active && n.activeIcon || n.icon)}<span>${n.label}${n.caret ? icon("caret", "caret") : ""}</span></a>`;
    }).join("")}
  </nav>`;

  const help = `
  <div class="overlay" id="overlay"></div>
  <aside class="drawer help" id="help-drawer">
    <div class="drawer-head"><h2>Get Help</h2><button type="button" class="drawer-close" aria-label="Close">${icon("close")}</button></div>
    <div class="help-row">${icon("call")}<div><span>Call Us</span><a href="tel:+919205055525">+91-9205055525</a></div><small>Mon - Sat, 10am - 7pm</small></div>
    <div class="help-row">${icon("mail")}<div><span>Mail Us</span><a href="mailto:support@dropdash.co">support@dropdash.co</a></div></div>
  </aside>`;

  // Insert after the icon sprite so the page content stays in source order.
  $("main").insertAdjacentHTML("beforebegin", header + sidebar);
  document.body.insertAdjacentHTML("beforeend", help);

  /* ---------- Popovers ---------- */
  function closePops(except) {
    $$(".pop.show").forEach(pop => {
      if (pop === except) return;
      pop.classList.remove("show");
      pop.closest(".search, .control")?.classList.remove("open");
    });
  }

  function togglePop(id, trigger) {
    const pop = document.getElementById(id);
    closePops(pop);
    const open = pop.classList.toggle("show");
    trigger.closest(".search, .control")?.classList.toggle("open", open);
  }

  /* ---------- Drawers ---------- */
  function closeDrawers() {
    $("#overlay").classList.remove("show");
    $$(".drawer").forEach(d => d.classList.remove("show"));
  }

  function openDrawer(id) {
    closePops();
    $("#overlay").classList.add("show");
    document.getElementById(id).classList.add("show");
  }

  document.addEventListener("click", e => {
    // composedPath() is captured at click time, so re-rendered calendar days still count as inside.
    const path = e.composedPath().filter(el => el instanceof Element);
    const pop = path.find(el => el.dataset.pop);
    const drawer = path.find(el => el.dataset.drawer);
    if (pop) return togglePop(pop.dataset.pop, pop);
    if (drawer) { e.preventDefault(); return openDrawer(drawer.dataset.drawer); }
    if (path.some(el => el.id === "overlay" || el.classList.contains("drawer-close"))) return closeDrawers();
    if (!path.some(el => el.classList.contains("pop"))) closePops();
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") { closeDrawers(); closePops(); }
  });

  /* ---------- Header search type ---------- */
  $$("#search-menu button").forEach(btn => btn.addEventListener("click", () => {
    $("#search-type-label").textContent = btn.textContent;
    $("#search-input").placeholder = `Enter ${btn.textContent}`;
    closePops();
  }));

  /* ---------- Date range picker ---------- */
  const today = new Date();
  const day = (offset, base = today) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
  const fmt = d => d.toLocaleDateString("en-US", { month: "short", day: "2-digit" });

  const PRESETS = [
    ["Today", () => [day(0), day(0)]],
    ["Yesterday", () => [day(-1), day(-1)]],
    ["Last Week", () => { const monday = day(-((today.getDay() + 6) % 7) - 7); return [monday, day(6, monday)]; }],
    ["Last 7 Days", () => [day(-6), day(0)]],
    ["This Month", () => [new Date(today.getFullYear(), today.getMonth(), 1), day(0)]],
    ["Last Month", () => [new Date(today.getFullYear(), today.getMonth() - 1, 1), new Date(today.getFullYear(), today.getMonth(), 0)]]
  ];

  // popup: an empty .pop.calendar element. range: default as [fromOffset, toOffset] in days from today, or omit for none.
  function datePicker({ popup, label, clear, range, emptyText = "Select Date" }) {
    popup.innerHTML = `
      <ul class="presets">${PRESETS.map(([t], i) => `<li><button type="button" data-preset="${i}">${t}</button></li>`).join("")}</ul>
      <div class="month">
        <div class="month-head">
          <div class="month-title"></div>
          <div class="week">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => `<span>${d}</span>`).join("")}</div>
        </div>
        <div class="days"></div>
      </div>
      <button type="button" class="cal-nav prev" data-step="-1" aria-label="Previous month"></button>
      <button type="button" class="cal-nav next" data-step="1" aria-label="Next month"></button>`;

    let start, end, view;

    function render() {
      label.classList.toggle("placeholder", !start);
      label.textContent = !start ? emptyText : `${fmt(start)} - ${end ? fmt(end) : ""}`;
      clear.hidden = !start;
      $(".month-title", popup).textContent = view.toLocaleDateString("en-US", { month: "long", year: "numeric" });

      const first = day(-view.getDay(), view);
      const monthEnd = new Date(view.getFullYear(), view.getMonth() + 1, 0);
      const total = Math.ceil((view.getDay() + monthEnd.getDate()) / 7) * 7;
      const grid = $(".days", popup);
      grid.replaceChildren();
      for (let i = 0; i < total; i++) {
        const d = day(i, first);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = d.getDate();
        if (d.getTime() === day(0).getTime()) btn.classList.add("today");
        if (start && d >= start && d <= (end || start)) btn.classList.add("selected");
        btn.addEventListener("click", () => pick(d));
        grid.append(btn);
      }
    }

    function set(newStart, newEnd) {
      start = newStart;
      end = newEnd;
      const anchor = start || today;
      view = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
      render();
    }

    function pick(d) {
      if (!start || end || d < start) {
        start = d;
        end = null;
        render();
      } else {
        end = d;
        render();
        closePops();
      }
    }

    $$("[data-preset]", popup).forEach(btn => btn.addEventListener("click", () => {
      set(...PRESETS[btn.dataset.preset][1]());
      closePops();
    }));
    $$("[data-step]", popup).forEach(btn => btn.addEventListener("click", () => {
      view = new Date(view.getFullYear(), view.getMonth() + Number(btn.dataset.step), 1);
      render();
    }));
    clear.addEventListener("click", () => set(null, null));

    const reset = () => range ? set(day(range[0]), day(range[1])) : set(null, null);
    reset();
    return { reset, get range() { return start ? [start, end || start] : null; } };
  }

  /* ---------- CSV ---------- */
  function downloadCsv(name, rows) {
    const cell = v => {
      let s = String(v ?? "");
      if (/^[=+\-@]/.test(s)) s = "'" + s; // stop spreadsheet formula injection
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([rows.map(r => r.map(cell).join(",")).join("\n") + "\n"], { type: "text/csv" }));
    link.download = `${name}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return { $, $$, icon, closePops, openDrawer, closeDrawers, datePicker, downloadCsv };
})();
