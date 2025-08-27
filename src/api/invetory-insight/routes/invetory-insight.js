"use strict";

/**
 * product router
 */

module.exports = {
  routes: [
    {
      method: "GET",
      path: "/getStockDetailsGraphData",
      handler: "invetory-insight.getStockDetailsGraphData",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/getDeadStock",
      handler: "invetory-insight.getDeadStock",
      config: {
        policies: [],
      },
    },
    {
      method: "GET",
      path: "/averageDaysInStockBeforeSale",
      handler: "invetory-insight.averageDaysInStockBeforeSale",
      config: {
        policies: [],
      },
    },
  ],
};
