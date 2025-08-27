"use strict";

module.exports = {
  routes: [
    {
      method: "GET",
      path: "/netProfit",
      handler: "profit.calculateProfit",
      config: {
        policies: [],
      },
    },
  ],
};
