// Orders page settings. The behaviour is in list.js; most changes here are one-line edits.
//
// Hooking up real data and actions:
//   OrdersPage.setData([...])  rows to show. Field names: id, ddId, orderDate, confirmDate (YYYY-MM-DD),
//                              shopifyOrderId, orderId, awbNo, error, rtoError (bool), price, payment ("COD"/"Prepaid"),
//                              status, shipmentCancelled, customerName, address, mobile, productName,
//                              packageDetails, storeName, whatsappResponse,
//                              confirmed, cancelled, unprocessable, syncError (bools).
//   document.addEventListener("orders:action", e => ...)  e.detail = { action, ids }
(() => {
  /* ---------- Config ---------- */
  const STORES = ["My Store-(79181)-(Active)"];
  const YES_NO = ["Yes", "No"];

  // test(order, value) decides whether a row survives the filter.
  const has = (text, q) => String(text ?? "").toLowerCase().includes(q.toLowerCase());
  const FILTERS = {
    orderDate:      { label: "Order Date", type: "date", field: "orderDate", range: [-7, 0] },
    ddId:           { label: "DD Id", placeholder: "DD Id", test: (o, v) => has(o.ddId, v) },
    keyword:        { label: "Order Keyword", placeholder: "Order Id Or Awb No", test: (o, v) => has(o.orderId, v) || has(o.awbNo, v) },
    customerName:   { label: "Customer Name", placeholder: "Customer name", test: (o, v) => has(o.customerName, v) },
    productName:    { label: "Product Name", placeholder: "Search by product name", test: (o, v) => has(o.productName, v) },
    status:         { label: "Order Status", placeholder: "Select status", options: ["New"], test: (o, v) => o.status === v },
    paymentMode:    { label: "Payment Mode", placeholder: "Select payment mode", options: ["Prepaid", "COD"], test: (o, v) => o.payment === v },
    store:          { label: "Store", type: "store", placeholder: "Search by store", test: (o, v) => o.storeName === v },
    rtoError:       { label: "RTO Error", placeholder: "Select RTO Error", options: ["Orders with RTO keywords error", "Orders without RTO keywords error"], test: (o, v) => Boolean(o.rtoError) === !v.includes("without") },
    orderConfirmed: { label: "Order Confirmed", placeholder: "Order Confirmed", options: YES_NO, test: (o, v) => Boolean(o.confirmed) === (v === "Yes") },
    orderCancelled: { label: "Order Cancelled", placeholder: "Order Cancelled", options: YES_NO, test: (o, v) => Boolean(o.cancelled) === (v === "Yes") },
    errorType:      { label: "Error Type", placeholder: "Select Error Type", options: ["With Error", "Without Error"], test: (o, v) => Boolean(o.error) === (v === "With Error") },
    errorName:      { label: "Error Name", placeholder: "Search by error name", test: (o, v) => has(o.error, v) }
  };
  const ALL_FILTERS = Object.keys(FILTERS);
  const PREPAID_FILTERS = ALL_FILTERS.slice(0, 9);

  const COLUMNS = {
    expand:            { type: "expand" },
    check:             { type: "check" },
    orderDate:         { label: "Order Date", sort: true },
    confirmDate:       { label: "Order Confirm Date", sort: true },
    shopifyOrderId:    { label: "Shopify Order Id", sort: true },
    orderId:           { label: "Order Id", sort: true },
    error:             { label: "Error" },
    errorSort:         { label: "Error", sort: true, field: "error" },
    price:             { label: "Price", sort: true },
    status:            { label: "Status", sort: true },
    shipmentCancelled: { label: "Shipment Cancelled", sort: true },
    payment:           { label: "Payment", sort: true },
    customer:          { label: "Customer Details", field: "customerName" },
    mobile:            { label: "Mobile", sort: true },
    product:           { label: "Product Detail", field: "productName" },
    packageDetails:    { label: "Package Details" },
    storeName:         { label: "Store Name" },
    paymentMode:       { label: "Payment Mode", field: "payment" },
    whatsapp:          { label: "WhatsApp Response", field: "whatsappResponse" },
    action:            { label: "Action", type: "action" }
  };

  const ACTIONS = { cancel: "Cancel", confirm: "Confirm", bulkPay: "Bulk Pay", delete: "Delete" };

  const WITH_ERROR = ["expand", "orderDate", "shopifyOrderId", "orderId", "error", "price", "payment", "customer", "mobile", "storeName"];
  const WITH_STATUS = ["price", "status", "shipmentCancelled", "payment", "customer", "mobile", "storeName"];

  const TABS = [
    { id: "cod", label: "COD", filters: ALL_FILTERS, actions: ["cancel", "confirm"], bar: true,
      columns: ["expand", "check", "orderDate", "shopifyOrderId", "orderId", "error", "price", "payment", "customer", "mobile", "storeName", "whatsapp", "action"],
      match: o => o.payment === "COD" && !o.confirmed && !o.cancelled && !o.syncError },
    { id: "prepaid", label: "Prepaid", filters: PREPAID_FILTERS, actions: ["cancel", "bulkPay"], bar: true,
      columns: ["expand", "check", "orderDate", "shopifyOrderId", "orderId", "price", "payment", "customer", "mobile", "storeName", "action"],
      match: o => o.payment === "Prepaid" && !o.confirmed && !o.cancelled && !o.syncError },
    { id: "confirmed", label: "Confirmed", filters: ALL_FILTERS, actions: [], bar: true,
      columns: ["expand", "orderDate", "confirmDate", "shopifyOrderId", "orderId", "error", ...WITH_STATUS],
      match: o => o.confirmed },
    { id: "cancelled", label: "Cancelled", filters: ALL_FILTERS, actions: [], bar: true,
      columns: WITH_ERROR, match: o => o.cancelled },
    { id: "unprocessable", label: "Unprocessable Order", filters: ALL_FILTERS, actions: [], bar: false, hideEmptyTotal: true,
      columns: WITH_ERROR, match: o => o.unprocessable },
    { id: "all", label: "All", filters: ALL_FILTERS, actions: [], bar: true,
      columns: ["expand", "orderDate", "confirmDate", "shopifyOrderId", "orderId", ...WITH_STATUS],
      match: o => !o.syncError },
    { id: "sync-error", label: "Sync Error", filters: ALL_FILTERS, actions: ["delete"], bar: true,
      columns: ["check", "orderDate", "shopifyOrderId", "orderId", "price", "errorSort", "customer", "mobile", "product", "packageDetails", "storeName", "paymentMode", "action"],
      match: o => o.syncError }
  ];

  window.OrdersPage = DD.listPage({
    name: "orders",
    stores: STORES,
    filters: FILTERS,
    columns: COLUMNS,
    tabs: TABS,
    actions: ACTIONS,
    showSelected: true
  });
})();
