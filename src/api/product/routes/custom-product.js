"use strict";

/**
 * product router
 */

module.exports = {
  routes: [
    {
      method: "GET",
      path: "/getAllPaginatedProducts",
      handler: "product.getAllPaginatedProducts",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/getAllProductTypes",
      handler: "product.getAllProductTypes",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/getWarehouseBasedStockProducts",
      handler: "product.getWarehouseBasedStockProducts",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/getAllProductVendors",
      handler: "product.getAllProductVendors",
      config: {
        policies: [],
      },
    },
  ],
};
