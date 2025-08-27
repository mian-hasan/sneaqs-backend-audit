"use strict";

/**
 * customer router
 */

module.exports = {
  routes: [
    {
      method: "POST",
      path: "/customer/delete-all",
      handler: "customer.deleteAll",
      config: {
        policies: [],
      },
    },
  ],
};
