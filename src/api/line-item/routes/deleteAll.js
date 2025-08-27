"use strict";

/**
 * line-item router
 */

module.exports = {
  routes: [
    {
      method: "POST",
      path: "/line-item/delete-all",
      handler: "line-item.deleteAll",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/line-item/runMigration",
      handler: "line-item.runMigration",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/ordersWithoutPurchaseOrder",
      handler: "line-item.ordersWithoutPurchaseOrder",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/getWrongLinkedLineItems",
      handler: "line-item.getWrongLinkedLineItems",
      config: {
        policies: [],
      },
    },
  ],
};
