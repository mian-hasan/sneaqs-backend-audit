"use strict";

/**
 * agreements router
 */

module.exports = {
  routes: [
    {
      method: "GET",
      path: "/get-all-agreements",
      handler: "agreement.getAllAgreements",
      config: {
        policies: [],
      },
    },
  ],
};
