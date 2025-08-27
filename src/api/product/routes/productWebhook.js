"use strict";

/**
 * product router
 */

module.exports = {
  routes: [
    {
      method: "POST",
      path: "/productWebhook",
      handler: "product.productWebhook",
      config: {
        policies: [],
      },
    },
    {
      method: "POST",
      path: "/deleteProductWebhook",
      handler: "product.deleteProductWebhook",
      config: {
        policies: [],
      },
    },
  ],
};
