"use strict";

module.exports = {
  routes: [
    {
      method: "GET",
      path: "/adjust-stock",
      handler: "stock-log.adjustStock",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/get-created-stock-logs",
      handler: "stock-log.createStockLogs",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/get-onHold-stock-logs",
      handler: "stock-log.onHoldStockLogs",
      config: {
        polices: [],
      },
    },
    {
      method: "POST",
      path: "/adjustStockOverShopify",
      handler: "stock-log.adjustStockOverShopify",
      config: {
        polices: [],
      },
    },
  ],
};
