// Shipment page settings (page: shipment.html). The behaviour is in list.js.
//
//   ShipmentPage.setData([...])  rows to show. Field names: id, status (the tab name), orderDate, confirmDate, awbDate,
//     pickupDate, inTransitDate, outForDeliveryDate, deliveredDate, rtoDate, cancelledDate, statusDate (all YYYY-MM-DD),
//     shipmentStatus ("Booked", "Pickup Pending", ...), shopifyOrderId, orderId, subOrderId, ddId, price, awbNo, payment,
//     customerName, mobile, productName, storeName, courierName, rtoCharges.
(() => {
  const has = (text, q) => String(text ?? "").toLowerCase().includes(q.toLowerCase());
  // Rows hold YYYY-MM-DD so they sort and filter correctly; the table shows DD-MM-YYYY.
  const showDate = v => v ? v.split("-").reverse().join("-") : "-";
  const orDash = v => v || "-";

  const FILTERS = {
    orderDate:    { label: "Order Date", type: "date", field: "orderDate", placeholder: "Order date" },
    pickupDate:   { label: "Pickup Date", type: "date", field: "pickupDate", placeholder: "Pickup date", range: [-7, 0] },
    awbDate:      { label: "AWB Date", type: "date", field: "awbDate", placeholder: "AWB date" },
    keyword:      { label: "Order Keyword", placeholder: "Order Id Or Awb No", test: (o, v) => has(o.orderId, v) || has(o.awbNo, v) },
    customer:     { label: "Customer Keyword", placeholder: "Customer name", test: (o, v) => has(o.customerName, v) },
    productName:  { label: "Product Name", placeholder: "Search by product name", test: (o, v) => has(o.productName, v) },
    status:       { label: "Order Status", placeholder: "Select status", options: ["Pickup Initiated", "Pickup Pending", "Out for Pickup", "Booked"], test: (o, v) => o.shipmentStatus === v },
    paymentMode:  { label: "Payment Mode", placeholder: "Select payment mode", options: ["Prepaid", "COD"], test: (o, v) => o.payment === v },
    store:        { label: "Store", type: "store", placeholder: "Search by store", test: (o, v) => has(o.storeName, v.match(/\((\d+)\)/)?.[1] || v) }
  };

  const date = label => ({ label, sort: true, format: showDate });
  const text = label => ({ label, sort: true, format: orDash });

  const COLUMNS = {
    orderDate:          date("Order Date"),
    confirmDate:        date("Order Confirm Date"),
    awbDate:            date("AWB Date"),
    pickupDate:         date("Pickup Date"),
    inTransitDate:      date("In-Transit Date"),
    outForDeliveryDate: date("Out For Delivery Date"),
    deliveredDate:      date("Delivered Date"),
    rtoDate:            date("Rto Date"),
    cancelledDate:      date("Cancelled Date"),
    statusDate:         date("Status Date"),
    shopifyOrderId:     text("Shopify Order Id"),
    orderId:            text("Order Id"),
    subOrderId:         text("Sub Order Id"),
    price:              text("Price"),
    awbNo:              text("AWB No"),
    status:             text("Status"),
    payment:            text("Payment"),
    customer:           { label: "Customer Details", field: "customerName", format: orDash },
    mobile:             text("Mobile"),
    product:            { label: "Product Detail", field: "productName", format: orDash },
    storeName:          { label: "Store Name", format: orDash },
    courierName:        text("Courier Name"),
    rtoCharges:         text("Rto Charges")
  };

  const ORDER = ["shopifyOrderId", "orderId", "subOrderId", "price", "awbNo"];
  const CUSTOMER = ["payment", "customer", "mobile", "product", "storeName", "courierName"];
  const stage = dateColumn => ["orderDate", "awbDate", dateColumn, ...ORDER, ...CUSTOMER];
  const tab = (id, label, columns) => ({ id, label, columns, match: o => o.status === label });

  const TABS = [
    tab("pickups", "Pickups", ["orderDate", "confirmDate", "awbDate", "pickupDate", ...ORDER, ...CUSTOMER]),
    tab("in-transit", "In-Transit", stage("inTransitDate")),
    tab("out-for-delivery", "Out For Delivery", stage("outForDeliveryDate")),
    tab("delivered", "Delivered", stage("deliveredDate")),
    tab("rto", "RTO", [...stage("rtoDate"), "rtoCharges"]),
    tab("cancelled", "Cancelled", stage("cancelledDate")),
    { ...tab("all", "All", ["orderDate", "confirmDate", "awbDate", "statusDate", ...ORDER, "status", ...CUSTOMER]), match: () => true }
  ];

  window.ShipmentPage = DD.listPage({
    name: "shipment",
    stores: ["DesiCart India", "TrendBazaar IN", "UrbanKart India", "VibeMart Express", "My Store-(79181)-(Active)"],
    filters: FILTERS,
    columns: COLUMNS,
    tabs: TABS,
    // Disabled in every screenshot; what it does when enabled is not known.
    extraButtons: `<button type="button" class="action generate" disabled>${DD.icon("excel-solid")}Generate Export CSV</button>`
  });

  // Database and sample rows use DD-MM-YYYY and "phone".
  const iso = v => /^\d{2}-\d{2}-\d{4}$/.test(v) ? v.split("-").reverse().join("-") : v || "";
  const adapt = o => ({
    ...o,
    mobile: o.phone,
    orderDate: iso(o.orderDate),
    confirmDate: iso(o.confirmDate),
    awbDate: iso(o.awbDate),
    pickupDate: iso(o.pickupDate)
  });

  // Rows come from the database (data-loader.js); the sample file is the fallback when it is empty or unreachable.
  Promise.resolve(window._dropdashDBReady).catch(() => {}).then(() => {
    const rows = window._dropdashDBOrders?.length ? window._dropdashDBOrders : window.SHIPMENT_DATA || [];
    ShipmentPage.setData(rows.map(adapt));
  });
})();
