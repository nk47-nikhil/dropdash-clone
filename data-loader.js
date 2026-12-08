/* dropdash-data-loader.js
   Fetches shipment orders from Turso DB via /api/query proxy (or config.js locally if set).
   Populates window._dropdashDBOrders, keeping hardcoded ORDERS_DATA as fallback. */

(function () {
  'use strict';

  async function tursoQuery(sql) {
    const body = { requests: [
      { type: 'execute', stmt: { sql } },
      { type: 'close' }
    ]};
    const isLocal = location.protocol === 'file:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.hostname.endsWith('.local');
    const hasLocalCreds = typeof TURSO_URL !== 'undefined' && TURSO_URL && typeof TURSO_TOKEN !== 'undefined' && TURSO_TOKEN;
    const endpoint = (isLocal && hasLocalCreds)
      ? TURSO_URL.replace('libsql://', 'https://') + '/v2/pipeline'
      : '/api/query';
    const headers = { 'Content-Type': 'application/json' };
    if (isLocal && hasLocalCreds) {
      headers['Authorization'] = 'Bearer ' + TURSO_TOKEN;
    }
    const r = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const res = j.results[0].response.result;
    const cols = res.cols.map(c => c.name);
    return res.rows.map(row => {
      const obj = {};
      row.forEach((cell, i) => { obj[cols[i]] = cell.value; });
      return obj;
    });
  }

  async function loadDropdashFromTurso() {
    try {
      const [rows, analytics] = await Promise.all([
        tursoQuery('SELECT * FROM dropdash_shipments ORDER BY id DESC'),
        tursoQuery('SELECT * FROM dropdash_analytics ORDER BY id').catch(() => [])
      ]);

      if (analytics.length) {
        window._dropdashAnalytics = analytics.map(a => ({
          id: parseInt(a.id, 10),
          storeName: a.store_name,
          syncedOrders: parseInt(a.synced_orders, 10) || 0,
          margin: parseFloat(a.margin) || 0,
          deliveredPct: parseFloat(a.delivered_pct) || 0,
          rtoPct: parseFloat(a.rto_pct) || 0,
          ndrPct: parseFloat(a.ndr_pct) || 0
        }));
        console.log('[Turso] Loaded ' + analytics.length + ' dropdash analytics stores');
      }

      if (!rows.length) {
        console.log('[Turso] No dropdash shipments found, using fallback.');
        return;
      }

      window._dropdashDBOrders = rows.map(r => ({
        id: parseInt(r.order_id, 10) || parseInt(r.id, 10),
        dbId: parseInt(r.id, 10),
        orderDate: r.order_date || '',
        confirmDate: r.confirm_date || '',
        awbDate: r.awb_date || '',
        pickupDate: r.pickup_date || '',
        shopifyOrderId: r.shopify_order_id || '',
        orderId: r.order_id || String(r.id),
        subOrderId: r.sub_order_id || '',
        price: r.price || '₹ 999.00',
        awbNo: r.awb_no || '',
        payment: r.payment || 'COD',
        customerName: r.customer_name || '',
        phone: r.phone || '',
        storeName: r.store_name || '',
        status: r.status || 'Delivered'
      }));

      console.log('[Turso] Loaded ' + rows.length + ' dropdash shipments');
    } catch (e) {
      console.warn('[Turso] Dropdash load failed, using fallback data:', e);
    }
  }

  window._dropdashDBReady = loadDropdashFromTurso();
})();
