"use strict";

/**
 * purchase-order router
 */

module.exports = {
  routes: [
    {
      method: "POST",
      path: "/purchase-order/delete-all",
      handler: "purchase-order.deleteAll",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/purchase-order/backOrderLinking",
      handler: "purchase-order.backOrderLinking",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/findingItems",
      handler: "purchase-order.findingItems",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/clonePurchaseOrder",
      handler: "purchase-order.clonePurchaseOrder",
      config: {
        policies: [],
      },
    },
    {
      method: "PUT",
      path: "/linkPurchaseOrderWithUser",
      handler: "purchase-order.linkPurchaseOrderWithUser",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/getPaginatedPurchaseOrders",
      handler: "purchase-order.getPaginatedPurchaseOrders",
      config: {
        policies: [],
      },
    },
  ],
};
