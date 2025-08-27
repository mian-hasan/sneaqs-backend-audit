"use strict";

/**
 * order router
 */

module.exports = {
  routes: [
    {
      method: "POST",
      path: "/order/delete-all",
      handler: "order.deleteAll",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/orderWebhook",
      handler: "order.orderWebhook",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/createOrUpdateOrders",
      handler: "order.createOrUpdateOrdersInStrapiFromShopify",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/unaccountedOrders",
      handler: "order.unaccountedOrders",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/getOverviewOrders",
      handler: "order.getOverviewOrders",
      config: {
        policies: [],
      },
    },
  ],
};
