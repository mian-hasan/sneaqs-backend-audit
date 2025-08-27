"use strict";

/**
 * failed-products router
 */

module.exports = {
  routes: [
    {
      method: "POST",
      path: "/failed-product/delete-all",
      handler: "failed-product.deleteAll",
      config: {
        policies: [],
      },
    },
  ],
};
