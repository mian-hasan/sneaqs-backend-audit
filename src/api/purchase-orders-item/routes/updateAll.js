"use strict";

/**
 * purchase-orders-item router
 */

module.exports = {
  routes: [
    {
      method: "POST",
      path: "/purchase-orders-items/update-all",
      handler: "purchase-orders-item.updateAll",
      config: {
        policies: [],
      },
    },
  ],
};
