"use strict";

/**
 * count stock router
 */

module.exports = {
  routes: [
    {
      method: "GET",
      path: "/count-stock",
      handler: "warehouse-destination.countStock",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/changeStockLocation",
      handler: "warehouse-destination.changeStockLocation",
      config: {
        policies: [],
      },
    },
  ],
};
