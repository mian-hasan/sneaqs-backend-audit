"use strict";

/**
 * net profit router
 */

module.exports = {
  routes: [
    {
      method: "DELETE",
      path: "/suppliers/delete",
      handler: "supplier.deleteSupplier",
      config: {
        policies: [],
      },
    },
  ],
};
